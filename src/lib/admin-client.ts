'use client';

import { QueryClient, keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Permission, Role } from './permissions';

export interface Pagination { page: number; limit: number; total: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean }
export interface FieldError { field: string; message: string }

export class ClientError extends Error {
  constructor(public status: number, message: string, public code?: string, public details?: unknown) {
    super(message);
  }
  get fieldErrors(): FieldError[] {
    return Array.isArray(this.details) ? (this.details as FieldError[]).filter((d) => d && 'field' in d) : [];
  }
}

/** fetch wrapper for /api/admin — the HttpOnly session cookie rides along automatically. */
export async function api<T = unknown>(path: string, init: Omit<RequestInit, 'body'> & { body?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api/admin${path}`, {
    ...init,
    credentials: 'same-origin',
    headers: { ...(init.body !== undefined && { 'Content-Type': 'application/json' }), ...init.headers },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined' && !path.startsWith('/auth/')) {
      // Force a full navigation so the expired admin state is discarded.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname)}`;
    }
    throw new ClientError(res.status, json?.error?.message || 'Request failed', json?.error?.code, json?.error?.details);
  }
  return json as T;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

export const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: (n, e) => !(e instanceof ClientError && e.status < 500) && n < 2 },
      mutations: { onError: (e) => toast.error(errorMessage(e)) },
    },
  });

// ── Generic resource hooks (match /api/admin/[resource]) ──
export interface ListResult<T> { data: T[]; pagination: Pagination }

export function useList<T>(resource: string, params: Record<string, string | number | undefined>) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])).toString();
  return useQuery({ queryKey: [resource, 'list', qs], queryFn: () => api<ListResult<T>>(`/${resource}?${qs}`), placeholderData: keepPreviousData });
}

export function useOne<T>(resource: string, id?: string | null) {
  return useQuery({ queryKey: [resource, 'one', id], queryFn: () => api<{ data: T }>(`/${resource}/${id}`).then((r) => r.data), enabled: !!id && id !== 'new' });
}

export function useSave<T>(resource: string, opts: { onSaved?: (doc: T) => void; success?: string } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id?: string; data: unknown }) =>
      api<{ data: T }>(id ? `/${resource}/${id}` : `/${resource}`, { method: id ? 'PATCH' : 'POST', body: data }).then((r) => r.data),
    onSuccess: (doc) => {
      qc.invalidateQueries({ queryKey: [resource] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(opts.success ?? 'Saved');
      opts.onSaved?.(doc);
    },
  });
}

export function useRemove(resource: string, onDone?: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`/${resource}/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [resource] });
      toast.success('Deleted');
      onDone?.();
    },
  });
}

export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () => api<{ data: { user: { id: string; name: string; role: Role }; permissions: Permission[] } }>('/auth/me').then((r) => r.data),
    staleTime: 5 * 60_000,
  });
}

export interface CategoryOption { _id: string; name: string; slug: string; parent?: string | null }
export const useCategoryOptions = () =>
  useQuery({ queryKey: ['categories', 'options'], queryFn: () => api<{ data: CategoryOption[] }>('/options?what=categories').then((r) => r.data), staleTime: 60_000 });
export const useProductOptions = () =>
  useQuery({ queryKey: ['products', 'options'], queryFn: () => api<{ data: { _id: string; name: string; sku: string; slug: string }[] }>('/options?what=products').then((r) => r.data), staleTime: 60_000 });

/** Upload one file straight to ImageKit with server-signed credentials. */
export async function uploadToImageKit(file: File, folder = '/huez'): Promise<{ url: string; fileId: string }> {
  if (!file.type.startsWith('image/')) throw new Error('Only image files can be uploaded');
  if (file.size > 10 * 1024 * 1024) throw new Error('Images must be under 10 MB');
  const { data: auth } = await api<{ data: { token: string; expire: number; signature: string; publicKey: string } }>('/imagekit-auth');
  const form = new FormData();
  form.append('file', file);
  form.append('fileName', file.name.replace(/[^\w.-]+/g, '-').toLowerCase());
  form.append('folder', folder);
  form.append('useUniqueFileName', 'true');
  form.append('publicKey', auth.publicKey);
  form.append('signature', auth.signature);
  form.append('expire', String(auth.expire));
  form.append('token', auth.token);
  const res = await fetch('https://upload.imagekit.io/api/v1/files/upload', { method: 'POST', body: form });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.message || 'Upload failed');
  return { url: json.url, fileId: json.fileId };
}
