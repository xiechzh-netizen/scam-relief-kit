export type Hotline = {
  id: string;
  label: string;
  value: string;
  href: string;
  channel: 'phone' | 'website';
  sourceName: string;
  sourceUrl: string;
  sourceDate: string | null;
  checkedAt: string;
  verificationNote?: string;
};

export const hotlines: Hotline[] = [
  {
    id: 'police',
    label: '报警',
    value: '110',
    href: 'tel:110',
    channel: 'phone',
    sourceName: '中国政府网：常用应急号码',
    sourceUrl: 'https://www.gov.cn/ztzl/yjzn/content_562406.htm',
    sourceDate: '2007-03-27',
    checkedAt: '2026-12-25',
  },
  {
    id: 'anti-fraud',
    label: '反诈预警劝阻',
    value: '96110',
    href: 'tel:96110',
    channel: 'phone',
    sourceName: '福建省公安厅：96110来电，请务必接听',
    sourceUrl: 'https://gat.fujian.gov.cn/ztzl/fjjffpzxrx/spjq/202303/t20230306_6126156.htm',
    sourceDate: '2023-03-06',
    checkedAt: '2026-12-25',
  },
  {
    id: 'report-spam',
    label: '12321举报平台',
    value: '12321',
    href: 'https://www.12321.cn/',
    channel: 'website',
    sourceName: '12321网络不良与垃圾信息举报受理中心投诉指南',
    sourceUrl: 'https://www.12321.cn/single?tpl=guide',
    sourceDate: null,
    checkedAt: '2026-12-25',
  },
];

export const supportContacts: Hotline[] = [
  {
    id: 'emergency-medical',
    label: '医疗急救',
    value: '120',
    href: 'tel:120',
    channel: 'phone',
    sourceName: '中国政府网：常用应急号码',
    sourceUrl: 'https://www.gov.cn/ztzl/yjzn/content_562406.htm',
    sourceDate: '2007-03-27',
    checkedAt: '2026-12-25',
  },
  {
    id: 'psychological-support',
    label: '心理援助',
    value: '12356',
    href: 'tel:12356',
    channel: 'phone',
    sourceName: '中国政府网：国家卫生健康委关于应用12356全国统一心理援助热线电话号码的通知',
    sourceUrl: 'https://www.gov.cn/zhengce/zhengceku/202412/content_6994470.htm',
    sourceDate: '2024-12-06',
    checkedAt: '2026-12-25',
    verificationNote: '各地接通与服务时段可能不同；无法接通时请查当地卫生健康部门公布的信息。',
  },
  {
    id: 'legal-support',
    label: '12348公共法律服务网',
    value: '12348',
    href: 'https://www.12348.gov.cn/',
    channel: 'website',
    sourceName: '司法部中国法律服务网',
    sourceUrl: 'https://www.12348.gov.cn/pub/12348/index.html',
    sourceDate: null,
    checkedAt: '2026-12-25',
    verificationNote: '此处链接至官方在线服务入口，不拨打未经核实的本地号码。',
  },
];
