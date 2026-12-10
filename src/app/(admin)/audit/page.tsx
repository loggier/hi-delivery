"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/store/auth-store";
import {
  CHANNEL_LABELS,
  STATUS_LABELS,
  TARGET_LABELS,
  actionLabel,
  formatDateTime,
} from "./audit-labels";

const ALL = "all";
const PAGE_SIZE = 25;

interface NotificationItem {
  id: string;
  template_key: string;
  channel: string;
  status: string;
  recipient: string;
  error_message: string | null;
  rendered_subject: string | null;
  created_at: string;
}

interface EventItem {
  id: string;
  created_at: string;
  actor_name: string | null;
  actor_email: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  ip: string | null;
}

interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

async function fetchPage<T>(path: string, params: Record<string, string>): Promise<Page<T>> {
  const search = new URLSearchParams({ limit: String(PAGE_SIZE) });
  Object.entries(params).forEach(([key, value]) => {
    if (value && value !== ALL) search.set(key, value);
  });
  const response = await fetch(`${path}?${search.toString()}`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(response.status === 403 ? "No tienes permiso para ver la auditoría." : "No se pudo cargar la información.");
  }
  return response.json();
}

function statusVariant(status: string): "default" | "secondary" | "destructive" {
  if (status === "sent") return "default";
  if (status === "failed") return "destructive";
  return "secondary";
}

interface PagerProps {
  page: number;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  disabled: boolean;
}

function Pager({ page, hasNext, onPrev, onNext, disabled }: PagerProps) {
  return (
    <div className="flex items-center justify-between pt-4">
      <span className="text-sm text-muted-foreground" aria-live="polite">Página {page + 1}</span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onPrev} disabled={disabled || page === 0}>Anterior</Button>
        <Button variant="outline" size="sm" onClick={onNext} disabled={disabled || !hasNext}>Siguiente</Button>
      </div>
    </div>
  );
}

function TableState({ isLoading, error, empty, colSpan }: { isLoading: boolean; error: Error | null; empty: boolean; colSpan: number }) {
  if (isLoading) {
    return (
      <TableRow>
        <TableCell colSpan={colSpan}><Skeleton className="h-8 w-full" /></TableCell>
      </TableRow>
    );
  }
  if (error) {
    return (
      <TableRow>
        <TableCell colSpan={colSpan} className="text-center text-destructive" role="alert">{error.message}</TableCell>
      </TableRow>
    );
  }
  if (empty) {
    return (
      <TableRow>
        <TableCell colSpan={colSpan} className="text-center text-muted-foreground">No hay registros con estos filtros.</TableCell>
      </TableRow>
    );
  }
  return null;
}

function usePagedQuery<T>(key: string, path: string, filters: Record<string, string>) {
  const [cursors, setCursors] = useState<string[]>([""]);
  const page = cursors.length - 1;
  const cursor = cursors[page];
  const query = useQuery<Page<T>, Error>({
    queryKey: ["audit", key, filters, cursor],
    queryFn: () => fetchPage<T>(path, { ...filters, cursor }),
  });
  return {
    query,
    page,
    next: () => query.data?.nextCursor && setCursors((c) => [...c, query.data!.nextCursor!]),
    prev: () => setCursors((c) => (c.length > 1 ? c.slice(0, -1) : c)),
    reset: () => setCursors([""]),
  };
}

function DateFilters({ from, to, onFrom, onTo }: { from: string; to: string; onFrom: (v: string) => void; onTo: (v: string) => void }) {
  return (
    <>
      <div className="space-y-1">
        <Label htmlFor="audit-from">Desde</Label>
        <Input id="audit-from" type="date" value={from} onChange={(e) => onFrom(e.target.value)} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="audit-to">Hasta</Label>
        <Input id="audit-to" type="date" value={to} onChange={(e) => onTo(e.target.value)} />
      </div>
    </>
  );
}

function NotificationsTab() {
  const [channel, setChannel] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [templateKey, setTemplateKey] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const filters = { channel, status, template_key: templateKey.trim(), from, to };
  const { query, page, next, prev, reset } = usePagedQuery<NotificationItem>("notifications", "/api/audit/notifications", filters);
  const items = query.data?.items ?? [];
  const change = (setter: (v: string) => void) => (value: string) => { setter(value); reset(); };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notificaciones enviadas</CardTitle>
        <CardDescription>Historial de mensajes. No se muestra el contenido ni las variables; los destinatarios aparecen enmascarados.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-5">
          <div className="space-y-1">
            <Label htmlFor="audit-channel">Canal</Label>
            <Select value={channel} onValueChange={change(setChannel)}>
              <SelectTrigger id="audit-channel"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todos</SelectItem>
                {Object.entries(CHANNEL_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-status">Estado</Label>
            <Select value={status} onValueChange={change(setStatus)}>
              <SelectTrigger id="audit-status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todos</SelectItem>
                {Object.entries(STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-template">Plantilla</Label>
            <Input id="audit-template" placeholder="p. ej. password.changed" value={templateKey} onChange={(e) => change(setTemplateKey)(e.target.value)} />
          </div>
          <DateFilters from={from} to={to} onFrom={change(setFrom)} onTo={change(setTo)} />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Plantilla</TableHead>
              <TableHead>Canal</TableHead>
              <TableHead>Destinatario</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Detalle</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableState isLoading={query.isLoading} error={query.error} empty={!query.isLoading && !query.error && items.length === 0} colSpan={6} />
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="whitespace-nowrap">{formatDateTime(item.created_at)}</TableCell>
                <TableCell className="font-mono text-xs">{item.template_key}</TableCell>
                <TableCell>{CHANNEL_LABELS[item.channel] ?? item.channel}</TableCell>
                <TableCell>{item.recipient || "—"}</TableCell>
                <TableCell><Badge variant={statusVariant(item.status)}>{STATUS_LABELS[item.status] ?? item.status}</Badge></TableCell>
                <TableCell className="max-w-xs text-sm text-muted-foreground">{item.error_message ?? item.rendered_subject ?? "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pager page={page} hasNext={Boolean(query.data?.nextCursor)} onPrev={prev} onNext={next} disabled={query.isFetching} />
      </CardContent>
    </Card>
  );
}

function EventsTab() {
  const [action, setAction] = useState("");
  const [targetType, setTargetType] = useState(ALL);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const filters = { action: action.trim(), target_type: targetType, from, to };
  const { query, page, next, prev, reset } = usePagedQuery<EventItem>("events", "/api/audit/events", filters);
  const items = query.data?.items ?? [];
  const change = (setter: (v: string) => void) => (value: string) => { setter(value); reset(); };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cambios y acciones</CardTitle>
        <CardDescription>Acciones sensibles realizadas por administradores. Nunca se guardan contraseñas ni tokens.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="space-y-1">
            <Label htmlFor="audit-action">Acción</Label>
            <Input id="audit-action" placeholder="p. ej. user.password_changed_by_admin" value={action} onChange={(e) => change(setAction)(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="audit-target">Objetivo</Label>
            <Select value={targetType} onValueChange={change(setTargetType)}>
              <SelectTrigger id="audit-target"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Todos</SelectItem>
                {Object.entries(TARGET_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <DateFilters from={from} to={to} onFrom={change(setFrom)} onTo={change(setTo)} />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Quién</TableHead>
              <TableHead>Acción</TableHead>
              <TableHead>Objetivo</TableHead>
              <TableHead>IP</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableState isLoading={query.isLoading} error={query.error} empty={!query.isLoading && !query.error && items.length === 0} colSpan={5} />
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="whitespace-nowrap">{formatDateTime(item.created_at)}</TableCell>
                <TableCell>
                  <div className="text-sm font-medium">{item.actor_name ?? "—"}</div>
                  <div className="text-xs text-muted-foreground">{item.actor_email ?? ""}</div>
                </TableCell>
                <TableCell>{actionLabel(item.action)}</TableCell>
                <TableCell>
                  <div className="text-sm">{item.target_type ? (TARGET_LABELS[item.target_type] ?? item.target_type) : "—"}</div>
                  <div className="font-mono text-xs text-muted-foreground">{item.target_id ?? ""}</div>
                </TableCell>
                <TableCell className="font-mono text-xs">{item.ip ?? "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Pager page={page} hasNext={Boolean(query.data?.nextCursor)} onPrev={prev} onNext={next} disabled={query.isFetching} />
      </CardContent>
    </Card>
  );
}

export default function AuditPage() {
  const user = useAuthStore((state) => state.user);
  if (user && user.role_id !== "role-admin") {
    return (
      <div className="rounded-lg border bg-card p-6 text-sm" role="alert">
        Solo el super administrador puede ver la auditoría.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Auditoría" description="Consulta notificaciones enviadas y acciones sensibles del panel." />
      <Tabs defaultValue="notifications">
        <TabsList>
          <TabsTrigger value="notifications">Notificaciones</TabsTrigger>
          <TabsTrigger value="events">Cambios y acciones</TabsTrigger>
        </TabsList>
        <TabsContent value="notifications"><NotificationsTab /></TabsContent>
        <TabsContent value="events"><EventsTab /></TabsContent>
      </Tabs>
    </div>
  );
}
