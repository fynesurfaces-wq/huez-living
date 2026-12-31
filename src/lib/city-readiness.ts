/* Shared by the API (enforced) and the admin editor (checklist). */
/**
 * A city page may go live only once it has genuinely local content — otherwise
 * 50 near-identical pages are a doorway / scaled-content risk.
 * Delivery days are optional: when set they are shown on the page; otherwise the
 * page tells shoppers to check their pincode (live Shiprocket estimate).
 */
export function cityReadiness(c: { intro?: string | null; h1?: string | null; sections?: { heading?: string | null; body?: string | null }[]; delivery?: { minDays?: number | null; maxDays?: number | null; samplePincode?: string | null } | null; seo?: { description?: string | null } | null }) {
  const sectionWords = (c.sections ?? []).reduce((n, s) => n + (s.body ?? '').replace(/<[^>]*>/g, ' ').split(' ').filter(Boolean).length, 0);
  const checks = [
    { ok: !!c.h1?.trim(), label: 'Custom H1' },
    { ok: (c.intro?.trim().length ?? 0) >= 120, label: 'Intro of at least 120 characters' },
    { ok: (c.sections?.length ?? 0) >= 3, label: 'At least 3 local sections' },
    { ok: sectionWords >= 300, label: 'At least 300 words of local content' },
    { ok: !!c.seo?.description?.trim(), label: 'Meta description' },
  ];
  return { ready: checks.every((x) => x.ok), checks, sectionWords };
}
