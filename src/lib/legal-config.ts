// TODO(legal): Los valores "[POR DEFINIR: ...]" son placeholders. Deben ser
// completados por Hi! Delivery con datos reales antes de publicar.
// TODO(legal): El texto de /site/terminos es un BORRADOR y debe ser revisado
// por un abogado mexicano antes de su publicación definitiva.
export const LEGAL_CONFIG = {
  brandName: 'Hi! Delivery',
  legalName: '[POR DEFINIR: razón social]',
  address: '[POR DEFINIR: domicilio]',
  contactEmail: '[POR DEFINIR: correo de contacto y notificaciones]',
  privacyEmail: '[POR DEFINIR: correo de privacidad]',
  // TODO(legal): definir el contacto de soporte (correo o WhatsApp) que se muestra en los avisos de registro.
  supportContact: '[POR DEFINIR: contacto de soporte (correo o WhatsApp)]',
  jurisdictionCity: 'Culiacán, Sinaloa',
  termsVersion: '2026-12-10',
  termsLastUpdated: '10 de diciembre de 2026',
  // TODO(legal): cambiar a true y enlazar a /site/privacidad cuando exista el Aviso de Privacidad.
  hasPrivacyPage: false,
} as const;

/** Devuelve el contacto de soporte solo si ya fue definido (no es placeholder). */
export function getSupportContact(): string | null {
  const value: string = LEGAL_CONFIG.supportContact;
  return value.startsWith('[POR DEFINIR') ? null : value;
}
