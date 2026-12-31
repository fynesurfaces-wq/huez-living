'use client';

import { useState } from 'react';
import { FolderTree, Plus } from 'lucide-react';
import { useCategoryOptions, useList, useRemove, useSave, type FieldError } from '@/lib/admin-client';
import { DataTable, type Column } from '@/components/admin/data-table/DataTable';
import { useTable } from '@/components/admin/useTable';
import { PageHeader, Thumb } from '@/components/admin/ui/misc';
import { Button } from '@/components/admin/ui/Button';
import { Field, Input, Select, Switch, Textarea } from '@/components/admin/ui/Form';
import { Drawer } from '@/components/admin/ui/Overlay';
import { ActiveBadge, Badge } from '@/components/admin/ui/Badge';
import { ConfirmDialog } from '@/components/admin/ui/ConfirmDialog';
import { ImagesField, type Img } from '@/components/admin/ImagesField';
import { SeoFields, type Seo } from '@/components/admin/SeoFields';
import { fieldErr, toFieldErrors } from '@/components/admin/FormBits';

interface Cat { _id: string; name: string; slug: string; parent?: { _id: string; name: string } | null; h1?: string; intro?: string; description?: string; image?: Img | null; seo?: Seo; isActive: boolean; showInMenu: boolean; showOnHome: boolean; sortOrder: number }
type Form = Omit<Cat, '_id' | 'parent'> & { parent: string };

const EMPTY: Form = { name: '', slug: '', parent: '', h1: '', intro: '', description: '', image: null, seo: {}, isActive: true, showInMenu: true, showOnHome: false, sortOrder: 0 };

export default function CategoriesPage() {
  const t = useTable({ isActive: '' }, { sort: 'sortOrder', limit: 50 });
  const { data, isLoading, isFetching } = useList<Cat>('categories', t.params);
  const { data: options } = useCategoryOptions();
  const [editing, setEditing] = useState<{ id?: string; form: Form } | null>(null);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [deleting, setDeleting] = useState<Cat | null>(null);
  const save = useSave('categories', { onSaved: () => setEditing(null) });
  const remove = useRemove('categories', () => setDeleting(null));

  const open = (c?: Cat) => {
    setErrors([]);
    setEditing(c ? { id: c._id, form: { ...EMPTY, ...c, parent: c.parent?._id ?? '', h1: c.h1 ?? '', intro: c.intro ?? '', description: c.description ?? '', seo: c.seo ?? {} } } : { form: EMPTY });
  };
  const f = editing?.form;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setEditing((e) => e && { ...e, form: { ...e.form, [k]: v } });
  const err = (n: string) => fieldErr(errors, n);

  const columns: Column<Cat>[] = [
    { id: 'name', header: 'Collection', sortKey: 'name', hideable: false, cell: (r) => <div className="flex items-center gap-3"><Thumb src={r.image?.url} alt={r.name} /><div><p className="font-medium">{r.name}</p><p className="text-xs text-muted-foreground">/collections/{r.slug}</p></div></div> },
    { id: 'parent', header: 'Parent', cell: (r) => <span className="text-ink-soft">{r.parent?.name ?? '—'}</span> },
    { id: 'status', header: 'Status', cell: (r) => <div className="flex gap-1.5"><ActiveBadge active={r.isActive} />{r.showInMenu && <Badge>In menu</Badge>}{r.showOnHome && <Badge>Home</Badge>}</div> },
    { id: 'order', header: 'Order', sortKey: 'sortOrder', className: 'tabular-nums', cell: (r) => r.sortOrder },
  ];

  return (
    <>
      <PageHeader title="Collections" description="Group products into browsable collections. Each collection page gets its own H1, intro, FAQs and SEO." actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => open()}>Add collection</Button>} />
      <DataTable columns={columns} data={data?.data} pagination={data?.pagination} rowKey={(r) => r._id} state={t.state} onStateChange={t.onStateChange} isLoading={isLoading} isFetching={isFetching} onRowClick={open} searchPlaceholder="Search collections…"
        empty={{ icon: <FolderTree className="h-5 w-5" />, title: 'No collections yet', description: 'Run the seed script or add your first collection.' }} />

      <Drawer
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Edit collection' : 'New collection'}
        footer={
          <div className="flex w-full justify-between">
            {editing?.id ? <Button variant="ghost" className="text-danger" onClick={() => setDeleting(data?.data.find((c) => c._id === editing.id) ?? null)}>Delete</Button> : <span />}
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              <Button loading={save.isPending} onClick={() => f && save.mutate({ id: editing?.id, data: { ...f, parent: f.parent || null, slug: f.slug || undefined, image: f.image || null } }, { onError: (e) => setErrors(toFieldErrors(e)) })}>Save</Button>
            </div>
          </div>
        }
      >
        {f && (
          <div className="space-y-5">
            <Field label="Name" required error={err('name')}><Input value={f.name} onChange={(e) => set('name', e.target.value)} invalid={!!err('name')} /></Field>
            <Field label="Page heading (H1)" hint="Shown as the single H1 on the collection page. Defaults to the name." counter={{ value: f.h1?.length ?? 0, max: 90 }}><Input value={f.h1} onChange={(e) => set('h1', e.target.value)} placeholder={f.name} /></Field>
            <Field label="Parent collection">
              <Select value={f.parent} onChange={(e) => set('parent', e.target.value)}>
                <option value="">None (top level)</option>
                {options?.filter((o) => o._id !== editing?.id).map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
              </Select>
            </Field>
            <Field label="Intro" hint="1–2 sentences under the heading — a direct answer to “what is in this collection?”" counter={{ value: f.intro?.length ?? 0, max: 600 }}><Textarea rows={3} value={f.intro} onChange={(e) => set('intro', e.target.value)} /></Field>
            <Field label="Long description" hint="HTML, shown below the products (buying guide, styling ideas)."><Textarea rows={6} className="font-mono text-xs" value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
            <Field label="Image"><ImagesField value={f.image ? [f.image] : []} onChange={(v) => set('image', v[0] ?? null)} max={1} folder="/huez/collections" defaultAlt={f.name} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Switch checked={f.isActive} onChange={(v) => set('isActive', v)} label="Active" />
              <Switch checked={f.showInMenu} onChange={(v) => set('showInMenu', v)} label="Show in menu" />
            </div>
            <Switch checked={f.showOnHome} onChange={(v) => set('showOnHome', v)} label="Add to home" description="Show this active collection in the homepage collection grid." />
            <Field label="Sort order"><Input type="number" value={f.sortOrder} onChange={(e) => set('sortOrder', Number(e.target.value))} className="w-28" /></Field>
            <Field label="URL handle" hint="Auto-generated when empty."><Input value={f.slug} onChange={(e) => set('slug', e.target.value.toLowerCase())} /></Field>
            <SeoFields value={f.seo} onChange={(v) => set('seo', v)} path={`/collections/${f.slug || 'handle'}`} fallbackTitle={f.name} />
          </div>
        )}
      </Drawer>
      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={() => deleting && remove.mutate(deleting._id)} loading={remove.isPending} title={`Delete “${deleting?.name}”?`} message="Collections that still contain products or sub-collections can't be deleted." />
    </>
  );
}
