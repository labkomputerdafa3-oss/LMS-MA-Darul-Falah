export const SCHOOL_ID = 'ma-darul-falah';
export const SCHOOL_NAME = 'MA Darul Falah';
export const BOOTSTRAPPED_ADMIN_EMAIL = 'labkomputerdafa3@gmail.com';

export const LIMITS = {
  ID_MAX: 128,
  NAME_MAX: 120,
  SHORT_LABEL_MAX: 80,
  CODE_MAX: 24,
  NIP_NISN_MAX: 40,
  EMAIL_MAX: 200,
  PHONE_MAX: 32,
  TITLE_MAX: 160,
  DESC_MAX: 2000,
  CONTENT_BODY_MAX: 40000,
  INSTRUCTIONS_MAX: 8000,
  ANSWER_MAX: 15000,
  FEEDBACK_MAX: 2000,
  MESSAGE_MAX: 4000,
  URL_MAX: 1000,
  MATERIAL_FILE_BYTES_MAX: 500000,
  MATERIAL_BASE64_MAX: 700000,
  SUBMISSION_FILE_BYTES_MAX: 420000,
  SUBMISSION_BASE64_MAX: 600000,
} as const;

export const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function sanitizeIdSegment(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return cleaned.length > 0 ? cleaned : 'id';
}

export function generateDocId(prefix: string): string {
  const safePrefix = sanitizeIdSegment(prefix);
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${safePrefix}_${ts}_${rand}`.slice(0, LIMITS.ID_MAX);
}

export function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}
