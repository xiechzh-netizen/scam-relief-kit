import { describe, expect, it } from 'vitest';
import { bankContactFallback, bankContacts } from './bankContacts';
import { hotlines, supportContacts } from './hotlines';

describe('sourced contact data', () => {
  it('records provenance and a check date for every bundled phone contact', () => {
    const contacts = [...hotlines, ...supportContacts].filter((contact) => contact.channel === 'phone');

    expect(contacts.length).toBeGreaterThan(0);
    for (const contact of contacts) {
      expect(contact.value).toMatch(/^\d+$/);
      expect(contact.sourceName.trim()).not.toBe('');
      expect(contact.sourceUrl).toMatch(/^https:\/\//);
      expect(contact.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(contact.sourceDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('does not invent bank phone numbers and points to the card or official app', () => {
    expect(bankContacts).toEqual([]);
    expect(bankContactFallback.display).toBe('看卡背面');
    expect(bankContactFallback.instruction).toMatch(/官方 App/);
    expect(bankContactFallback.sourceName).not.toBe('');
    expect(bankContactFallback.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('routes 12321 reports to its official website rather than a dial link', () => {
    const reportingContact = hotlines.find((contact) => contact.id === 'report-spam');
    expect(reportingContact?.value).toBe('12321');
    expect(reportingContact?.href).toBe('https://www.12321.cn/');
    expect(reportingContact?.channel).toBe('website');
  });
});
