import { describe, expect, it } from 'vitest';
import { maskEmail, redactEmailAddresses } from '@/lib/notifications/redact';

describe('maskEmail', () => {
  it('enmascara un correo normal', () => {
    expect(maskEmail('juan@gmail.com')).toBe('j***@gmail.com');
  });
  it('maneja usuario de un carácter', () => {
    expect(maskEmail('a@dominio.mx')).toBe('a***@dominio.mx');
  });
  it('recorta espacios', () => {
    expect(maskEmail('  juan@gmail.com ')).toBe('j***@gmail.com');
  });
  it('no lanza con entradas raras', () => {
    expect(maskEmail('')).toBe('[correo]');
    expect(maskEmail('sin-arroba')).toBe('[correo]');
    expect(maskEmail('@dominio.com')).toBe('[correo]');
    expect(maskEmail('usuario@')).toBe('[correo]');
    expect(maskEmail(undefined as unknown as string)).toBe('[correo]');
    expect(maskEmail(null as unknown as string)).toBe('[correo]');
  });
});

describe('redactEmailAddresses', () => {
  it('enmascara un correo dentro de un error SMTP', () => {
    expect(redactEmailAddresses('550 No such user: juan@gmail.com')).toBe(
      '550 No such user: j***@gmail.com',
    );
  });
  it('enmascara varios correos', () => {
    expect(redactEmailAddresses('de a@x.com para maria.lopez@empresa.com.mx fallo')).toBe(
      'de a***@x.com para m***@empresa.com.mx fallo',
    );
  });
  it('deja intacto el texto sin correos', () => {
    expect(redactEmailAddresses('Connection timeout')).toBe('Connection timeout');
  });
  it('devuelve cadena vacía con entradas vacías o raras', () => {
    expect(redactEmailAddresses('')).toBe('');
    expect(redactEmailAddresses(undefined as unknown as string)).toBe('');
  });
});
