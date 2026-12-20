// WhatsApp hand-off (spec 3.3). Pure, so it is unit-tested.
// WhatsApp can pre-type text only in a one-to-one chat link (wa.me), not in a group link. So:
//  - group link exists  -> a ready message is copied (text + file number) and the group opens; a plain open just opens the group
//  - no group link yet  -> a one-to-one chat with the operations number opens, with the text pre-typed
//  - nothing configured -> the app says the team will add the group
// Nothing private (documents, passport numbers) is ever put in the text.
export type WhatsAppConfig = { groupUrl: string | null; opsChatUrl: string | null };
export type HandOff =
  | { kind: 'group'; url: string; copy: string | null; toast: string | null }
  | { kind: 'ops'; url: string; copy: null; toast: null }
  | { kind: 'none'; url: null; copy: null; toast: string };

export const GROUP_URL = /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9_-]{8,}\/?(\?.*)?$/;

export function handOff(cfg: WhatsAppConfig, fileNumber: string, clientName: string, message?: string): HandOff {
  const text = message ? `${message} (File ${fileNumber})` : '';
  if (cfg.groupUrl && GROUP_URL.test(cfg.groupUrl.trim())) {
    return { kind: 'group', url: cfg.groupUrl.trim(), copy: text || null, toast: text ? 'Copied, paste it in your group' : null };
  }
  if (cfg.opsChatUrl) {
    const typed = text || `Hello, this is ${clientName}. My file number is ${fileNumber}.`;
    return { kind: 'ops', url: `${cfg.opsChatUrl}${cfg.opsChatUrl.includes('?') ? '&' : '?'}text=${encodeURIComponent(typed)}`, copy: null, toast: null };
  }
  return { kind: 'none', url: null, copy: null, toast: 'Your case team will add your WhatsApp group soon. Please send a request in the meantime.' };
}
