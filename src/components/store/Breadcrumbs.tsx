import { abs } from '@/lib/store/seo';
import { JsonLd } from './JsonLd';

export function Breadcrumbs({ items }: { items: { name: string; href?: string }[]; className?: string }) {
  const all = [{ name: 'Home', href: '/' }, ...items];
  return (
    <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: all.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, ...(c.href && { item: abs(c.href) }) })) }} />
  );
}
