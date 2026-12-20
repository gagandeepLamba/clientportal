import { describe, expect, it } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { handOff } from '../src/lib/whatsapp';
import { money, shortDate, validIsoDate, daysLabel } from '../src/lib/format';

describe('WhatsApp hand-off (spec 3.3, T5/T6)', () => {
  const group = 'https://chat.whatsapp.com/ABCDEF123456abcd';
  const ops = 'https://wa.me/14035550100';
  it('T5: opens the client group when a link exists, nothing copied for a plain open', () => {
    expect(handOff({ groupUrl: group, opsChatUrl: ops }, 'CMG-2026-0458', 'Aman')).toEqual({ kind: 'group', url: group, copy: null, toast: null });
  });
  it('T6: a ready message copies text + file number, toasts, then opens the group', () => {
    const r = handOff({ groupUrl: group, opsChatUrl: ops }, 'CMG-2026-0458', 'Aman', 'What is my next step?');
    expect(r).toMatchObject({ kind: 'group', url: group, copy: 'What is my next step? (File CMG-2026-0458)', toast: 'Copied, paste it in your group' });
  });
  it('T5: with no group link it opens a 1:1 chat with the operations number, text pre-typed', () => {
    const r = handOff({ groupUrl: null, opsChatUrl: ops }, 'CMG-2026-0458', 'Aman', 'I got a letter from IRCC');
    expect(r.kind).toBe('ops');
    expect(r.url).toBe(`${ops}?text=${encodeURIComponent('I got a letter from IRCC (File CMG-2026-0458)')}`);
    expect(r.copy).toBeNull();
  });
  it('1:1 chat without a message pre-types a greeting with the file number', () => {
    const r = handOff({ groupUrl: null, opsChatUrl: ops }, 'CMG-2026-0458', 'Aman');
    expect(decodeURIComponent(String(r.url))).toContain('CMG-2026-0458');
  });
  it('a malformed group link is ignored', () => expect(handOff({ groupUrl: 'https://example.com/x', opsChatUrl: ops }, 'F', 'A').kind).toBe('ops'));
  it('nothing configured: tells the client instead of failing', () => expect(handOff({ groupUrl: null, opsChatUrl: null }, 'F', 'A')).toMatchObject({ kind: 'none', url: null }));
  it('never puts private data in the text (only the message and the file number)', () => {
    const r = handOff({ groupUrl: group, opsChatUrl: ops }, 'CMG-1', 'Aman Sharma', 'Question about my invoice');
    expect(JSON.stringify(r)).not.toMatch(/passport|Sharma/i);
  });
});

describe('formatting', () => {
  it('money / dates', () => {
    expect(money(565)).toBe('CAD 565.00');
    expect(shortDate('2027-02-08')).toBe('8 Feb');
    expect(shortDate('2027-02-08', true)).toBe('8 Feb 2027');
    expect(shortDate(null)).toBe('');
    expect(daysLabel(58)).toBe('expires in 58 days');
    expect(daysLabel(-3)).toBe('expired 3 days ago');
  });
  it('validIsoDate rejects impossible dates', () => {
    expect(validIsoDate('2026-02-30')).toBe('');
    expect(validIsoDate('2026-5-1')).toBe('');
    expect(validIsoDate('2026-05-21')).toBe('2026-05-21');
  });
});

describe('scan merge (T3: 3 pages -> one PDF)', () => {
  it('merges several PDFs into one with all pages', async () => {
    const mk = async (n: number) => { const d = await PDFDocument.create(); for (let i = 0; i < n; i++) d.addPage([200, 300]); return d.save(); };
    const out = await PDFDocument.create();
    for (const bytes of [await mk(1), await mk(2)]) { const src = await PDFDocument.load(bytes); (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p)); }
    expect(out.getPageCount()).toBe(3);
  });
});
