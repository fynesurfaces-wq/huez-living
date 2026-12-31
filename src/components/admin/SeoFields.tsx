'use client';

import { Field, Input, Textarea } from './ui/Form';

export interface Seo { title?: string; description?: string; keywords?: string[] }

/** Meta title/description with live counters and a Google-style preview. */
export function SeoFields({ value = {}, onChange, path, fallbackTitle }: { value?: Seo; onChange: (v: Seo) => void; path: string; fallbackTitle?: string }) {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://huezliving.com').replace(/\/$/, '');
  const title = value.title || fallbackTitle || 'Page title';
  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-paper p-4">
        <p className="truncate text-xs text-muted-foreground">{site}{path}</p>
        <p className="mt-1 truncate text-[17px] leading-snug text-[#1a0dab]">{title}{title.length < 50 ? ' | Huez Living' : ''}</p>
        <p className="mt-1 line-clamp-2 text-[13px] text-ink-soft">{value.description || 'Add a meta description so search and AI engines can summarise this page.'}</p>
      </div>
      <Field label="Meta title" counter={{ value: value.title?.length ?? 0, max: 70 }} hint="Leave empty to use the page name.">
        <Input value={value.title ?? ''} onChange={(e) => onChange({ ...value, title: e.target.value })} />
      </Field>
      <Field label="Meta description" counter={{ value: value.description?.length ?? 0, max: 170 }}>
        <Textarea rows={3} value={value.description ?? ''} onChange={(e) => onChange({ ...value, description: e.target.value })} />
      </Field>
    </div>
  );
}
