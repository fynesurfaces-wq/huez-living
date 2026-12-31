'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';
import { api, ClientError, useCategoryOptions, useList, useProductOptions } from '@/lib/admin-client';
import { PageHeader, Spinner } from '@/components/admin/ui/misc';
import { Button } from '@/components/admin/ui/Button';
import { Input, Select, Textarea } from '@/components/admin/ui/Form';
import { Section, SaveBar } from '@/components/admin/FormBits';
import { cn } from '@/lib/utils';

type Item = { q: string; a: string };
const STATIC_PAGES = [
  ['home', 'Home page'], ['collections', 'All collections'], ['blog', 'Journal index'], ['cities', 'Cities index'], ['search', 'Search page'], ['about', 'About us'], ['contact', 'Contact'],
  ['shipping-policy', 'Shipping policy'], ['returns-policy', 'Returns & refunds'], ['track-order', 'Track order'], ['privacy-policy', 'Privacy policy'], ['terms', 'Terms'],
] as const;

function Faqs() {
  const router = useRouter();
  const sp = useSearchParams();
  const qc = useQueryClient();
  const key = sp.get('key') || 'home';
  const { data: counts } = useQuery({ queryKey: ['faq', 'counts'], queryFn: () => api<{ data: { pageKey: string; count: number }[] }>('/faq').then((r) => Object.fromEntries(r.data.map((x) => [x.pageKey, x.count]))) });
  const { data: cats } = useCategoryOptions();
  const { data: products } = useProductOptions();
  const { data: cities } = useList<{ _id: string; name: string; slug: string }>('cities', { limit: 100, sort: 'name' });
  const { data: blogs } = useList<{ _id: string; title: string; slug: string }>('blogs', { limit: 100, sort: '-updatedAt' });
  const { data: pages } = useList<{ _id: string; title: string; slug: string }>('pages', { limit: 100, sort: 'title' });
  const STATIC_KEYS: string[] = STATIC_PAGES.map(([k]) => k);
  const { data, isLoading } = useQuery({ queryKey: ['faq', key], queryFn: () => api<{ data: { items: Item[] } }>(`/faq?key=${encodeURIComponent(key)}`).then((r) => r.data.items) });

  const [items, setItems] = useState<Item[]>([]);
  const [initial, setInitial] = useState('[]');
  const [problems, setProblems] = useState<string[]>([]);
  useEffect(() => { if (data) { setItems(data); setInitial(JSON.stringify(data)); setProblems([]); } }, [data]);
  const dirty = JSON.stringify(items) !== initial;

  const save = useMutation({
    mutationFn: () => api('/faq', { method: 'PUT', body: { pageKey: key, items: items.filter((i) => i.q.trim() || i.a.trim()) } }),
    onSuccess: () => { toast.success('FAQs saved'); setProblems([]); qc.invalidateQueries({ queryKey: ['faq'] }); },
    onError: (e) => {
      if (e instanceof ClientError && Array.isArray(e.details)) {
        setProblems((e.details as { field?: string; message?: string; question?: string; alsoOn?: string }[]).map((d) => (d.alsoOn ? `“${d.question}” is already used on ${d.alsoOn}` : `${d.field ? `${humanField(d.field)}: ` : ''}${d.message}`)));
      }
    },
  });

  const choose = (k: string) => {
    if (dirty && !confirm('Discard unsaved FAQ changes?')) return;
    router.replace(`/admin/faqs?key=${encodeURIComponent(k)}`);
  };
  const filled = items.filter((i) => i.q.trim() && i.a.trim()).length;
  const label = (k: string, name: string) => `${name}${counts?.[k] ? ` (${counts[k]})` : ''}`;
  const left = useMemo(() => items.slice(0, 6), [items]);
  const right = useMemo(() => items.slice(6, 12), [items]);

  return (
    <div className="pb-24">
      <PageHeader title="FAQs" description="Every page carries its own 12 questions — 6 in the left column, 6 in the right. Questions can't repeat across pages; each set must answer what people actually ask about that page." />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select value={key} onChange={(e) => choose(e.target.value)} containerClassName="sm:w-96" aria-label="Page">
          <optgroup label="Pages">{STATIC_PAGES.map(([k, n]) => <option key={k} value={k}>{label(k, n)}</option>)}</optgroup>
          {!!cats?.length && <optgroup label="Collections">{cats.map((c) => <option key={c._id} value={`category:${c.slug}`}>{label(`category:${c.slug}`, c.name)}</option>)}</optgroup>}
          {!!cities?.data.length && <optgroup label="City pages">{cities.data.map((c) => <option key={c._id} value={`city:${c.slug}`}>{label(`city:${c.slug}`, c.name)}</option>)}</optgroup>}
          {!!products?.length && <optgroup label="Products">{products.map((p) => <option key={p._id} value={`product:${p.slug}`}>{label(`product:${p.slug}`, p.name)}</option>)}</optgroup>}
          {!!pages?.data.filter((p) => !STATIC_KEYS.includes(p.slug)).length && <optgroup label="Other pages">{pages.data.filter((p) => !STATIC_KEYS.includes(p.slug)).map((p) => <option key={p._id} value={`page:${p.slug}`}>{label(`page:${p.slug}`, p.title)}</option>)}</optgroup>}
          {!!blogs?.data.length && <optgroup label="Journal">{blogs.data.map((b) => <option key={b._id} value={`blog:${b.slug}`}>{label(`blog:${b.slug}`, b.title)}</option>)}</optgroup>}
        </Select>
        <span className={cn('text-sm', filled === 12 ? 'text-sage-600' : 'text-muted-foreground')}>{filled} / 12 complete</span>
      </div>

      {problems.length > 0 && <ul role="alert" className="mb-6 space-y-1 rounded-xl border border-red-200 bg-danger-50 p-4 text-sm text-danger">{problems.map((p, i) => <li key={i}>{p}</li>)}</ul>}

      {isLoading ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
          <Section title="Questions" description="Answer first in one sentence, then add detail. 20–1500 characters." action={<Button size="sm" variant="outline" icon={<Plus className="h-3.5 w-3.5" />} disabled={items.length >= 12} onClick={() => setItems([...items, { q: '', a: '' }])}>Add ({items.length}/12)</Button>}>
            {items.length === 0 && <p className="text-sm text-muted-foreground">No FAQs for this page yet.</p>}
            <ol className="space-y-3">
              {items.map((it, i) => (
                <li key={i} className="rounded-xl border border-border p-3">
                  <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>#{i + 1} · {i < 6 ? 'Left column' : 'Right column'}</span>
                    <button type="button" aria-label="Remove question" className="rounded p-1 hover:bg-muted hover:text-danger" onClick={() => setItems(items.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                  <Input value={it.q} maxLength={250} placeholder="Question" className="font-medium" onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, q: e.target.value } : x)))} />
                  <Textarea rows={3} value={it.a} maxLength={1500} placeholder="Answer" className="mt-2" onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, a: e.target.value } : x)))} />
                </li>
              ))}
            </ol>
          </Section>

          <div className="xl:sticky xl:top-24 xl:self-start">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Storefront preview</p>
            <div className="rounded-2xl bg-ivory p-6">
              <p className="eyebrow text-center">Questions, answered</p>
              <p className="mt-2 text-center font-display text-3xl font-medium">Frequently asked</p>
              <div className="mt-6 grid gap-x-6 sm:grid-cols-2">
                {[left, right].map((col, c) => (
                  <div key={c} className="divide-y divide-sand">{col.map((it, i) => <PreviewItem key={i} item={it} />)}</div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      <SaveBar dirty={dirty} saving={save.isPending} onSave={() => save.mutate()} onDiscard={() => setItems(JSON.parse(initial))} label="Save FAQs" />
    </div>
  );
}

function PreviewItem({ item }: { item: Item }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="py-3">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-start justify-between gap-3 text-left text-sm font-medium text-ink">
        {item.q || <span className="text-muted-foreground">Question…</span>}
        <ChevronDown className={cn('mt-0.5 h-4 w-4 shrink-0 text-brass transition-transform', open && 'rotate-180')} />
      </button>
      {open && <p className="mt-2 text-sm leading-relaxed text-ink-soft">{item.a}</p>}
    </div>
  );
}

const humanField = (f: string) => f.replace(/^items\.(\d+)\.q$/, (_, n) => `Question ${+n + 1}`).replace(/^items\.(\d+)\.a$/, (_, n) => `Answer ${+n + 1}`);

export default function FaqsPage() {
  return <Suspense><Faqs /></Suspense>;
}
