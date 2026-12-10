export const ACTION_LABELS: Record<string, string> = {
  'user.password_changed_by_admin': 'Contraseña cambiada por un administrador',
};

export const TARGET_LABELS: Record<string, string> = {
  rider: 'Repartidor',
  business: 'Negocio',
  user: 'Usuario',
};

export const CHANNEL_LABELS: Record<string, string> = {
  whatsapp: 'WhatsApp',
  push: 'Push',
  email: 'Correo',
  sms: 'SMS',
};

export const STATUS_LABELS: Record<string, string> = {
  pending: 'Pendiente',
  sent: 'Enviada',
  failed: 'Fallida',
};

export function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'medium' });
}
