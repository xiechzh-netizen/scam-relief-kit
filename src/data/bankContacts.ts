export type BankContact = {
  organization: string;
  number: string;
  sourceName: string;
  sourceUrl: string;
  sourceDate: string;
  checkedAt: string;
};

export const bankContacts: BankContact[] = [];

export const bankContactFallback = {
  display: '看卡背面',
  instruction: '拨打银行卡背面印刷的电话，或使用发卡银行官方 App 内的客服入口。不要使用搜索广告或陌生人提供的号码。',
  sourceName: '银行卡背面或发卡银行官方 App',
  sourceUrl: null,
  sourceDate: '使用时以卡片或官方 App 当前展示内容为准',
  checkedAt: '2026-12-25',
} as const;
