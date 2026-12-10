'use client';

import { LoginAccountCard } from '@/components/admin/login-account-card';

export function RiderLoginAccountCard({ riderId }: { riderId: string }) {
  return (
    <LoginAccountCard
      endpoint={`/api/riders/${encodeURIComponent(riderId)}/login-account`}
      responseKey="account"
      title="Cuenta de acceso"
      description="Datos de acceso del usuario vinculado a este repartidor."
      nameLabel="Repartidor"
      phoneLabel="Teléfono del repartidor"
      dialogTitle="Cambiar contraseña del repartidor"
      missingAccountMessage="Este repartidor aún no tiene cuenta de acceso."
      idPrefix="rider"
    />
  );
}
