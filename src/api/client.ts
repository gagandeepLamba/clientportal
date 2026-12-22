import { API_URL } from '@/config';
import { secure } from '@/lib/secure';

// One place that talks to the CRM (/api/app/*): bearer token, automatic refresh, uniform errors.
export class ApiError extends Error {
  constructor(message: string, public status: number, public code?: string) { super(message); }
}

type Session = { accessToken: string; refreshToken: string; refreshExpiresAt: number };
const KEY = 'cmg.session';
let session: Session | null = null;
let onSignedOut: () => void = () => undefined;
type RefreshResult = 'ok' | 'rejected' | 'offline';
let refreshing: Promise<RefreshResult> | null = null;

export const setSignedOutHandler = (fn: () => void) => { onSignedOut = fn; };
export const hasSession = () => Boolean(session);
export const currentRefreshToken = () => session?.refreshToken || null;

export async function loadSession() {
  const raw = await secure.get(KEY);
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Session;
    if (s.refreshExpiresAt * 1000 < Date.now()) { await secure.remove(KEY); return null; }
    session = s;
    return s;
  } catch { return null; }
}
export async function saveSession(s: Session) { session = s; await secure.set(KEY, JSON.stringify(s)); }
export async function clearSession() { session = null; await secure.remove(KEY); }

async function refresh(): Promise<RefreshResult> {
  if (!session) return 'rejected';
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${API_URL}/api/app/auth/refresh`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ refreshToken: session!.refreshToken }) });
      if (res.status >= 500) return 'offline';           // server trouble is not a sign-out
      if (!res.ok) return 'rejected';
      const json = await res.json() as Session;
      await saveSession({ accessToken: json.accessToken, refreshToken: json.refreshToken, refreshExpiresAt: json.refreshExpiresAt });
      return 'ok';
    } catch { return 'offline'; } finally { refreshing = null; }
  })();
  return refreshing;
}

type Options = { method?: string; body?: unknown; form?: FormData; auth?: boolean; raw?: boolean };

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const send = async () => fetch(`${API_URL}/api/app${path}`, {
    method: opts.method || (opts.body || opts.form ? 'POST' : 'GET'),
    headers: { ...(opts.auth !== false && session ? { authorization: `Bearer ${session.accessToken}` } : {}), ...(opts.body ? { 'content-type': 'application/json' } : {}) },
    body: opts.form || (opts.body ? JSON.stringify(opts.body) : undefined),
  });
  let res: Response;
  try { res = await send(); } catch { throw new ApiError('No connection. Check your internet and try again.', 0, 'network'); }
  if (res.status === 401 && opts.auth !== false && session) {
    const outcome = await refresh();
    if (outcome === 'offline') throw new ApiError('No connection. Check your internet and try again.', 0, 'network');
    if (outcome === 'ok') res = await send();
    if (outcome === 'rejected' || res.status === 401) { await clearSession(); onSignedOut(); }
  }
  if (opts.raw) return res as unknown as T;
  const json = await res.json().catch(() => ({})) as { error?: string; code?: string };
  if (!res.ok) throw new ApiError(json.error || 'Something went wrong. Please try again.', res.status, json.code);
  return json as T;
}

// ---------- typed shapes of the CRM answers ----------
export type Team = { role: string; name: string; designation: string | null; initials: string };
export type Me = {
  leadId: number; clientCode: string; name: string; firstName: string; initials: string; email: string | null; phone: string | null; since: string | null; team: Team[];
  familyCount: number; invoicesDue: number; mustChangePassword: boolean; consent: { required: boolean; version: string };
  family: FamilyMember[];
  whatsapp: { groupUrl: string | null; opsNumber: string | null; opsChatUrl: string | null; readyMessages: string[]; hours: string };
};
export type FamilyMember = { id: number; fullName: string; relationship: string; dob: string | null; email: string | null; phone: string | null };
export type Chip = 'action_needed' | 'in_progress' | 'with_ircc' | 'approved' | 'refused' | 'closed' | 'on_hold' | 'payment_due';
export type Instalment = { invoiceId: number | null; amount: number; currency: string; dueDate: string | null; number: string | null };
export type Service = {
  opportunityId: number; fileNumber: string; title: string; startedOn: string | null; stage: string | null; step: number; stepCount: number; stepLabel: string; chip: Chip; chipLabel: string;
  completed: boolean; unlocked: boolean; lockedMessage: string | null; itemsNeeded: number; documents: { done: number; total: number } | null; nextInstalment: Instalment | null;
};
export type DocStatus = 'to_upload' | 'under_review' | 'reupload' | 'approved';
export type ExpiryProfile = { id: number; key: string; name: string; noun: string; source: 'printed' | 'calculated' | 'none'; baseLabel: string | null; validityMonths: number | null; expiryRequired: boolean; allowNoExpiry: boolean } | null;
/** A note from the case officer, already filtered to those marked visible to the client (spec 22 Dec 2026). */
export type CaseNote = { id: number; body: string; status: 'open' | 'resolved'; officer: string; createdLabel: string | null; documentId: string | null };
export type ChecklistItem = {
  id: string; key: string; label: string; applicant: string | null; section: string | null; mandatory: boolean; instructions: string | null; status: DocStatus; reason: string | null;
  version: number; uploadedAt: string | null; maxMb: number; usedFor: string[] | null; reused: boolean; notes?: CaseNote[];
  expiry: { date: string | null; status: string; label: string; daysLeft: number | null; profile: ExpiryProfile } | null;
};
export type Checklist = { opportunityId: number; service: string; locked: boolean; message: string | null; due?: { amount: number; currency: string; dueDate: string | null } | null; items: ChecklistItem[]; progress: { approved: number; total: number }; fileNotes?: CaseNote[]; openNotes?: number };
export type VaultDoc = { id: string; label: string; applicant: string | null; approvedOn: string | null; version: number; mime: string | null; size: number | null; expiryDate: string | null; daysLeft: number | null; expiryState: 'none' | 'ok' | 'soon' | 'expired'; usedFor: string[] };
export type Home = {
  me: { firstName: string; initials: string; name: string }; activeFile: Service | null;
  documentsNeeded: { count: number; items: { id: string; label: string; opportunityId: number; service: string | null; reupload: boolean; reason: string | null }[] };
  fileNotes?: CaseNote[]; openNotes?: number;
  expiryAlerts: { documentId: string; label: string; daysLeft: number; expiryDate: string | null }[];
};
export type AppRequest = { id: number; type: string; typeLabel: string; title: string; forName: string | null; note: string | null; status: string; statusLabel: string; createdAt: string; firstReplyDue: string | null; counsellor: string | null };
export type InvoiceItem = { id: number; number: string; service: string | null; opportunityId: number; status: string; statusLabel: string; currency: string; date: string; dueDate: string | null; total: number; received: number; balanceDue: number; paid: boolean };
export type AgreementItem = { opportunityId: number; service: string; number: string; title: string | null; status: string; signedDate: string | null; total: number | null; currency: string; hasDocument: boolean };
