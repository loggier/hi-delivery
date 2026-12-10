import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { hashPassword } from '@/lib/auth-utils';
import { USER_SAFE_SELECT } from '@/lib/db-columns';
import { updateUserSchema } from '@/lib/schemas';
import { AdminSessionError, requireAdminOperationSession } from '@/lib/auth/admin-session';
import { isSameOriginRequest } from '@/lib/security/same-origin';
import { afterAdminPasswordChange, passwordUpdateFields } from '@/lib/audit/password-change';
import { writeAuditLog } from '@/lib/audit/audit-log';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' };

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  // 1) Origen y sesión de role-admin para TODO body (no solo cambio de contraseña).
  if (!isSameOriginRequest(request)) {
    return json({ message: 'Solicitud no permitida.' }, 403);
  }

  let admin: Awaited<ReturnType<typeof requireAdminOperationSession>>;
  try {
    admin = await requireAdminOperationSession();
  } catch (authError) {
    if (authError instanceof AdminSessionError) {
      return json(
        { message: authError.status === 401 ? 'Autenticación requerida.' : 'Acceso denegado.' },
        authError.status,
      );
    }
    console.error('Admin session check failed');
    return json({ message: 'Error interno del servidor.' }, 500);
  }

  const { id } = await context.params;
  if (!id) {
    return json({ message: 'User ID es requerido.' }, 400);
  }

  const supabaseAdmin = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      cookies: { get: () => undefined, set: () => {}, remove: () => {} },
      db: { schema: process.env.SUPABASE_SCHEMA! },
    }
  );

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json({ message: 'Datos proporcionados no válidos.' }, 400);
    }

    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return json({ message: 'Datos proporcionados no válidos.', errors: parsed.error.flatten().fieldErrors }, 400);
    }

    // Separamos los campos que no van a la BD
    const { password, passwordConfirmation: _passwordConfirmation, ...updateData } = parsed.data;
    void _passwordConfirmation;
    const finalUpdateData: Record<string, unknown> = { ...updateData };

    // El rol debe existir en la tabla de roles real.
    const { data: roleRow, error: roleError } = await supabaseAdmin
      .from('roles')
      .select('id')
      .eq('id', updateData.role_id)
      .maybeSingle();
    if (roleError) {
      console.error('User update: role lookup failed', { code: roleError.code });
      return json({ message: 'No se pudo actualizar el usuario.' }, 500);
    }
    if (!roleRow) {
      return json({ message: 'Rol no válido.' }, 400);
    }

    // Estado actual (para auditoría y para impedir la autoexclusión del admin).
    const { data: current, error: currentError } = await supabaseAdmin
      .from('users')
      .select('id, role_id, status')
      .eq('id', id)
      .maybeSingle();
    if (currentError) {
      console.error('User update: lookup failed', { code: currentError.code });
      return json({ message: 'No se pudo actualizar el usuario.' }, 500);
    }
    if (!current) {
      return json({ message: 'Usuario no encontrado.' }, 404);
    }

    if (current.id === admin.id || id === admin.id) {
      if (updateData.status !== 'ACTIVE') {
        return json({ message: 'No puedes desactivar tu propia cuenta.' }, 400);
      }
      if (updateData.role_id !== current.role_id) {
        return json({ message: 'No puedes cambiar tu propio rol.' }, 400);
      }
    }

    const changingPassword = Boolean(password && password.length > 0);
    if (changingPassword) {
      Object.assign(finalUpdateData, passwordUpdateFields(await hashPassword(password as string)));
    }

    const { data, error } = await supabaseAdmin
      .from('users')
      .update(finalUpdateData)
      .eq('id', id)
      // Sólo columnas seguras: nunca password ni web_push_token en la respuesta.
      .select(USER_SAFE_SELECT as '*')
      .single();

    if (error || !data) {
      console.error('User update failed', { code: error?.code });
      return json({ message: 'No se pudo actualizar el usuario.' }, 500);
    }

    if (current.role_id !== updateData.role_id) {
      await writeAuditLog({
        actor: admin,
        action: 'user.role_changed',
        targetType: 'user',
        targetId: id,
        targetUserId: id,
        metadata: { previous_role_id: current.role_id, new_role_id: updateData.role_id },
        request,
      });
    }
    if (current.status !== updateData.status) {
      await writeAuditLog({
        actor: admin,
        action: 'user.status_changed',
        targetType: 'user',
        targetId: id,
        targetUserId: id,
        metadata: { previous_status: current.status, new_status: updateData.status },
        request,
      });
    }

    if (changingPassword) {
      await afterAdminPasswordChange({
        actor: admin,
        targetType: 'user',
        targetId: id,
        targetUserId: id,
        request,
      });
    }

    // Nos aseguramos de no devolver el hash de la contraseña al cliente
    const safe = { ...(data as unknown as Record<string, unknown>) };
    delete safe.password;
    return json(safe);
  } catch {
    console.error('User update: unexpected error');
    return json({ message: 'Error interno del servidor.' }, 500);
  }
}
