'use client';

import { Plus, Trash2 } from 'lucide-react';
import { ClientError, type FieldError } from '@/lib/admin-client';
import { Button } from './ui/Button';
import { Input } from './ui/Form';
import { Card, CardHeader } from './ui/misc';

export const fieldErr = (errors: FieldError[], name: string) => errors.find((e) => e.field === name || e.field.startsWith(`${name}.`))?.message;
export const toFieldErrors = (e: unknown) => (e instanceof ClientError ? e.fieldErrors : []);

export function Section({ title, description, children, action }: { title: string; description?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} description={description} action={action} />
      <div className="space-y-4 p-5">{children}</div>
    </Card>
  );
}

/** Editable list of strings (one input per row). */
export function ListInput({ value, onChange, placeholder, max = 10 }: { value: string[]; onChange: (v: string[]) => void; placeholder?: string; max?: number }) {
  return (
    <div className="space-y-2">
      {value.map((v, i) => (
        <div key={i} className="flex gap-2">
          <div className="flex-1"><Input value={v} placeholder={placeholder} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} /></div>
          <Button variant="ghost" size="icon" aria-label="Remove" onClick={() => onChange(value.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
        </div>
      ))}
      {value.length < max && <Button variant="outline" size="sm" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => onChange([...value, ''])}>Add</Button>}
    </div>
  );
}

/** Sticky save bar used on every edit page. */
export function SaveBar({ dirty, saving, onSave, onDiscard, label = 'Save' }: { dirty: boolean; saving: boolean; onSave: () => void; onDiscard?: () => void; label?: string }) {
  if (!dirty) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 animate-fade-in border-t border-border bg-ink/95 backdrop-blur lg:left-64">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <p className="text-sm text-ivory">Unsaved changes</p>
        <div className="flex gap-2">
          {onDiscard && <Button variant="ghost" className="text-ivory hover:bg-white/10 hover:text-white" onClick={onDiscard}>Discard</Button>}
          <Button onClick={onSave} loading={saving}>{label}</Button>
        </div>
      </div>
    </div>
  );
}
