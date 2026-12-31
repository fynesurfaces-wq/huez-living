'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, ShieldCheck } from 'lucide-react';
import { api, useMe, type FieldError } from '@/lib/admin-client';
import { formatDate, initials } from '@/lib/utils';
import { ROLE_PERMISSIONS } from '@/lib/permissions';
import { Card, EmptyState, PageHeader, Spinner } from '@/components/admin/ui/misc';
import { Button } from '@/components/admin/ui/Button';
import { Field, Input, Select } from '@/components/admin/ui/Form';
import { Modal } from '@/components/admin/ui/Overlay';
import { ActiveBadge, RoleBadge } from '@/components/admin/ui/Badge';
import { ConfirmDialog } from '@/components/admin/ui/ConfirmDialog';
import { fieldErr, toFieldErrors } from '@/components/admin/FormBits';

interface Staff { _id: string; name: string; email: string; role: 'superadmin' | 'admin' | 'editor'; isActive: boolean; lastLoginAt?: string; createdAt: string }

export default function StaffPage() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data, isLoading } = useQuery({ queryKey: ['staff'], queryFn: () => api<{ data: Staff[] }>('/staff').then((r) => r.data) });
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'editor' });
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [removing, setRemoving] = useState<Staff | null>(null);
  const [resetFor, setResetFor] = useState<Staff | null>(null);
  const [newPass, setNewPass] = useState('');
  const refresh = () => qc.invalidateQueries({ queryKey: ['staff'] });

  const create = useMutation({ mutationFn: () => api('/staff', { method: 'POST', body: form }), onSuccess: () => { toast.success('Staff account created'); setAdding(false); setForm({ name: '', email: '', password: '', role: 'editor' }); refresh(); }, onError: (e) => setErrors(toFieldErrors(e)) });
  const patch = useMutation({ mutationFn: ({ id, body }: { id: string; body: object }) => api(`/staff/${id}`, { method: 'PATCH', body }), onSuccess: () => { toast.success('Updated — they will need to sign in again'); setResetFor(null); setNewPass(''); refresh(); } });
  const remove = useMutation({ mutationFn: (id: string) => api(`/staff/${id}`, { method: 'DELETE' }), onSuccess: () => { toast.success('Account removed'); setRemoving(null); refresh(); } });

  return (
    <>
      <PageHeader title="Staff" description="Who can access the admin, and what they can do." actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => { setErrors([]); setAdding(true); }}>Add staff</Button>} />
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        {([['superadmin', 'Everything, including settings and staff.'], ['admin', 'Runs the store: orders, products, customers, leads, content, discounts.'], ['editor', 'Catalogue and content only: products, collections, journal, cities, FAQs.']] as const).map(([r, d]) => (
          <Card key={r} className="p-4"><RoleBadge role={r} /><p className="mt-2 text-sm text-ink-soft">{d}</p><p className="mt-1 text-xs text-muted-foreground">{ROLE_PERMISSIONS[r].length} permissions</p></Card>
        ))}
      </div>
      <Card>
        {isLoading ? <div className="flex justify-center py-16"><Spinner /></div> : !data?.length ? <EmptyState icon={<ShieldCheck className="h-5 w-5" />} title="No staff" /> : (
          <ul className="divide-y divide-border">
            {data.map((u) => {
              const self = u._id === me?.user.id;
              const locked = self || u.role === 'superadmin';
              return (
                <li key={u._id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-800">{initials(u.name)}</span>
                  <div className="min-w-0 flex-1"><p className="font-medium">{u.name}{self && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}</p><p className="text-sm text-muted-foreground">{u.email} · last sign-in {u.lastLoginAt ? formatDate(u.lastLoginAt, true) : 'never'}</p></div>
                  {locked ? <RoleBadge role={u.role} /> : (
                    <Select value={u.role} onChange={(e) => patch.mutate({ id: u._id, body: { role: e.target.value } })} containerClassName="w-32" aria-label={`Role for ${u.name}`}><option value="admin">Admin</option><option value="editor">Editor</option></Select>
                  )}
                  <ActiveBadge active={u.isActive} off="Disabled" />
                  {!locked && (
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => patch.mutate({ id: u._id, body: { isActive: !u.isActive } })}>{u.isActive ? 'Disable' : 'Enable'}</Button>
                      <Button size="sm" variant="ghost" onClick={() => setResetFor(u)}>Reset password</Button>
                      <Button size="sm" variant="ghost" className="text-danger" onClick={() => setRemoving(u)}>Remove</Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add staff member" footer={<><Button variant="outline" onClick={() => setAdding(false)}>Cancel</Button><Button loading={create.isPending} onClick={() => create.mutate()}>Create account</Button></>}>
        <div className="space-y-4">
          <Field label="Name" error={fieldErr(errors, 'name')}><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Email" error={fieldErr(errors, 'email')}><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Temporary password" hint="10+ characters with upper, lower case and a number. Share it securely." error={fieldErr(errors, 'password')}><Input type="text" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <Field label="Role"><Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="editor">Editor</option><option value="admin">Admin</option></Select></Field>
        </div>
      </Modal>
      <Modal open={!!resetFor} onClose={() => setResetFor(null)} title={`Reset password for ${resetFor?.name}`} size="sm" footer={<><Button variant="outline" onClick={() => setResetFor(null)}>Cancel</Button><Button disabled={newPass.length < 10} loading={patch.isPending} onClick={() => resetFor && patch.mutate({ id: resetFor._id, body: { password: newPass } })}>Set password</Button></>}>
        <Field label="New password" hint="10+ characters with upper, lower case and a number. They'll be signed out everywhere."><Input value={newPass} onChange={(e) => setNewPass(e.target.value)} autoComplete="new-password" /></Field>
      </Modal>
      <ConfirmDialog open={!!removing} onClose={() => setRemoving(null)} onConfirm={() => removing && remove.mutate(removing._id)} loading={remove.isPending} title={`Remove ${removing?.name}?`} message="They lose access immediately. Their past actions stay in order history." confirmLabel="Remove" />
    </>
  );
}
