'use client';

import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';

type LoginAccount = { name: string | null; email: string | null; phone: string | null; status: string | null };

export type LoginAccountCardProps = {
  /** Endpoint GET/PATCH de la cuenta (por ejemplo `/api/riders/<id>/login-account`). */
  endpoint: string;
  /** Clave del objeto en la respuesta GET. */
  responseKey: string;
  title: string;
  description: string;
  nameLabel: string;
  phoneLabel: string;
  dialogTitle: string;
  /** Mensaje amable cuando la API responde 404 (sin cuenta). */
  missingAccountMessage: string;
  /** Prefijo para ids de los inputs (único por tarjeta). */
  idPrefix: string;
};

const PASSWORD_PATTERN = /^(?=.*[A-Z\d@$!%*?&]).{8,}$/;

export function LoginAccountCard({
  endpoint, responseKey, title, description, nameLabel, phoneLabel, dialogTitle, missingAccountMessage, idPrefix,
}: LoginAccountCardProps) {
  const [account, setAccount] = useState<LoginAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'status' | 'alert'; message: string } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setMissing(false);
    setAccount(null);
    void fetch(endpoint, { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}));
        if (response.status === 404) {
          if (active) setMissing(true);
          return;
        }
        if (!response.ok) throw new Error(typeof payload.error === 'string' ? payload.error : 'No se pudo cargar la cuenta de acceso.');
        if (active) setAccount(payload[responseKey] as LoginAccount);
      })
      .catch((error: unknown) => {
        if (active) setFeedback({ type: 'alert', message: error instanceof Error ? error.message : 'No se pudo cargar la cuenta de acceso.' });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [endpoint, responseKey]);

  const resetDialog = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setPassword('');
      setPasswordConfirmation('');
    }
  };

  const updatePassword = async () => {
    if (password !== passwordConfirmation) {
      setFeedback({ type: 'alert', message: 'Las contraseñas no coinciden.' });
      return;
    }
    if (!PASSWORD_PATTERN.test(password)) {
      setFeedback({ type: 'alert', message: 'Usa al menos 8 caracteres y agrega una mayúscula, un número o un símbolo.' });
      return;
    }

    setPending(true);
    setFeedback(null);
    try {
      const response = await fetch(endpoint, {
        method: 'PATCH',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, passwordConfirmation }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof payload.error === 'string' ? payload.error : 'No se pudo cambiar la contraseña.');

      setFeedback({ type: 'status', message: payload.message || 'La contraseña se actualizó correctamente.' });
      resetDialog(false);
    } catch (error) {
      setFeedback({ type: 'alert', message: error instanceof Error ? error.message : 'No se pudo cambiar la contraseña.' });
    } finally {
      setPending(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? <p className="text-sm text-muted-foreground">Cargando datos de la cuenta…</p> : missing ? (
          <p role="status" className="text-sm text-muted-foreground">{missingAccountMessage}</p>
        ) : account ? (
          <div className="grid gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">{nameLabel}</p>
              <p className="font-medium">{account.name || 'No registrado'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Correo de acceso</p>
              <p className="font-medium break-all">{account.email || 'No registrado'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">{phoneLabel}</p>
              <p className="font-medium">{account.phone || 'No registrado'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Estado de la cuenta</p>
              <p className="font-medium">{account.status === 'ACTIVE' ? 'Activa' : account.status === 'INACTIVE' ? 'Inactiva' : 'No disponible'}</p>
            </div>
          </div>
        ) : null}

        {feedback && <p role={feedback.type} className="text-sm">{feedback.message}</p>}

        {!missing && (
          <Dialog open={dialogOpen} onOpenChange={resetDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" disabled={loading || !account}>Cambiar contraseña</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{dialogTitle}</DialogTitle>
                <DialogDescription>
                  Define una nueva contraseña para {account?.email || 'el usuario asociado'}. La contraseña actual no se muestra ni se envía automáticamente.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor={`${idPrefix}-new-password`}>Nueva contraseña</Label>
                  <PasswordInput
                    id={`${idPrefix}-new-password`}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={pending}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`${idPrefix}-new-password-confirmation`}>Confirmar contraseña</Label>
                  <PasswordInput
                    id={`${idPrefix}-new-password-confirmation`}
                    autoComplete="new-password"
                    value={passwordConfirmation}
                    onChange={(event) => setPasswordConfirmation(event.target.value)}
                    disabled={pending}
                  />
                </div>
                <p className="text-xs text-muted-foreground">Mínimo 8 caracteres y una mayúscula, un número o un símbolo.</p>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => resetDialog(false)} disabled={pending}>Cancelar</Button>
                <Button onClick={() => void updatePassword()} disabled={pending || !password || !passwordConfirmation}>
                  {pending ? 'Guardando…' : 'Guardar contraseña'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </CardContent>
    </Card>
  );
}
