'use client';

import { LoginAccountCard } from '@/components/admin/login-account-card';

export function OwnerAccountCard({ businessId }: { businessId: string }) {
  return (
    <LoginAccountCard
      endpoint={`/api/businesses/${encodeURIComponent(businessId)}/owner-account`}
      responseKey="owner"
      title="Cuenta del propietario"
      description="Datos de acceso del usuario vinculado a este negocio."
      nameLabel="Propietario"
      phoneLabel="Teléfono del negocio (WhatsApp)"
      dialogTitle="Cambiar contraseña del propietario"
      missingAccountMessage="Este negocio aún no tiene cuenta de propietario."
      idPrefix="owner"
    />
  );
}
