import 'server-only';

import { NextResponse } from 'next/server';

import { AdminSessionError, requireAdminOperationSession, type AdminOperationUser } from '@/lib/auth/admin-session';
import { isSameOriginRequest } from '@/lib/security/same-origin';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' };

function deny(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: NO_STORE });
}

/**
 * Guard para handlers administrativos. Devuelve el admin autenticado o una NextResponse de error
 * (401/403 genéricos, no-store). Los métodos que cambian estado (POST/PUT/PATCH/DELETE) exigen
 * además mismo origen; los GET solo sesión de role-admin.
 */
export async function guardAdminRequest(request: Request): Promise<AdminOperationUser | NextResponse> {
  const method = request.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD' && !isSameOriginRequest(request)) {
    return deny('Solicitud no permitida.', 403);
  }
  try {
    return await requireAdminOperationSession();
  } catch (error) {
    if (error instanceof AdminSessionError) {
      return deny(error.status === 401 ? 'Autenticación requerida.' : 'Acceso denegado.', error.status);
    }
    console.error('Admin session check failed');
    return deny('Error interno del servidor.', 500);
  }
}

export function isGuardResponse(value: AdminOperationUser | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}
