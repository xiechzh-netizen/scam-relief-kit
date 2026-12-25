import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getCompletedStopLossSteps,
  getEvidenceRecords,
  getTimelineEvents,
  getTransactions,
} from '../../db/repositories';
import { loadChinesePdfFont } from '../../lib/export/chineseFont';
import { buildReportPdf } from '../../lib/export/reportPdf';
import { ReportPage } from './ReportPage';

vi.mock('../../db/repositories', () => ({
  getCompletedStopLossSteps: vi.fn(),
  getEvidenceFile: vi.fn(),
  getEvidenceRecords: vi.fn(),
  getTimelineEvents: vi.fn(),
  getTransactions: vi.fn(),
}));
vi.mock('../../lib/export/chineseFont', () => ({ loadChinesePdfFont: vi.fn() }));
vi.mock('../../lib/export/reportPdf', () => ({ buildReportPdf: vi.fn() }));

describe('report export page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCompletedStopLossSteps).mockResolvedValue([]);
    vi.mocked(getEvidenceRecords).mockResolvedValue([]);
    vi.mocked(getTimelineEvents).mockResolvedValue([]);
    vi.mocked(getTransactions).mockResolvedValue([]);
    vi.mocked(loadChinesePdfFont).mockResolvedValue(new Uint8Array([1]));
    vi.mocked(buildReportPdf).mockResolvedValue(new Uint8Array([37, 80, 68, 70]));
  });

  it('keeps optional personal fields out of storage and uses them only for the generated PDF', async () => {
    render(
      <MemoryRouter initialEntries={['/report']}>
        <Routes><Route path="/report" element={<ReportPage />} /></Routes>
      </MemoryRouter>,
    );

    const nameField = await screen.findByLabelText('姓名（可选）');
    fireEvent.change(nameField, { target: { value: '当事人' } });
    fireEvent.click(screen.getByRole('button', { name: '生成报案陈述 PDF' }));

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('未写入数据库'));
    expect(buildReportPdf).toHaveBeenCalledWith(
      expect.objectContaining({ personName: '当事人' }),
      expect.any(Uint8Array),
    );
    expect(screen.getByRole('button', { name: '下载报案陈述 PDF' })).toBeInTheDocument();
  });

  it('surfaces a local record read failure instead of generating a blank report', async () => {
    vi.mocked(getTransactions).mockRejectedValueOnce(new Error('IndexedDB unavailable'));
    render(
      <MemoryRouter initialEntries={['/report']}>
        <Routes><Route path="/report" element={<ReportPage />} /></Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('未生成材料');
    expect(screen.queryByRole('button', { name: '生成报案陈述 PDF' })).not.toBeInTheDocument();
    expect(buildReportPdf).not.toHaveBeenCalled();
  });
});
