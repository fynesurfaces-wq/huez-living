'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, useMe, type FieldError } from '@/lib/admin-client';
import { can, P } from '@/lib/permissions';
import { formatINR } from '@/lib/utils';
import { PageHeader, Spinner } from '@/components/admin/ui/misc';
import { Field, Input, Switch, Textarea } from '@/components/admin/ui/Form';
import { ImagesField, type Img } from '@/components/admin/ImagesField';
import { SaveBar, Section, fieldErr, toFieldErrors } from '@/components/admin/FormBits';
import { LogoSlot } from '@/components/admin/layout/LogoSlot';

interface S {
  storeName: string; tagline: string; logo: Img | null; announcement: string;
  contact: { email?: string; phone?: string; whatsapp?: string; address?: string };
  legalName: string; gstin: string; social: { instagram?: string; facebook?: string; pinterest?: string; youtube?: string };
  shipping: { flatRate: number; freeAbove: number }; cod: { enabled: boolean; fee: number; maxOrder: number };
  tax: { pricesIncludeTax: boolean; defaultRate: number }; returns: { windowDays: number }; seo: { title?: string; description?: string };
}
const pick = (d: any): S => ({
  storeName: d.storeName ?? '', tagline: d.tagline ?? '', logo: d.logo?.url ? d.logo : null, announcement: d.announcement ?? '',
  contact: { email: '', phone: '', whatsapp: '', address: '', ...d.contact }, legalName: d.legalName ?? '', gstin: d.gstin ?? '',
  social: { instagram: '', facebook: '', pinterest: '', youtube: '', ...d.social },
  shipping: { flatRate: 0, freeAbove: 0, ...d.shipping }, cod: { enabled: true, fee: 0, maxOrder: 0, ...d.cod },
  tax: { pricesIncludeTax: true, defaultRate: 18, ...d.tax }, returns: { windowDays: 0, ...d.returns }, seo: { title: '', description: '', ...d.seo },
});

export default function SettingsPage() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const canEdit = can(me?.user.role, P.SETTINGS_WRITE);
  const { data, isLoading } = useQuery({ queryKey: ['settings'], queryFn: () => api<{ data: unknown }>('/settings').then((r) => pick(r.data)) });
  const [s, setS] = useState<S | null>(null);
  const [initial, setInitial] = useState('');
  const [errors, setErrors] = useState<FieldError[]>([]);
  useEffect(() => { if (data) { setS(data); setInitial(JSON.stringify(data)); } }, [data]);
  const dirty = useMemo(() => !!s && JSON.stringify(s) !== initial, [s, initial]);
  const save = useMutation({
    mutationFn: () => api('/settings', { method: 'PATCH', body: s }),
    onSuccess: () => { toast.success('Settings saved'); setErrors([]); qc.invalidateQueries({ queryKey: ['settings'] }); },
    onError: (e) => setErrors(toFieldErrors(e)),
  });

  if (isLoading || !s) return <div className="flex justify-center py-24"><Spinner /></div>;
  const up = <K extends keyof S>(k: K, v: any) => setS((x) => x && { ...x, [k]: typeof x[k] === 'object' && x[k] !== null && !Array.isArray(x[k]) && k !== 'logo' ? { ...(x[k] as object), ...v } : v });
  const err = (n: string) => fieldErr(errors, n);
  const num = (v: string) => (v === '' ? 0 : Number(v));

  return (
    <div className="pb-24">
      <PageHeader title="Settings" description={canEdit ? 'Store details, shipping, COD, tax and returns.' : 'View only — ask a Super Admin to change settings.'} />
      <fieldset disabled={!canEdit} className="grid gap-6 lg:grid-cols-2">
        <Section title="Brand">
          <Field label="Logo" hint="Not chosen yet — the typographic placeholder is used until you upload one.">
            <div className="mb-3 flex h-20 items-center justify-center rounded-xl border border-dashed border-border bg-paper"><LogoSlot src={s.logo?.url} compact /></div>
            <ImagesField value={s.logo ? [s.logo] : []} onChange={(v) => up('logo', v[0] ?? null)} max={1} folder="/huez/brand" defaultAlt="Huez Living logo" />
          </Field>
          <Field label="Store name"><Input value={s.storeName} onChange={(e) => up('storeName', e.target.value)} /></Field>
          <Field label="Tagline"><Input value={s.tagline} onChange={(e) => up('tagline', e.target.value)} placeholder="Curated home decor" /></Field>
          <Field label="Announcement bar" hint="Short line shown at the top of every page." counter={{ value: s.announcement.length, max: 160 }}><Input value={s.announcement} onChange={(e) => up('announcement', e.target.value)} placeholder="Free shipping on orders above ₹1,999" /></Field>
        </Section>

        <Section title="Contact & business">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Support email" error={err('contact.email')}><Input type="email" value={s.contact.email} onChange={(e) => up('contact', { email: e.target.value })} /></Field>
            <Field label="Phone"><Input value={s.contact.phone} onChange={(e) => up('contact', { phone: e.target.value })} /></Field>
            <Field label="WhatsApp"><Input value={s.contact.whatsapp} onChange={(e) => up('contact', { whatsapp: e.target.value })} /></Field>
            <Field label="GSTIN" error={err('gstin')}><Input value={s.gstin} onChange={(e) => up('gstin', e.target.value.toUpperCase())} maxLength={15} /></Field>
          </div>
          <Field label="Registered business name"><Input value={s.legalName} onChange={(e) => up('legalName', e.target.value)} /></Field>
          <Field label="Address" hint="Shown in the footer, invoices and Organization schema."><Textarea rows={3} value={s.contact.address} onChange={(e) => up('contact', { address: e.target.value })} /></Field>
        </Section>

        <Section title="Shipping" description="Flat rate per order; free above a threshold.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Flat shipping fee"><Input type="number" min={0} value={s.shipping.flatRate} onChange={(e) => up('shipping', { flatRate: num(e.target.value) })} rightAddon="₹" /></Field>
            <Field label="Free shipping above" hint="0 = always charge"><Input type="number" min={0} value={s.shipping.freeAbove} onChange={(e) => up('shipping', { freeAbove: num(e.target.value) })} rightAddon="₹" /></Field>
          </div>
          <p className="text-xs text-muted-foreground">{s.shipping.freeAbove ? `Orders from ${formatINR(s.shipping.freeAbove)} ship free; below that ${formatINR(s.shipping.flatRate)}.` : s.shipping.flatRate ? `Every order pays ${formatINR(s.shipping.flatRate)}.` : 'All orders ship free.'}</p>
        </Section>

        <Section title="Cash on delivery">
          <Switch checked={s.cod.enabled} onChange={(v) => up('cod', { enabled: v })} label="Offer COD" description="Courier collects cash; order marked paid on delivery." />
          {s.cod.enabled && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="COD fee"><Input type="number" min={0} value={s.cod.fee} onChange={(e) => up('cod', { fee: num(e.target.value) })} rightAddon="₹" /></Field>
              <Field label="Max COD order" hint="0 = no limit"><Input type="number" min={0} value={s.cod.maxOrder} onChange={(e) => up('cod', { maxOrder: num(e.target.value) })} rightAddon="₹" /></Field>
            </div>
          )}
        </Section>

        <Section title="Tax & returns">
          <Switch checked={s.tax.pricesIncludeTax} onChange={(v) => up('tax', { pricesIncludeTax: v })} label="Prices include GST" description="Recommended for Indian B2C stores." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Default GST rate"><Input type="number" min={0} max={28} value={s.tax.defaultRate} onChange={(e) => up('tax', { defaultRate: num(e.target.value) })} rightAddon="%" /></Field>
            <Field label="Return window" hint="0 = no returns"><Input type="number" min={0} max={60} value={s.returns.windowDays} onChange={(e) => up('returns', { windowDays: num(e.target.value) })} rightAddon="days" /></Field>
          </div>
        </Section>

        <Section title="Social profiles" description="Used in the footer and Organization sameAs schema.">
          {(['instagram', 'facebook', 'pinterest', 'youtube'] as const).map((k) => (
            <Field key={k} label={k[0].toUpperCase() + k.slice(1)} error={err(`social.${k}`)}><Input value={s.social[k]} onChange={(e) => up('social', { [k]: e.target.value })} placeholder="https://" /></Field>
          ))}
        </Section>

        <Section title="Home page SEO">
          <Field label="Meta title" counter={{ value: s.seo.title?.length ?? 0, max: 70 }}><Input value={s.seo.title} onChange={(e) => up('seo', { title: e.target.value })} /></Field>
          <Field label="Meta description" counter={{ value: s.seo.description?.length ?? 0, max: 170 }}><Textarea rows={3} value={s.seo.description} onChange={(e) => up('seo', { description: e.target.value })} /></Field>
        </Section>
      </fieldset>
      {canEdit && <SaveBar dirty={dirty} saving={save.isPending} onSave={() => save.mutate()} onDiscard={() => setS(JSON.parse(initial))} />}
    </div>
  );
}
