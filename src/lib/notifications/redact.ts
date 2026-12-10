/**
 * Utilidades para no guardar correos completos ni datos sensibles en logs.
 * Nunca lanzan: ante entradas raras devuelven un valor seguro.
 */

const EMAIL_PATTERN = /[A-Z0-9._%+'-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

/**
 * Enmascara un correo: primera letra del usuario + *** + @dominio completo.
 * Ejemplo: `juan@gmail.com` -> `j***@gmail.com`.
 * Si la entrada no parece un correo devuelve `[correo]`.
 */
export function maskEmail(email: string): string {
  if (typeof email !== 'string') return '[correo]';
  const value = email.trim();
  const at = value.lastIndexOf('@');
  if (at < 1 || at === value.length - 1) return '[correo]';
  const local = value.slice(0, at);
  const domain = value.slice(at + 1);
  if (/\s/.test(value)) return '[correo]';
  const first = Array.from(local)[0] ?? '';
  return `${first}***@${domain}`;
}

/** Reemplaza cualquier dirección de correo dentro de un texto por su versión enmascarada. */
export function redactEmailAddresses(text: string): string {
  if (typeof text !== 'string' || text.length === 0) return '';
  return text.replace(EMAIL_PATTERN, (match) => maskEmail(match));
}
