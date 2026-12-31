'use client';

import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Link2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { errorMessage, uploadToImageKit } from '@/lib/admin-client';
import { Button } from './ui/Button';
import { Input } from './ui/Form';

export interface Img { url: string; fileId?: string; alt?: string }

/**
 * Image list editor: upload to ImageKit (direct from browser) or paste an https URL.
 * Every image needs alt text (accessibility + image SEO); first image is the cover.
 */
export function ImagesField({ value, onChange, max = 15, folder = '/huez/products', defaultAlt = '' }: { value: Img[]; onChange: (v: Img[]) => void; max?: number; folder?: string; defaultAlt?: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [url, setUrl] = useState('');

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    const added: Img[] = [];
    for (const f of Array.from(files).slice(0, max - value.length)) {
      try {
        const r = await uploadToImageKit(f, folder);
        added.push({ ...r, alt: defaultAlt });
      } catch (e) {
        toast.error(`${f.name}: ${errorMessage(e)}`);
      }
    }
    onChange([...value, ...added]);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  }

  function addUrl() {
    try {
      const u = new URL(url.trim());
      if (u.protocol !== 'https:') throw new Error();
      onChange([...value, { url: u.toString(), alt: defaultAlt }]);
      setUrl('');
    } catch {
      toast.error('Enter a valid https image URL');
    }
  }

  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {value.map((img, i) => (
            <li key={img.url + i} className="overflow-hidden rounded-xl border border-border bg-white">
              <div className="relative aspect-square bg-muted">
                <img src={img.url} alt={img.alt || ''} className="h-full w-full object-cover" />
                {i === 0 && max > 1 && <span className="absolute left-2 top-2 rounded-full bg-ink/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">Cover</span>}
                <div className="absolute right-1.5 top-1.5 flex gap-1">
                  {i > 0 && <IconBtn label="Move left" onClick={() => move(i, -1)}><ArrowLeft className="h-3.5 w-3.5" /></IconBtn>}
                  {i < value.length - 1 && <IconBtn label="Move right" onClick={() => move(i, 1)}><ArrowRight className="h-3.5 w-3.5" /></IconBtn>}
                  <IconBtn label="Remove" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></IconBtn>
                </div>
              </div>
              <input
                value={img.alt ?? ''}
                maxLength={160}
                onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))}
                placeholder="Alt text (describe the image)"
                className={`w-full border-t border-border px-2.5 py-2 text-xs focus:outline-none ${!img.alt ? 'bg-secondary-50 placeholder:text-secondary-700' : ''}`}
              />
            </li>
          ))}
        </ul>
      )}
      {value.length < max && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input ref={fileRef} type="file" accept="image/*" multiple={max > 1} hidden onChange={(e) => onFiles(e.target.files)} />
          <Button variant="outline" icon={<ImagePlus className="h-4 w-4" />} loading={uploading} onClick={() => fileRef.current?.click()}>Upload</Button>
          <div className="flex flex-1 gap-2">
            <div className="flex-1"><Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="…or paste https:// image URL" leftIcon={<Link2 className="h-4 w-4" />} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addUrl())} /></div>
            <Button variant="secondary" onClick={addUrl} disabled={!url}>Add</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="rounded-md bg-white/90 p-1 text-ink-soft shadow-sm hover:bg-white hover:text-ink">
      {children}
    </button>
  );
}
