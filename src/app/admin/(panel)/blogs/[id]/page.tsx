'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Eye, Trash2 } from 'lucide-react';
import { useOne, useProductOptions, useRemove, useSave, type FieldError } from '@/lib/admin-client';
import { Field, Input, Select, Textarea } from '@/components/admin/ui/Form';
import { Button } from '@/components/admin/ui/Button';
import { Spinner } from '@/components/admin/ui/misc';
import { ConfirmDialog } from '@/components/admin/ui/ConfirmDialog';
import { Modal } from '@/components/admin/ui/Overlay';
import { ImagesField, type Img } from '@/components/admin/ImagesField';
import { SeoFields, type Seo } from '@/components/admin/SeoFields';
import { SaveBar, Section, fieldErr, toFieldErrors } from '@/components/admin/FormBits';

interface BlogForm { title: string; slug: string; excerpt: string; body: string; cover: Img | null; author: string; category: string; tags: string; relatedProducts: string[]; status: 'draft' | 'published'; publishedAt: string; seo: Seo }
const EMPTY: BlogForm = { title: '', slug: '', excerpt: '', body: '', cover: null, author: 'Huez Living Studio', category: '', tags: '', relatedProducts: [], status: 'draft', publishedAt: '', seo: {} };
const fromDoc = (d: any): BlogForm => ({ ...EMPTY, ...d, excerpt: d.excerpt ?? '', body: d.body ?? '', cover: d.cover ?? null, author: d.author ?? '', category: d.category ?? '', tags: (d.tags ?? []).join(', '), relatedProducts: (d.relatedProducts ?? []).map(String), publishedAt: d.publishedAt ? String(d.publishedAt).slice(0, 10) : '', seo: d.seo ?? {} });
const TOPICS = ['Styling guides', 'Plant care', 'Room makeovers', 'Gifting', 'Festive decor', 'Behind the craft'];

export default function BlogEditPage() {
  const params = useParams<{ id: string }>();
  const isNew = params.id === 'new';
  const router = useRouter();
  const { data: doc, isLoading } = useOne<BlogForm>('blogs', isNew ? null : params.id);
  const { data: products } = useProductOptions();
  const [form, setForm] = useState<BlogForm>(EMPTY);
  const [initial, setInitial] = useState(JSON.stringify(EMPTY));
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [preview, setPreview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  useEffect(() => { if (doc) { const f = fromDoc(doc); setForm(f); setInitial(JSON.stringify(f)); } }, [doc]);

  const save = useSave<{ _id: string }>('blogs', { onSaved: (d) => { setErrors([]); if (isNew) router.replace(`/admin/blogs/${d._id}`); else { const f = fromDoc(d); setForm(f); setInitial(JSON.stringify(f)); } } });
  const remove = useRemove('blogs', () => router.replace('/admin/blogs'));
  const dirty = useMemo(() => JSON.stringify(form) !== initial, [form, initial]);
  const set = <K extends keyof BlogForm>(k: K, v: BlogForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const err = (n: string) => fieldErr(errors, n);
  const words = useMemo(() => form.body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length, [form.body]);
  const hasH1 = /<h1[\s>]/i.test(form.body);

  const onSave = (status?: BlogForm['status']) =>
    save.mutate(
      { id: isNew ? undefined : params.id, data: { ...form, status: status ?? form.status, slug: form.slug || undefined, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean), publishedAt: form.publishedAt || null, cover: form.cover || null } },
      { onError: (e) => setErrors(toFieldErrors(e)) }
    );

  if (!isNew && isLoading) return <div className="flex justify-center py-24"><Spinner /></div>;

  return (
    <div className="pb-24">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/blogs" className="rounded-lg border border-border bg-white p-2 text-ink-soft hover:bg-muted" aria-label="Back"><ArrowLeft className="h-4 w-4" /></Link>
          <h1 className="text-xl font-semibold tracking-tight">{isNew ? 'New article' : 'Edit article'}</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" icon={<Eye className="h-4 w-4" />} onClick={() => setPreview(true)}>Preview</Button>
          {!isNew && <Button variant="outline" className="text-danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirmDelete(true)}>Delete</Button>}
          {form.status === 'draft' ? <Button onClick={() => onSave('published')} loading={save.isPending}>Publish</Button> : <Button variant="outline" onClick={() => onSave('draft')}>Unpublish</Button>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title="Article">
            <Field label="Title (the page H1)" required error={err('title')} counter={{ value: form.title.length, max: 140 }}>
              <Input value={form.title} onChange={(e) => set('title', e.target.value)} className="h-11 font-display text-xl" invalid={!!err('title')} placeholder="How to style hanging grasses in a small balcony" />
            </Field>
            <Field label="Summary" hint="2–3 sentences that directly answer the article's question — used in listings, meta and AI answers." counter={{ value: form.excerpt.length, max: 400 }}>
              <Textarea rows={3} value={form.excerpt} onChange={(e) => set('excerpt', e.target.value)} />
            </Field>
            <Field label="Body (HTML)" hint={`${words} words · ~${Math.max(1, Math.round(words / 220))} min read. Use <h2>/<h3> for sections — any <h1> is converted to <h2> on save.`} error={hasH1 ? 'The title is already the H1 — use <h2> for sections.' : err('body')}>
              <Textarea rows={22} className="font-mono text-xs leading-relaxed" value={form.body} onChange={(e) => set('body', e.target.value)} placeholder={'<p>Opening paragraph…</p>\n<h2>Choosing the right grass</h2>\n<p>…</p>'} />
            </Field>
          </Section>
          <Section title="Search & AI listing">
            <Field label="URL handle" hint="Auto-generated from the title when empty."><Input value={form.slug} onChange={(e) => set('slug', e.target.value.toLowerCase())} /></Field>
            <SeoFields value={form.seo} onChange={(v) => set('seo', v)} path={`/journal/${form.slug || 'handle'}`} fallbackTitle={form.title} />
          </Section>
        </div>
        <div className="space-y-6">
          <Section title="Publishing">
            <p className="text-sm">Status: <strong className={form.status === 'published' ? 'text-emerald-700' : 'text-ink-soft'}>{form.status === 'published' ? 'Published' : 'Draft'}</strong></p>
            <Field label="Publish date" hint="Set automatically when first published."><Input type="date" value={form.publishedAt} onChange={(e) => set('publishedAt', e.target.value)} /></Field>
            <Field label="Author" hint="A real person's name strengthens trust (E-E-A-T)."><Input value={form.author} onChange={(e) => set('author', e.target.value)} /></Field>
          </Section>
          <Section title="Cover image"><ImagesField value={form.cover ? [form.cover] : []} onChange={(v) => set('cover', v[0] ?? null)} max={1} folder="/huez/journal" defaultAlt={form.title} /></Section>
          <Section title="Organisation">
            <Field label="Topic"><Select value={form.category} onChange={(e) => set('category', e.target.value)}><option value="">None</option>{TOPICS.map((t) => <option key={t}>{t}</option>)}</Select></Field>
            <Field label="Tags" hint="Comma separated"><Input value={form.tags} onChange={(e) => set('tags', e.target.value)} /></Field>
            <Field label="Shop the story" hint="Products shown at the end of the article (max 12).">
              <select multiple value={form.relatedProducts} onChange={(e) => set('relatedProducts', Array.from(e.target.selectedOptions, (o) => o.value).slice(0, 12))} className="h-40 w-full rounded-lg border border-border bg-white p-2 text-sm">
                {products?.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
              </select>
            </Field>
          </Section>
        </div>
      </div>

      <SaveBar dirty={dirty || isNew} saving={save.isPending} onSave={() => onSave()} onDiscard={isNew ? undefined : () => setForm(JSON.parse(initial))} label={isNew ? 'Save draft' : 'Save'} />
      <Modal open={preview} onClose={() => setPreview(false)} title="Preview" size="lg">
        <article className="prose prose-stone max-w-none prose-headings:font-display prose-a:text-primary">
          <h1>{form.title || 'Untitled'}</h1>
          {form.excerpt && <p className="lead">{form.excerpt}</p>}
          {/* admin-only preview of the author's own HTML; the server sanitises on save */}
          <div dangerouslySetInnerHTML={{ __html: form.body }} />
        </article>
      </Modal>
      <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={() => remove.mutate(params.id)} loading={remove.isPending} title="Delete this article?" message="It will be removed from the journal. This can't be undone." />
    </div>
  );
}
