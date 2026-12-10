import { NextResponse } from 'next/server';

import { AdminSessionError } from '@/lib/auth/admin-session';

export const AUDIT_NO_STORE = { 'Cache-Control': 'no-store, max-age=0' };
export const AUDIT_MAX_LIMIT = 100;
export const AUDIT_DEFAULT_LIMIT = 25;

export const NOTIFICATION_CHANNELS = ['whatsapp', 'push', 'email', 'sms'] as const;
export const NOTIFICATION_STATUSES = ['pending', 'sent', 'failed'] as const;

const KEY_PATTERN = /^[A-Za-z0-9._:-]{1,100}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function auditJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: AUDIT_NO_STORE });
}

export function auditAuthError(error: unknown) {
  if (error instanceof AdminSessionError) {
    return auditJson({ error: error.status === 401 ? 'Authentication required' : 'Forbidden' }, error.status);
  }
  return auditJson({ error: 'Unable to load audit data' }, 503);
}

export function parseLimit(value: string | null): number {
  const n = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(n) || n < 1) return AUDIT_DEFAULT_LIMIT;
  return Math.min(n, AUDIT_MAX_LIMIT);
}

export function parseKey(value: string | null): string | null | 'invalid' {
  if (!value) return null;
  return KEY_PATTERN.test(value) ? value : 'invalid';
}

export function parseEnum<T extends string>(value: string | null, allowed: readonly T[]): T | null | 'invalid' {
  if (!value) return null;
  return (allowed as readonly string[]).includes(value) ? (value as T) : 'invalid';
}

/** Acepta fecha (YYYY-MM-DD) o ISO con hora. `end` lleva una fecha sola al final del dia (UTC). */
export function parseDate(value: string | null, end = false): string | null | 'invalid' {
  if (!value) return null;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const ms = Date.parse(dateOnly ? `${value}T${end ? '23:59:59.999' : '00:00:00.000'}Z` : value);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : 'invalid';
}

export interface AuditCursor {
  createdAt: string;
  id: string;
}

export function encodeCursor(row: { created_at: string; id: string }): string {
  return Buffer.from(JSON.stringify([row.created_at, row.id])).toString('base64url');
}

export function decodeCursor(value: string | null): AuditCursor | null | 'invalid' {
  if (!value) return null;
  try {
    const [createdAt, id] = JSON.parse(Buffer.from(value, 'base64url').toString('utf8')) as [unknown, unknown];
    if (typeof createdAt !== 'string' || typeof id !== 'string') return 'invalid';
    if (!Number.isFinite(Date.parse(createdAt)) || !UUID_PATTERN.test(id)) return 'invalid';
    if (!/^[0-9T:.+\-Z ]+$/.test(createdAt)) return 'invalid';
    return { createdAt, id };
  } catch {
    return 'invalid';
  }
}

/** Filtro PostgREST de keyset para orden created_at desc, id desc. Valores ya validados. */
export function cursorFilter(cursor: AuditCursor): string {
  return `created_at.lt."${cursor.createdAt}",and(created_at.eq."${cursor.createdAt}",id.lt.${cursor.id})`;
}

export function maskRecipient(value: unknown): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return '';
  const at = text.indexOf('@');
  if (at > 0) return `${text.slice(0, 1)}***${text.slice(at)}`;
  const digits = text.replace(/\D/g, '');
  if (digits.length >= 7) return `${'*'.repeat(Math.max(digits.length - 4, 3))}${digits.slice(-4)}`;
  return text.length <= 2 ? '***' : `${text.slice(0, 2)}***`;
}

/** Oculta correos y numeros largos dentro de textos de error. */
export function redactFreeText(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null;
  return value
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, (m) => maskRecipient(m))
    .replace(/\+?\d[\d\s-]{6,}\d/g, (m) => maskRecipient(m))
    .slice(0, 500);
}
