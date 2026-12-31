import { getBlogs, getFaqs } from '@/lib/store/data';
import { pageMeta } from '@/lib/store/seo';
import { StoreBanner } from '@/components/store/StoreBanner';
import { FaqSection } from '@/components/store/Faq';
import { JournalCard } from '@/components/store/JournalCard';
import { Reveal, Stagger, StaggerItem } from '@/components/store/Reveal';

export const metadata = pageMeta({ title: 'The Journal — Styling Guides, Plant Care & Decor Ideas', description: 'Styling guides, faux plant care and decor ideas from the Huez Living studio.', path: '/journal' });

export default async function JournalIndex() {
  const [blogs, faqs] = await Promise.all([getBlogs(30), getFaqs('blog')]);
  const [lead, ...rest] = blogs;
  return (
    <>
      <section className="container pt-5 sm:pt-8"><StoreBanner eyebrow="The Huez journal" title="Make room for inspiration" intro="Thoughtful styling guides, plant care and small ideas that make a home feel more like yours." image={{ url: '/banner/lydia-mailloux-Ex9TEVXTrPw-unsplash.jpg', alt: 'A bright home corner styled with plants' }} /></section>
      {lead ? (
        <section className="container pb-24 pt-12 sm:pt-16">
          <div className="mb-7 flex items-end justify-between gap-4"><div><p className="eyebrow">Fresh from the studio</p><h2 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">A story to start with</h2></div>{lead.readingMinutes ? <span className="hidden rounded-full border border-brass/25 px-4 py-2 text-xs uppercase tracking-[0.14em] text-ink-soft sm:inline">{lead.readingMinutes} min read</span> : null}</div>
          <Reveal><JournalCard b={lead} large /></Reveal>
          {rest.length > 0 && <div id="all-stories" className="mt-20 scroll-mt-24"><div className="mb-8 flex items-end justify-between"><div><p className="eyebrow">Keep exploring</p><h2 className="mt-2 font-display text-3xl font-medium text-ink sm:text-4xl">More from the journal</h2></div><span className="hidden text-sm text-ink-soft sm:inline">{rest.length} more {rest.length === 1 ? 'story' : 'stories'}</span></div><Stagger className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">{rest.map((b) => <StaggerItem key={b._id}><JournalCard b={b} /></StaggerItem>)}</Stagger></div>}
        </section>
      ) : (
        <section className="container py-20"><div className="rounded-[2rem] border border-brass/15 bg-paper px-6 py-16 text-center sm:px-12"><p className="eyebrow">A little pause</p><h2 className="mt-4 font-display text-4xl font-medium text-ink">New stories are on their way.</h2><p className="mx-auto mt-3 max-w-md text-ink-soft">We’re gathering fresh ideas from the studio. In the meantime, explore our collections for a little inspiration.</p></div></section>
      )}
      <FaqSection items={faqs} />
    </>
  );
}
