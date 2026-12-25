// Share Contact data layer.
//
// Security rules (enforced in the database, see migration 00004 / 00007):
//   * A link token is 64 random hex characters. The database stores only its
//     SHA-256 hash. The raw token exists only in memory on the owner's phone.
//   * A token belongs to one profile owner, works for 1 hour, works one time.
//   * A new token revokes the owner's old unused tokens.
//   * The preview returns only full_name, avatar_path, about_character and
//     contact_id. It never returns user IDs, email or voice data.
//   * A request only creates a pending connection. It gives no voice access.
//   * There is no user search. The only way to start a connection is a link.
import { supabase } from './supabase';
import { SHARE_BASE_URL, APP_SCHEME } from '../config/env';

export const SHARE_LINK_TTL_SECONDS = 60 * 60;

const TOKEN_RE = /^[0-9a-f]{64}$/;

export type ShareErrorCode =
  | 'TOKEN_NOT_FOUND'
  | 'TOKEN_EXPIRED'
  | 'TOKEN_ALREADY_USED'
  | 'TOKEN_REVOKED'
  | 'CANNOT_CONNECT_TO_SELF'
  | 'CONNECTION_ALREADY_EXISTS'
  | 'USER_BLOCKED'
  | 'ACCOUNT_UNAVAILABLE'
  | 'PLAN_REQUIRED'
  | 'NOT_AUTHENTICATED'
  | 'UNKNOWN';

const KNOWN_CODES: ShareErrorCode[] = [
  'TOKEN_NOT_FOUND',
  'TOKEN_EXPIRED',
  'TOKEN_ALREADY_USED',
  'TOKEN_REVOKED',
  'CANNOT_CONNECT_TO_SELF',
  'CONNECTION_ALREADY_EXISTS',
  'USER_BLOCKED',
  'ACCOUNT_UNAVAILABLE',
  'PLAN_REQUIRED',
  'NOT_AUTHENTICATED',
];

export class ShareError extends Error {
  code: ShareErrorCode;
  constructor(code: ShareErrorCode) {
    super(code);
    this.name = 'ShareError';
    this.code = code;
  }
}

function fromRpcError(error: any): ShareError {
  const text = [error?.message, error?.details, error?.hint, error?.code]
    .filter(Boolean)
    .join(' ');
  for (const code of KNOWN_CODES) {
    if (text.includes(code)) return new ShareError(code);
  }
  return new ShareError('UNKNOWN');
}

export function shareErrorCodeOf(error: unknown): ShareErrorCode {
  if (error instanceof ShareError) return error.code;
  return 'UNKNOWN';
}

// ─── Token helpers ────────────────────────────────────────────────────────────
// Accept a raw token, a deep link (chai://connect?token=...), a web link
// (https://host/share/<token>) or any text that contains ?token=<token>.
export function extractShareToken(input: string | null | undefined): string | null {
  if (!input) return null;
  const raw = String(input).trim();
  if (TOKEN_RE.test(raw.toLowerCase())) return raw.toLowerCase();

  const patterns = [
    /^[a-z][a-z0-9+.-]*:\/\/connect\/?\?(?:[^#]*&)?token=([0-9a-fA-F]{64})(?:[&#]|$)/i,
    /^https?:\/\/[^/?#]+\/share\/([0-9a-fA-F]{64})(?:[?#].*)?$/i,
    /[?&]token=([0-9a-fA-F]{64})(?:[&#]|$)/i,
  ];
  for (const re of patterns) {
    const match = raw.match(re);
    if (match) return match[1].toLowerCase();
  }
  return null;
}

export function buildShareUrl(token: string): string {
  return `${SHARE_BASE_URL}/${token}`;
}

export function buildDeepLink(token: string): string {
  return `${APP_SCHEME}://connect?token=${token}`;
}

// ─── Types ────────────────────────────────────────────────────────────────────
export interface CreatedShareLink {
  token: string;
  expiresAt: string;
  webUrl: string;
  deepLink: string;
}

export interface SharePreview {
  fullName: string;
  avatarPath: string | null;
  aboutCharacter: string | null;
  contactId: string | null;
}

export type ShareTokenState = 'active' | 'expired' | 'used' | 'revoked';

export interface ShareTokenStatus {
  id: string;
  createdAt: string;
  expiresAt: string;
  state: ShareTokenState;
}

// ─── RPC wrappers ─────────────────────────────────────────────────────────────
// Create a new link. The old unused link of this owner is revoked by the DB.
export async function createShareLink(): Promise<CreatedShareLink> {
  const { data, error } = await supabase.rpc('create_share_token');
  if (error) throw fromRpcError(error);

  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.share_token || !row?.token_expires_at) throw new ShareError('UNKNOWN');

  const token = String(row.share_token);
  return {
    token,
    expiresAt: String(row.token_expires_at),
    webUrl: buildShareUrl(token),
    deepLink: buildDeepLink(token),
  };
}

// Read the owner's basic profile for a link. Returns null when the link is
// invalid, expired, used, revoked, or the owner is not available.
export async function previewShareToken(rawToken: string): Promise<SharePreview | null> {
  const token = extractShareToken(rawToken);
  if (!token) return null;

  const { data, error } = await supabase.rpc('preview_share_token', { p_token: token });
  if (error) throw fromRpcError(error);

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;

  return {
    fullName: row.full_name || '',
    avatarPath: row.avatar_path ?? null,
    aboutCharacter: row.about_character ?? null,
    contactId: row.contact_id ?? null,
  };
}

// Send a pending connection request. This never grants voice access.
// Returns the connection id so the app can send a best-effort notification.
export async function requestConnectionWithToken(
  rawToken: string,
  message?: string | null,
): Promise<string | null> {
  const token = extractShareToken(rawToken);
  if (!token) throw new ShareError('TOKEN_NOT_FOUND');

  const clean = (message || '').trim().slice(0, 200);
  const { data, error } = await supabase.rpc('request_connection', {
    p_token: token,
    p_message: clean.length > 0 ? clean : null,
  });
  if (error) throw fromRpcError(error);
  return typeof data === 'string' ? data : null;
}

// Status of the newest link of the signed-in owner. The view has no raw token.
export async function getMyShareTokenStatus(): Promise<ShareTokenStatus | null> {
  const { data, error } = await supabase
    .from('my_share_tokens')
    .select('id, created_at, expires_at, is_used, used_at, revoked_at')
    .order('created_at', { ascending: false })
    .limit(1);
  if (error) throw fromRpcError(error);

  const rows = (data as unknown as any[]) || [];
  const row = rows[0];
  if (!row) return null;

  let state: ShareTokenState;
  if (row.is_used) state = 'used';
  else if (row.revoked_at) state = 'revoked';
  else if (new Date(row.expires_at).getTime() <= Date.now()) state = 'expired';
  else state = 'active';

  return {
    id: String(row.id),
    createdAt: String(row.created_at),
    expiresAt: String(row.expires_at),
    state,
  };
}
