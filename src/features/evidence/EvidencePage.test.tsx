import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { db } from '../../db/schema';
import { EvidenceDetailPage } from './EvidenceDetailPage';
import { EvidencePage } from './EvidencePage';

function createFile(content: string, name: string): File {
  const file = new File([content], name, { type: 'text/plain' });
  Object.defineProperty(file, 'arrayBuffer', {
    value: async () => new TextEncoder().encode(content).buffer,
  });
  return file;
}

function renderEvidencePage() {
  return render(
    <MemoryRouter initialEntries={['/evidence']}>
      <Routes>
        <Route path="/evidence" element={<EvidencePage />} />
        <Route path="/evidence/:id" element={<EvidenceDetailPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('evidence pages', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterAll(async () => {
    await db.delete();
  });

  it('shows collection rules before import and keeps consent separate by category', async () => {
    renderEvidencePage();

    expect(screen.getByRole('heading', { name: '采集前先看' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /转账凭证|聊天记录|短信|通话记录|邮件|对方信息|涉诈 App|录音|其他/ })).toHaveLength(9);

    await userEvent.click(screen.getByRole('button', { name: /聊天记录/ }));
    const consent = screen.getByRole('checkbox', { name: /我同意本工具仅在本机保存/ });
    await userEvent.click(consent);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('本机已记录此类材料的授权。'));
    expect(screen.getByLabelText('从文件或相册选择')).toBeEnabled();

    await userEvent.click(screen.getByRole('button', { name: /转账凭证/ }));
    expect(screen.getByRole('checkbox', { name: /我同意本工具仅在本机保存/ })).not.toBeChecked();
  });

  it('imports a consented file, exposes its digest and reloads its record', async () => {
    const view = renderEvidencePage();
    await userEvent.click(await screen.findByRole('button', { name: /转账凭证/ }));
    await userEvent.click(screen.getByRole('checkbox', { name: /我同意本工具仅在本机保存/ }));
    await waitFor(() => expect(screen.getByLabelText('从文件或相册选择')).toBeEnabled());

    const file = createFile('evidence bytes', 'receipt.txt');
    await userEvent.upload(screen.getByLabelText('从文件或相册选择'), file);
    await waitFor(() => expect(screen.getByRole('link', { name: /receipt\.txt/ })).toBeInTheDocument());
    expect(screen.getByRole('status')).toHaveTextContent('已在本机保存 1 份材料');

    view.unmount();
    renderEvidencePage();
    await waitFor(() => expect(screen.getByRole('link', { name: /receipt\.txt/ })).toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: /转账凭证/ }));
    await userEvent.upload(
      screen.getByLabelText('从文件或相册选择'),
      createFile('evidence bytes', 'duplicate.txt'),
    );
    const existingEvidenceLink = await screen.findByRole('link', { name: '查看已有材料' });
    fireEvent.click(existingEvidenceLink);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'receipt.txt' })).toBeInTheDocument());
    expect(screen.getByText(/SHA-256/)).toBeInTheDocument();
  });
});
