'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { useOne, useRemove, useSave, type FieldError } from '@/lib/admin-client';
import { Field, Input, Switch, Textarea } from '@/components/admin/ui/Form';
import { Button } from '@/components/admin/ui/Button';
import { Spinner } from '@/components/admin/ui/misc';
import { ConfirmDialog } from '@/components/admin/ui/ConfirmDialog';
import { SeoFields, type Seo } from '@/components/admin/SeoFields';
import { SaveBar, Section, fieldErr, toFieldErrors } from '@/components/admin/FormBits';

interface F { title: string; slug: string; intro: string; body: string; isPublished: boolean; showInFooter: boolean; seo: Seo }
const EMPTY: F = { title: '', slug: '', intro: '', body: '', isPublished: false, showInFooter: true, seo: {} };
const fromDoc = (d: any): F => ({ ...EMPTY, ...d, intro: d.intro ?? '', body: d.body ?? '', seo: d.seo ?? {} });

export default function PageEdit() {
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';
  const router = useRouter();
  const { data: doc, isLoading } = useOne<F>('pages', isNew ? null : id);
  const [form, setForm] = useState<F>(EMPTY);
  const [initial, setInitial] = useState(JSON.stringify(EMPTY));
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [del, setDel] = useState(false);
  useEffect(() => { if (doc) { const f = fromDoc(doc); setForm(f); setInitial(JSON.stringify(f)); } }, [doc]);
  const save = useSave<{ _id: string }>('pages', { onSaved: (d) => { setErrors([]); if (isNew) router.replace(`/admin/pages/${d._id}`); else { const f = fromDoc(d); setForm(f); setInitial(JSON.stringify(f)); } } });
  const remove = useRemove('pages', () => router.replace('/admin/pages'));
  const dirty = useMemo(() => JSON.stringify(form) !== initial, [form, initial]);
  const set = <K extends keyof F>(k: K, v: F[K]) => setForm((f) => ({ ...f, [k]: v }));
  const err = (n: string) => fieldErr(errors, n);
  const onSave = () => save.mutate({ id: isNew ? undefined : id, data: { ...form, slug: form.slug || undefined } }, { onError: (e) => setErrors(toFieldErrors(e)) });
  if (!isNew && isLoading) return <div className="flex justify-center py-24"><Spinner /></div>;
  return (
    <div className="pb-24">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/pages" className="rounded-lg border border-border bg-white p-2 text-ink-soft hover:bg-muted" aria-label="Back"><ArrowLeft className="h-4 w-4" /></Link>
          <h1 className="text-xl font-semibold tracking-tight">{isNew ? 'New page' : form.title}</h1>
        </div>
        {!isNew && <Button variant="outline" className="text-danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setDel(true)}>Delete</Button>}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title="Content">
            <Field label="Title (the page H1)" required error={err('title')}><Input value={form.title} onChange={(e) => set('title', e.target.value)} className="h-11 text-base" /></Field>
            <Field label="Intro" counter={{ value: form.intro.length, max: 600 }}><Textarea rows={3} value={form.intro} onChange={(e) => set('intro', e.target.value)} /></Field>
            <Field label="Body (HTML)" hint="Use <h2>/<h3> for sections. Scripts and unsafe tags are removed on save." error={err('body')}><Textarea rows={22} className="font-mono text-xs" value={form.body} onChange={(e) => set('body', e.target.value)} /></Field>
          </Section>
          <Section title="Search & AI listing">
            <Field label="URL" hint="Leave empty to generate from the title." error={err('slug')}><Input value={form.slug} onChange={(e) => set('slug', e.target.value.toLowerCase())} /></Field>
            <SeoFields value={form.seo} onChange={(v) => set('seo', v)} path={`/${form.slug || 'page'}`} fallbackTitle={form.title} />
          </Section>
        </div>
        <Section title="Visibility">
          <Switch checked={form.isPublished} onChange={(v) => set('isPublished', v)} label="Published" description="Visible on the store" />
          <Switch checked={form.showInFooter} onChange={(v) => set('showInFooter', v)} label="Link in footer" />
        </Section>
      </div>
      <SaveBar dirty={dirty || isNew} saving={save.isPending} onSave={onSave} onDiscard={isNew ? undefined : () => setForm(JSON.parse(initial))} label={isNew ? 'Create page' : 'Save'} />
      <ConfirmDialog open={del} onClose={() => setDel(false)} onConfirm={() => remove.mutate(id)} loading={remove.isPending} title="Delete this page?" message="It will disappear from the store immediately." />
    </div>
  );
}
