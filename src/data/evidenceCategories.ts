export const evidenceCategories = [
  { id: 'transfer', label: '转账凭证 / 记录', source: '银行或支付平台记录、回单、流水' },
  { id: 'chat', label: '聊天记录', source: '聊天页面截图、连续录屏或导出文件' },
  { id: 'sms', label: '短信', source: '短信截图或系统导出文件' },
  { id: 'call', label: '通话记录', source: '电话应用截图或导出记录' },
  { id: 'email', label: '邮件', source: '邮件原件（如 .eml）或附件' },
  { id: 'counterparty', label: '对方信息', source: '本人整理的号码、账号、收款信息或网址' },
  { id: 'app-link', label: '涉诈 App / 链接', source: 'App 信息、下载来源、链接或页面截图' },
  { id: 'recording', label: '录音 / 录屏', source: '本人设备中的原始录音或录屏文件' },
  { id: 'other', label: '其他 / 警方文书', source: '与本案相关的其他材料' },
] as const;

export type EvidenceCategoryId = (typeof evidenceCategories)[number]['id'];
