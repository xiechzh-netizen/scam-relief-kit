import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db } from '../../db/schema';
import { ProgressPage } from './ProgressPage';

describe('progress page', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  afterAll(async () => {
    await db.delete();
  });

  it('saves only user-entered status details locally and labels displayed values as self-entered', async () => {
    const firstRender = render(<ProgressPage />);
    fireEvent.change(await screen.findByLabelText('回执/接报编号（自填）'), {
      target: { value: 'USER-001' },
    });
    fireEvent.change(screen.getByLabelText('受理单位（自填）'), {
      target: { value: '本人填写单位' },
    });
    fireEvent.change(screen.getByLabelText('记录的状态原话（自填）'), {
      target: { value: '等待补充材料' },
    });
    fireEvent.change(screen.getByLabelText('后续沟通记录（自填）'), {
      target: { value: '周五按对方给的官方方式联系' },
    });
    fireEvent.click(screen.getByRole('button', { name: '保存本机记录' }));

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('仅保存在本机'));
    expect(screen.getByText('USER-001')).toBeInTheDocument();
    expect(screen.getByText('本人填写单位')).toBeInTheDocument();
    expect(screen.getByText('等待补充材料')).toBeInTheDocument();

    firstRender.unmount();
    render(<ProgressPage />);
    expect(await screen.findByLabelText('回执/接报编号（自填）')).toHaveValue('USER-001');
    expect(screen.getByText(/不代表公安机关系统中的真实状态/)).toBeInTheDocument();
  });
});
