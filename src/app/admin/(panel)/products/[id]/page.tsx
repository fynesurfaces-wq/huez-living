'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { useCategoryOptions, useOne, useRemove, useSave, type FieldError } from '@/lib/admin-client';
import { formatINR } from '@/lib/utils';
import { Field, Input, Select, Switch, Textarea } from '@/components/admin/ui/Form';
import { Button } from '@/components/admin/ui/Button';
import { Spinner } from '@/components/admin/ui/misc';
import { ConfirmDialog } from '@/components/admin/ui/ConfirmDialog';
import { ImagesField, type Img } from '@/components/admin/ImagesField';
import { SeoFields, type Seo } from '@/components/admin/SeoFields';
import { ListInput, SaveBar, Section, fieldErr, toFieldErrors } from '@/components/admin/FormBits';

interface Variant { _id?: string; name: string; sku: string; price: number | string; compareAtPrice?: number | string | null; stock: number | string }
interface ProductForm {
  name: string; slug: string; sku: string; category: string; tags: string; shortDescription: string; description: string;
  highlights: string[]; attributes: { name: string; value: string }[]; price: number | string; compareAtPrice: number | string | null;
  stock: number | string; lowStockThreshold: number | string; variants: Variant[]; images: Img[]; weightGrams?: number | string;
  dimensionsCm: { l?: number | string; w?: number | string; h?: number | string }; hsn: string; gstRate: number | string;
  isActive: boolean; isFeatured: boolean; isNewArrival: boolean; isBestSeller: boolean; isMostSold: boolean; seo: Seo;
}

const EMPTY: ProductForm = {
  name: '', slug: '', sku: '', category: '', tags: '', shortDescription: '', description: '', highlights: [], attributes: [],
  price: '', compareAtPrice: '', stock: 0, lowStockThreshold: 5, variants: [], images: [], weightGrams: '', dimensionsCm: {},
  hsn: '', gstRate: 18, isActive: true, isFeatured: false, isNewArrival: false, isBestSeller: false, isMostSold: false, seo: {},
};

const fromDoc = (d: any): ProductForm => ({
  ...EMPTY, ...d,
  category: d.category?._id ?? d.category ?? '',
  tags: (d.tags ?? []).join(', '),
  compareAtPrice: d.compareAtPrice ?? '',
  weightGrams: d.weightGrams ?? '',
  dimensionsCm: d.dimensionsCm ?? {},
  hsn: d.hsn ?? '',
  shortDescription: d.shortDescription ?? '',
  description: d.description ?? '',
  seo: d.seo ?? {},
});

const num = (v: unknown) => (v === '' || v === null || v === undefined ? undefined : Number(v));

function toPayload(f: ProductForm) {
  return {
    ...f,
    slug: f.slug || undefined,
    tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean),
    highlights: f.highlights.map((h) => h.trim()).filter(Boolean),
    attributes: f.attributes.filter((a) => a.name.trim() && a.value.trim()),
    price: num(f.price),
    compareAtPrice: num(f.compareAtPrice) ?? null,
    stock: num(f.stock) ?? 0,
    lowStockThreshold: num(f.lowStockThreshold) ?? 5,
    weightGrams: num(f.weightGrams),
    dimensionsCm: Object.fromEntries(Object.entries(f.dimensionsCm).filter(([, v]) => v !== '' && v !== undefined).map(([k, v]) => [k, Number(v)])),
    gstRate: num(f.gstRate) ?? 18,
    hsn: f.hsn || undefined,
    variants: f.variants.map((v) => ({ ...v, price: num(v.price), compareAtPrice: num(v.compareAtPrice) ?? null, stock: num(v.stock) ?? 0 })),
  };
}

export default function ProductEditPage() {
  const params = useParams<{ id: string }>();
  const isNew = params.id === 'new';
  const router = useRouter();
  const { data: doc, isLoading } = useOne<ProductForm>('products', isNew ? null : params.id);
  const { data: cats } = useCategoryOptions();
  const [form, setForm] = useState<ProductForm>(EMPTY);
  const [initial, setInitial] = useState(JSON.stringify(EMPTY));
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (doc) {
      const f = fromDoc(doc);
      setForm(f);
      setInitial(JSON.stringify(f));
    }
  }, [doc]);

  const save = useSave<{ _id: string }>('products', {
    success: isNew ? 'Product created' : 'Product saved',
    onSaved: (d) => {
      setErrors([]);
      if (isNew) router.replace(`/admin/products/${d._id}`);
      else { const f = fromDoc(d); setForm(f); setInitial(JSON.stringify(f)); }
    },
  });
  const remove = useRemove('products', () => router.replace('/admin/products'));
  const dirty = useMemo(() => JSON.stringify(form) !== initial, [form, initial]);
  const set = <K extends keyof ProductForm>(k: K, v: ProductForm[K]) => setForm((f) => ({ ...f, [k]: v }));
  const err = (n: string) => fieldErr(errors, n);

  const onSave = () => save.mutate({ id: isNew ? undefined : params.id, data: toPayload(form) }, { onError: (e) => setErrors(toFieldErrors(e)) });
  const discount = Number(form.compareAtPrice) > Number(form.price) && Number(form.price) > 0 ? Math.round((1 - Number(form.price) / Number(form.compareAtPrice)) * 100) : 0;

  if (!isNew && isLoading) return <div className="flex justify-center py-24"><Spinner /></div>;

  return (
    <div className="pb-24">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/products" className="rounded-lg border border-border bg-white p-2 text-ink-soft hover:bg-muted" aria-label="Back to products"><ArrowLeft className="h-4 w-4" /></Link>
          <h1 className="text-xl font-semibold tracking-tight">{isNew ? 'Add product' : form.name || 'Product'}</h1>
        </div>
        {!isNew && <Button variant="outline" className="text-danger" icon={<Trash2 className="h-4 w-4" />} onClick={() => setConfirmDelete(true)}>Delete</Button>}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section title="Details">
            <Field label="Product name" required error={err('name')}>
              <Input value={form.name} onChange={(e) => set('name', e.target.value)} invalid={!!err('name')} placeholder="e.g. Terracotta Ribbed Vase — Large" />
            </Field>
            <Field label="Short description" counter={{ value: form.shortDescription.length, max: 400 }} hint="Shown near the price; also used as the AI-friendly product summary.">
              <Textarea rows={3} value={form.shortDescription} onChange={(e) => set('shortDescription', e.target.value)} />
            </Field>
            <Field label="Full description" hint="HTML allowed (p, h2–h4, ul/ol, strong, em, a). Headings below H1 only — the page title is the H1." error={err('description')}>
              <Textarea rows={10} className="font-mono text-xs" value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Field>
            <Field label="Highlights" hint="Short bullet points (max 10).">
              <ListInput value={form.highlights} onChange={(v) => set('highlights', v)} placeholder="e.g. Hand-finished ceramic" />
            </Field>
          </Section>

          <Section title="Media" description="First image is the cover. Add alt text to every image.">
            <ImagesField value={form.images} onChange={(v) => set('images', v)} defaultAlt={form.name} />
          </Section>

          <Section title="Pricing" description="Prices in ₹, inclusive of GST.">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Price" required error={err('price')}><Input type="number" min={0} value={form.price} onChange={(e) => set('price', e.target.value)} rightAddon="₹" invalid={!!err('price')} /></Field>
              <Field label="Compare-at price" hint={discount ? `${discount}% off shown` : 'Original price (optional)'}><Input type="number" min={0} value={form.compareAtPrice ?? ''} onChange={(e) => set('compareAtPrice', e.target.value)} rightAddon="₹" /></Field>
              <Field label="GST rate"><Select value={form.gstRate} onChange={(e) => set('gstRate', e.target.value)}>{[0, 5, 12, 18, 28].map((r) => <option key={r} value={r}>{r}%</option>)}</Select></Field>
            </div>
            <Field label="HSN code"><Input value={form.hsn} onChange={(e) => set('hsn', e.target.value)} className="sm:w-48" /></Field>
          </Section>

          <Section title="Inventory">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="SKU" required error={err('sku')}><Input value={form.sku} onChange={(e) => set('sku', e.target.value.toUpperCase())} invalid={!!err('sku')} placeholder="HZ-VAS-001" /></Field>
              <Field label="Stock" hint={form.variants.length ? 'Variants track their own stock' : undefined}><Input type="number" min={0} value={form.stock} disabled={form.variants.length > 0} onChange={(e) => set('stock', e.target.value)} /></Field>
              <Field label="Low-stock alert at"><Input type="number" min={0} value={form.lowStockThreshold} onChange={(e) => set('lowStockThreshold', e.target.value)} /></Field>
            </div>
          </Section>

          <Section title="Variants" description="Sizes, colours or finishes — each with its own SKU, price and stock." action={<Button size="sm" variant="outline" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => set('variants', [...form.variants, { name: '', sku: '', price: form.price, compareAtPrice: '', stock: 0 }])}>Add variant</Button>}>
            {form.variants.length === 0 ? (
              <p className="text-sm text-muted-foreground">No variants — this product is sold as a single item.</p>
            ) : (
              <div className="space-y-2">
                <div className="hidden grid-cols-[2fr_1.3fr_1fr_1fr_0.8fr_auto] gap-2 px-1 text-xs font-medium text-muted-foreground sm:grid"><span>Name</span><span>SKU</span><span>Price</span><span>Compare-at</span><span>Stock</span><span /></div>
                {form.variants.map((v, i) => {
                  const up = (patch: Partial<Variant>) => set('variants', form.variants.map((x, j) => (j === i ? { ...x, ...patch } : x)));
                  return (
                    <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_1.3fr_1fr_1fr_0.8fr_auto]">
                      <Input aria-label="Variant name" value={v.name} placeholder="Large / Ivory" onChange={(e) => up({ name: e.target.value })} invalid={!!err(`variants.${i}.name`)} />
                      <Input aria-label="Variant SKU" value={v.sku} onChange={(e) => up({ sku: e.target.value.toUpperCase() })} invalid={!!err(`variants.${i}.sku`)} />
                      <Input aria-label="Variant price" type="number" value={v.price} onChange={(e) => up({ price: e.target.value })} />
                      <Input aria-label="Variant compare-at" type="number" value={v.compareAtPrice ?? ''} onChange={(e) => up({ compareAtPrice: e.target.value })} />
                      <Input aria-label="Variant stock" type="number" value={v.stock} onChange={(e) => up({ stock: e.target.value })} />
                      <Button variant="ghost" size="icon" aria-label="Remove variant" onClick={() => set('variants', form.variants.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>

          <Section title="Specifications" description="Material, size, care — shown as a spec table and in Product schema." action={<Button size="sm" variant="outline" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => set('attributes', [...form.attributes, { name: '', value: '' }])}>Add row</Button>}>
            {form.attributes.length === 0 && <p className="text-sm text-muted-foreground">e.g. Material → Ceramic, Height → 32 cm, Care → Wipe with a dry cloth.</p>}
            {form.attributes.map((a, i) => (
              <div key={i} className="grid grid-cols-[1fr_2fr_auto] gap-2">
                <Input aria-label="Spec name" value={a.name} placeholder="Material" onChange={(e) => set('attributes', form.attributes.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                <Input aria-label="Spec value" value={a.value} placeholder="Ceramic" onChange={(e) => set('attributes', form.attributes.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                <Button variant="ghost" size="icon" aria-label="Remove row" onClick={() => set('attributes', form.attributes.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
          </Section>

          <Section title="Shipping" description="Used for courier rates (Shiprocket).">
            <div className="grid gap-4 sm:grid-cols-4">
              <Field label="Weight"><Input type="number" min={0} value={form.weightGrams ?? ''} onChange={(e) => set('weightGrams', e.target.value)} rightAddon="g" /></Field>
              {(['l', 'w', 'h'] as const).map((k) => (
                <Field key={k} label={{ l: 'Length', w: 'Width', h: 'Height' }[k]}><Input type="number" min={0} value={form.dimensionsCm[k] ?? ''} onChange={(e) => set('dimensionsCm', { ...form.dimensionsCm, [k]: e.target.value })} rightAddon="cm" /></Field>
              ))}
            </div>
          </Section>

          <Section title="Search & AI listing">
            <Field label="URL handle" hint="Leave empty to generate from the name. Changing it later breaks old links." error={err('slug')}>
              <Input value={form.slug} onChange={(e) => set('slug', e.target.value.toLowerCase())} placeholder="terracotta-ribbed-vase-large" />
            </Field>
            <SeoFields value={form.seo} onChange={(v) => set('seo', v)} path={`/products/${form.slug || 'handle'}`} fallbackTitle={form.name} />
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Status" description="Enable any number of homepage sections for this product, then save.">
            <Switch checked={form.isActive} onChange={(v) => set('isActive', v)} label="Active" description="Visible on the store" />
            <Switch checked={form.isFeatured} onChange={(v) => set('isFeatured', v)} label="Featured" description="Show in The Huez Edit" />
            <Switch checked={form.isNewArrival} onChange={(v) => set('isNewArrival', v)} label="New arrival" />
            <Switch checked={form.isBestSeller} onChange={(v) => set('isBestSeller', v)} label="Best selling" description="Show in the Best Selling homepage section" />
            <Switch checked={form.isMostSold} onChange={(v) => set('isMostSold', v)} label="Most sold" description="Show in the Most Sold homepage section" />
          </Section>
          <Section title="Organisation">
            <Field label="Collection" required error={err('category')}>
              <Select value={form.category} onChange={(e) => set('category', e.target.value)} invalid={!!err('category')}>
                <option value="">Select…</option>
                {cats?.map((c) => <option key={c._id} value={c._id}>{c.parent ? '— ' : ''}{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Tags" hint="Comma separated — used for search and filters.">
              <Input value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="vase, ceramic, living room" />
            </Field>
          </Section>
          {Number(form.price) > 0 && (
            <div className="rounded-xl border border-border bg-paper p-5 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Customer sees</p>
              <p className="mt-2 font-display text-2xl font-semibold">{formatINR(Number(form.price))}{discount > 0 && <s className="ml-2 font-sans text-sm font-normal text-muted-foreground">{formatINR(Number(form.compareAtPrice))}</s>}</p>
              {discount > 0 && <p className="mt-1 font-medium text-secondary">Save {discount}%</p>}
            </div>
          )}
        </div>
      </div>

      <SaveBar dirty={dirty || isNew} saving={save.isPending} onSave={onSave} onDiscard={isNew ? undefined : () => setForm(JSON.parse(initial))} label={isNew ? 'Create product' : 'Save'} />
      <ConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} onConfirm={() => remove.mutate(params.id)} loading={remove.isPending} title="Delete this product?" message="It will be removed from the store. Past orders keep their own copy of the details." confirmLabel="Delete product" />
    </div>
  );
}
