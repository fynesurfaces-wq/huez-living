/**
 * Writes the store's starter content. Safe to re-run: it NEVER overwrites
 * anything you have edited (FAQs, pages and articles are only created if
 * missing; city content only fills cities whose intro is still empty).
 *
 *   npm run seed:content            → write to the database
 *   npm run seed:content -- --check → validate only, no database needed
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import { CATEGORIES, CITIES } from './content/base';
import { staticFaqs, type Ctx } from './content/static-faqs';
import { categoryFaqs } from './content/category-faqs';
import { cityContent } from './content/cities';
import { ARTICLES } from './content/journal';
import { seedPages } from './content/pages';

const slugify = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
const words = (html: string) => html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
type Q = [string, string];

function buildAll(ctx: Ctx, categories: { name: string; slug: string }[], cities: { name: string; state: string; slug: string }[]) {
  const faqs = new Map<string, Q[]>();
  Object.entries(staticFaqs(ctx)).forEach(([k, v]) => faqs.set(k, v));
  categories.forEach((c) => faqs.set(`category:${c.slug}`, categoryFaqs(c.slug, c.name, ctx)));
  const cityDocs = cities.map((c) => ({ ...c, content: cityContent(c.name, c.state, ctx) }));
  cityDocs.forEach((c) => faqs.set(`city:${c.slug}`, c.content.faqs));
  ARTICLES.forEach((a) => faqs.set(`blog:${a.slug}`, a.faqs));
  return { faqs, cityDocs };
}

function validate(faqs: Map<string, Q[]>, cityDocs: ReturnType<typeof buildAll>['cityDocs']) {
  const problems: string[] = [];
  const seen = new Map<string, string>();
  for (const [key, list] of faqs) {
    if (list.length !== 12) problems.push(`${key}: ${list.length} FAQs (need 12)`);
    for (const [q, a] of list) {
      const k = q.trim().toLowerCase();
      if (seen.has(k)) problems.push(`duplicate question "${q}" on ${key} and ${seen.get(k)}`);
      seen.set(k, key);
      if (q.length < 8 || q.length > 250) problems.push(`${key}: question length ${q.length}`);
      if (a.length < 20 || a.length > 1500) problems.push(`${key}: answer length ${a.length} for "${q}"`);
    }
  }
  for (const c of cityDocs) {
    const w = c.content.sections.reduce((n, s) => n + words(s.body), 0);
    if (w < 300) problems.push(`city ${c.name}: ${w} words (need 300)`);
    if (c.content.intro.length < 120) problems.push(`city ${c.name}: intro too short`);
  }
  return { problems, totalFaqs: [...faqs.values()].reduce((n, l) => n + l.length, 0) };
}

const defaultCtx: Ctx = { store: 'Huez Living', flat: 99, freeAbove: 1999, cod: true, codFee: 49, codMax: 15000, returnDays: 7 };

async function main() {
  const check = process.argv.includes('--check');
  if (check) {
    const cats = CATEGORIES.flatMap((c) => [{ name: c.name, slug: slugify(c.name) }, ...(c.children ?? []).map((n) => ({ name: n, slug: slugify(n) }))]);
    const cities = CITIES.map(([name, state]) => ({ name, state, slug: slugify(name) }));
    const { faqs, cityDocs } = buildAll(defaultCtx, cats, cities);
    const { problems, totalFaqs } = validate(faqs, cityDocs);
    const ws = cityDocs.map((c) => c.content.sections.reduce((n, s) => n + words(s.body), 0));
    console.log(`Pages with FAQs: ${faqs.size} · FAQs: ${totalFaqs} · cities: ${cityDocs.length} (words ${Math.min(...ws)}–${Math.max(...ws)}) · articles: ${ARTICLES.length} · policy pages: ${seedPages(defaultCtx).length}`);
    if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
    console.log('✓ every page has 12 FAQs, no question repeats across pages, every city has 300+ words');
    return;
  }

  const { connectDB } = await import('../src/lib/db');
  const { Blog, Category, City, Faq, Page, Setting } = await import('../src/models');
  await connectDB();
  const s = await Setting.getStore();
  const ctx: Ctx = { store: s.storeName || 'Huez Living', flat: s.shipping?.flatRate ?? 0, freeAbove: s.shipping?.freeAbove ?? 0, cod: !!s.cod?.enabled, codFee: s.cod?.fee ?? 0, codMax: s.cod?.maxOrder ?? 0, returnDays: s.returns?.windowDays ?? 0, email: s.contact?.email || undefined, phone: s.contact?.phone || undefined };
  const cats = (await Category.find().select('name slug').lean()).map((c) => ({ name: c.name, slug: c.slug }));
  const cities = (await City.find().select('name state slug intro').lean());
  const { faqs, cityDocs } = buildAll(ctx, cats, cities.map((c) => ({ name: c.name, state: c.state, slug: c.slug })));
  const { problems } = validate(faqs, cityDocs.filter((c) => !cities.find((x) => x.slug === c.slug)?.intro));
  if (problems.length) { console.error('✗ Content problems:\n' + problems.join('\n')); process.exit(1); }

  let made = 0;
  for (const [pageKey, items] of faqs) {
    const r = await Faq.updateOne({ pageKey }, { $setOnInsert: { pageKey, items: items.map(([q, a]) => ({ q, a })) } }, { upsert: true });
    made += r.upsertedCount;
  }
  console.log(`✓ FAQs: ${made} pages filled (${faqs.size - made} already had FAQs — left untouched)`);

  let filled = 0;
  for (const c of cityDocs) {
    const r = await City.updateOne(
      { slug: c.slug, $or: [{ intro: { $exists: false } }, { intro: '' }, { intro: null }] },
      { $set: { h1: c.content.h1, intro: c.content.intro, sections: c.content.sections, 'seo.description': c.content.seoDescription.slice(0, 170), isActive: true } }
    );
    filled += r.modifiedCount;
  }
  console.log(`✓ City pages: ${filled} published (add verified delivery days in Admin → City pages to show them on the page)`);

  let posts = 0;
  for (const [i, a] of ARTICLES.entries()) {
    const r = await Blog.updateOne({ slug: a.slug }, {
      $setOnInsert: { title: a.title, slug: a.slug, excerpt: a.excerpt, body: a.body, category: a.category, tags: a.tags, author: `${ctx.store} Studio`, status: 'published', publishedAt: new Date(Date.now() - i * 5 * 86400_000), readingMinutes: Math.max(1, Math.round(words(a.body) / 220)), seo: a.seo },
    }, { upsert: true });
    posts += r.upsertedCount;
  }
  console.log(`✓ Journal: ${posts} articles published (add cover images in Admin → Journal)`);

  let pages = 0;
  for (const p of seedPages({ ...ctx, legalName: s.legalName || undefined, address: s.contact?.address || undefined })) {
    const r = await Page.updateOne({ slug: p.slug }, { $setOnInsert: { ...p, showInFooter: true } }, { upsert: true });
    pages += r.upsertedCount;
  }
  console.log(`✓ Pages: ${pages} created — About, Shipping and Returns are live; Privacy and Terms are DRAFTS: fill the [brackets] and publish in Admin → Pages`);
}

main().then(() => mongoose.disconnect()).catch(async (e) => { console.error('✗', e.message); await mongoose.disconnect(); process.exit(1); });
