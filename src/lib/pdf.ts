import { PDFDocument } from 'pdf-lib';
import { fromByteArray, toByteArray } from 'base64-js';

// Scan pages are merged into ONE PDF on the phone before sending (spec 3.1). Pure JS, so it works the same on iOS, Android and web.
export type Page = { uri: string; kind: 'image' | 'pdf'; name: string; mime: string; size?: number };

export async function readBytes(uri: string): Promise<Uint8Array> {
  if (uri.startsWith('data:')) return toByteArray(uri.slice(uri.indexOf(',') + 1));
  if (/^(blob:|https?:)/.test(uri)) return new Uint8Array(await (await fetch(uri)).arrayBuffer());
  const FileSystem = await import('expo-file-system/legacy');
  return toByteArray(await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 }));
}

const isPng = (b: Uint8Array) => b[0] === 0x89 && b[1] === 0x50;

/** Images become pages of one PDF (A4-fitted); a single PDF is returned as it is. */
export async function mergeToPdf(pages: Page[]): Promise<{ bytes: Uint8Array; pageCount: number }> {
  if (pages.length === 1 && pages[0].kind === 'pdf') {
    const bytes = await readBytes(pages[0].uri);
    return { bytes, pageCount: (await PDFDocument.load(bytes, { ignoreEncryption: true })).getPageCount() };
  }
  const out = await PDFDocument.create();
  for (const page of pages) {
    const bytes = await readBytes(page.uri);
    if (page.kind === 'pdf') {
      const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
      (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
      continue;
    }
    const image = isPng(bytes) ? await out.embedPng(bytes) : await out.embedJpg(bytes);
    const A4 = { w: 595.28, h: 841.89 };
    const landscape = image.width > image.height;
    const box = landscape ? { w: A4.h, h: A4.w } : A4;
    const scale = Math.min(box.w / image.width, box.h / image.height);
    const w = image.width * scale; const h = image.height * scale;
    out.addPage([box.w, box.h]).drawImage(image, { x: (box.w - w) / 2, y: (box.h - h) / 2, width: w, height: h });
  }
  return { bytes: await out.save(), pageCount: out.getPageCount() };
}

export const toBase64 = (bytes: Uint8Array) => fromByteArray(bytes);
