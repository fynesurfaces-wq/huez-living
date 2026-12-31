'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Check, Circle, Plus, Trash2 } from 'lucide-react';
import { useCategoryOptions, useOne, useProductOptions, useSave, type FieldError } from '@/lib/admin-client';
import { cityReadiness } from '@/lib/city-readiness';
import { Field, Input, Switch, Textarea } from '@/components/admin/ui/Form';
import { Button } from '@/components/admin/ui/Button';
import { Spinner } from '@/components/admin/ui/misc';
import { SeoFields, type Seo } from '@/components/admin/SeoFields';
import { SaveBar, Section, fieldErr, toFieldErrors } from '@/components/admin/FormBits';
import { ImagesField, type Img } from '@/components/admin/ImagesField';

interface CityForm { name: string; state: string; slug: string; h1: string; intro: string; banner: Img | null; delivery: { minDays?: number | string; maxDays?: number | string; codAvailable?: boolean; samplePincode?: string }; sections: { heading: string; body: string }[]; featuredCategories: string[]; featuredProducts: string[]; isActive: boolean; seo: Seo }
const fromDoc = (d: any): CityForm => ({ name: d.name, state: d.state, slug: d.slug, h1: d.h1 ?? '', intro: d.intro ?? '', banner: d.banner ?? null, delivery: { codAvailable: true, ...(d.delivery ?? {}) }, sections: d.sections ?? [], featuredCategories: (d.featuredCategories ?? []).map(String), featuredProducts: (d.featuredProducts ?? []).map(String), isActive: !!d.isActive, seo: d.seo ?? {} });

const IDEAS = (c: string) => [
  `Decor trends we see in ${c} homes`,
  `Styling ${c} apartments: light, space and climate`,
  `Delivery & installation in ${c}`,
  `Caring for artificial plants in ${c}'s weather`,
  `Popular neighbourhoods we deliver to in ${c}`,
];

export default function CityEditPage() {
  const params = useParams<{ id: string }>();
  const { data: doc, isLoading } = useOne<CityForm>('cities', params.id);
  const { data: cats } = useCategoryOptions();
  const { data: products } = useProductOptions();
  const [form, setForm] = useState<CityForm | null>(null);
  const [initial, setInitial] = useState('');
  const [errors, setErrors] = useState<FieldError[]>([]);
  useEffect(() => { if (doc) { const f = fromDoc(doc); setForm(f); setInitial(JSON.stringify(f)); } }, [doc]);
  const save = useSave('cities', { onSaved: (d) => { setErrors([]); const f = fromDoc(d); setForm(f); setInitial(JSON.stringify(f)); } });
  const dirty = useMemo(() => !!form && JSON.stringify(form) !== initial, [form, initial]);
  const readiness = useMemo(() => (form ? cityReadiness({ ...form, delivery: { ...form.delivery, minDays: Number(form.delivery.minDays) || null, maxDays: Number(form.delivery.maxDays) || null } }) : null), [form]);

  if (isLoading || !form || !readiness) return <div className="flex justify-center py-24"><Spinner /></div>;
  const set = <K extends keyof CityForm>(k: K, v: CityForm[K]) => setForm((f) => f && { ...f, [k]: v });
  const setSection = (i: number, patch: Partial<CityForm['sections'][number]>) => set('sections', form.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const moveSection = (i: number, d: -1 | 1) => { const s = [...form.sections]; [s[i], s[i + d]] = [s[i + d], s[i]]; set('sections', s); };
  const onSave = () =>
    save.mutate(
      { id: params.id, data: { ...form, slug: form.slug || undefined, delivery: { ...form.delivery, minDays: form.delivery.minDays === '' ? undefined : Number(form.delivery.minDays), maxDays: form.delivery.maxDays === '' ? undefined : Number(form.delivery.maxDays), samplePincode: form.delivery.samplePincode || undefined } } },
      { onError: (e) => setErrors(toFieldErrors(e)) }
    );

  return (
    <div className="pb-24">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/admin/cities" className="rounded-lg border border-border bg-white p-2 text-ink-soft hover:bg-muted" aria-label="Back"><ArrowLeft className="h-4 w-4" /></Link>
        <div><h1 className="text-xl font-semibold tracking-tight">{form.name}</h1><p className="text-sm text-muted-foreground">{form.state} · /home-decor/{form.slug}</p></div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title="Page content" description="Write for people in this city — local homes, climate, neighbourhoods, delivery. Never copy another city's text.">
            <Field label="Page heading (H1)" counter={{ value: form.h1.length, max: 90 }} error={fieldErr(errors, 'h1')}><Input value={form.h1} onChange={(e) => set('h1', e.target.value)} placeholder={`Premium Home Decor & Artificial Plants in ${form.name}`} /></Field>
            <Field label="Intro" hint="Direct answer: what Huez Living offers here, delivery time, COD — in 2–3 sentences." counter={{ value: form.intro.length, max: 800 }}><Textarea rows={4} value={form.intro} onChange={(e) => set('intro', e.target.value)} /></Field>
            <Field label="Location banner" hint="Use a wide local image (around 1600 × 700) and descriptive alt text. A collection or product image appears if this is empty.">
              <ImagesField value={form.banner ? [form.banner] : []} max={1} folder="/huez/cities" defaultAlt={`${form.name} home decor and artificial plants`} onChange={(images) => set('banner', images[0] ?? null)} />
            </Field>
          </Section>

          <Section title="Local sections" description={`${readiness.sectionWords} words so far. Aim for 3–6 sections with real local detail.`} action={<Button size="sm" variant="outline" icon={<Plus className="h-3.5 w-3.5" />} disabled={form.sections.length >= 12} onClick={() => set('sections', [...form.sections, { heading: '', body: '' }])}>Add section</Button>}>
            {form.sections.length === 0 && (
              <div className="rounded-xl border border-dashed border-border bg-paper p-4 text-sm">
                <p className="font-medium">Section ideas for {form.name}</p>
                <ul className="mt-2 space-y-1">{IDEAS(form.name).map((h) => <li key={h}><button type="button" className="text-left text-primary hover:underline" onClick={() => set('sections', [...form.sections, { heading: h, body: '' }])}>+ {h}</button></li>)}</ul>
              </div>
            )}
            {form.sections.map((s, i) => (
              <div key={i} className="space-y-2 rounded-xl border border-border p-4">
                <div className="flex gap-2">
                  <div className="flex-1"><Input value={s.heading} onChange={(e) => setSection(i, { heading: e.target.value })} placeholder="Section heading (H2)" className="font-medium" /></div>
                  {i > 0 && <Button variant="ghost" size="icon" aria-label="Move up" onClick={() => moveSection(i, -1)}><ArrowUp className="h-4 w-4" /></Button>}
                  {i < form.sections.length - 1 && <Button variant="ghost" size="icon" aria-label="Move down" onClick={() => moveSection(i, 1)}><ArrowDown className="h-4 w-4" /></Button>}
                  <Button variant="ghost" size="icon" aria-label="Remove section" onClick={() => set('sections', form.sections.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                </div>
                <Textarea rows={5} value={s.body} onChange={(e) => setSection(i, { body: e.target.value })} placeholder="<p>…</p> — HTML allowed" className="font-mono text-xs" />
              </div>
            ))}
          </Section>

          <Section title="Featured on this page">
            <Field label="Collections">
              <select multiple value={form.featuredCategories} onChange={(e) => set('featuredCategories', Array.from(e.target.selectedOptions, (o) => o.value).slice(0, 12))} className="h-32 w-full rounded-lg border border-border bg-white p-2 text-sm">{cats?.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
            </Field>
            <Field label="Products" hint="Hold Ctrl / ⌘ to select several (max 12).">
              <select multiple value={form.featuredProducts} onChange={(e) => set('featuredProducts', Array.from(e.target.selectedOptions, (o) => o.value).slice(0, 12))} className="h-40 w-full rounded-lg border border-border bg-white p-2 text-sm">{products?.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}</select>
            </Field>
          </Section>

          <Section title="Search & AI listing">
            <SeoFields value={form.seo} onChange={(v) => set('seo', v)} path={`/home-decor/${form.slug}`} fallbackTitle={form.h1 || form.name} />
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Delivery in this city" description="Use real numbers from your courier (Shiprocket serviceability check).">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Min days"><Input type="number" min={0} max={30} value={form.delivery.minDays ?? ''} onChange={(e) => set('delivery', { ...form.delivery, minDays: e.target.value })} /></Field>
              <Field label="Max days"><Input type="number" min={0} max={30} value={form.delivery.maxDays ?? ''} onChange={(e) => set('delivery', { ...form.delivery, maxDays: e.target.value })} /></Field>
            </div>
            <Field label="Pincode checked" hint="A pincode you verified is serviceable."><Input inputMode="numeric" maxLength={6} value={form.delivery.samplePincode ?? ''} onChange={(e) => set('delivery', { ...form.delivery, samplePincode: e.target.value.replace(/\D/g, '') })} /></Field>
            <Switch checked={form.delivery.codAvailable ?? true} onChange={(v) => set('delivery', { ...form.delivery, codAvailable: v })} label="Cash on delivery available" />
          </Section>

          <Section title="Go-live checklist">
            <ul className="space-y-2 text-sm">
              {readiness.checks.map((c) => (
                <li key={c.label} className="flex items-center gap-2">
                  {c.ok ? <Check className="h-4 w-4 text-sage-600" /> : <Circle className="h-4 w-4 text-stone-300" />}
                  <span className={c.ok ? 'text-ink' : 'text-muted-foreground'}>{c.label}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-border pt-4">
              <Switch checked={form.isActive} disabled={!readiness.ready && !form.isActive} onChange={(v) => set('isActive', v)} label="Page is live" description={readiness.ready ? 'Visible on the store and in the sitemap' : 'Complete the checklist to publish'} />
            </div>
          </Section>
          <p className="px-1 text-xs text-muted-foreground">This page&apos;s 12 FAQs are edited under <Link href={`/admin/faqs?key=city:${form.slug}`} className="text-primary hover:underline">FAQs → city:{form.slug}</Link>.</p>
        </div>
      </div>
      <SaveBar dirty={dirty} saving={save.isPending} onSave={onSave} onDiscard={() => setForm(JSON.parse(initial))} />
    </div>
  );
}
