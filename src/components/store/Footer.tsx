import Link from "next/link";
import {
  getCities,
  getFooterPages,
  getMenu,
  getSettings,
} from "@/lib/store/data";
import { StoreLogo } from "./Logo";
import { NewsletterForm } from "./LeadForm";

export async function Footer() {
  const [s, menu, pages, cities] = await Promise.all([
    getSettings(),
    getMenu(),
    getFooterPages(),
    getCities(),
  ]);
  const social = Object.entries(s.social ?? {}).filter(([, v]) => v) as [
    string,
    string,
  ][];
  const year = new Date().getFullYear();
  return (
    <footer className="relative overflow-hidden bg-ink text-stone-300">
      <div className="pointer-events-none absolute -right-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-brass/10 blur-3xl" />
      <div className="container relative py-20">
        <div className="grid gap-14 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <StoreLogo src={s.logo?.url} light className="items-start" />
            <p className="mt-6 max-w-sm font-display text-3xl font-medium leading-tight text-ivory">
              Letters from the studio — new arrivals, styling notes, first
              looks.
            </p>
            <div className="mt-6 max-w-sm">
              <NewsletterForm dark />
            </div>
            {social.length > 0 && (
              <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs uppercase tracking-[0.18em]">
                {social.map(([k, v]) => (
                  <li key={k}>
                    <a
                      href={v}
                      target="_blank"
                      rel="noopener noreferrer me"
                      className="link-underline text-stone-400 hover:text-ivory"
                    >
                      {k}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="grid gap-10 sm:grid-cols-3">
            <FooterCol
              title="Shop"
              links={[
                ...menu.map((m) => ({
                  href: `/collections/${m.slug}`,
                  label: m.name,
                })),
                { href: "/collections", label: "All collections" },
              ]}
            />
            <FooterCol
              title="Help"
              links={[
                { href: "/contact", label: "Contact us" },
                ...pages.map((p) => ({ href: `/${p.slug}`, label: p.title })),
                { href: "/journal", label: "Journal" },
              ]}
            />
            <div>
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brass-300">
                Visit & write
              </h2>
              <address className="mt-5 space-y-2 text-sm not-italic leading-relaxed text-stone-400">
                {s.contact?.address && (
                  <p className="whitespace-pre-line">{s.contact.address}</p>
                )}
                {s.contact?.email && (
                  <p>
                    <a
                      href={`mailto:${s.contact.email}`}
                      className="hover:text-ivory"
                    >
                      {s.contact.email}
                    </a>
                  </p>
                )}
                {s.contact?.phone && (
                  <p>
                    <a
                      href={`tel:${s.contact.phone.replace(/\s/g, "")}`}
                      className="hover:text-ivory"
                    >
                      {s.contact.phone}
                    </a>
                  </p>
                )}
              </address>
            </div>
          </div>
        </div>
        {cities.length > 0 && (
          <div className="mt-16 border-t border-white/10 pt-8">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brass-300">
              We deliver to
            </h2>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              {cities.map((c) => (
                <li key={c._id}>
                  <Link
                    href={`/home-decor/${c.slug}`}
                    className="text-stone-400 hover:text-ivory"
                  >
                    Home decor in {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-8 text-xs text-stone-500 sm:flex-row sm:justify-between">
          <p>
            © {year} {s.legalName || s.storeName}. All rights reserved.
            {s.gstin ? ` · GSTIN ${s.gstin}` : ""}
          </p>
          <p>SEO by:<a href="https://mydigitalcrown.in/search-engine-optimisation">MyDigital Crown</a></p>
          <p>Prices in ₹ include GST · Secure payments by Cashfree</p>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.24em] text-brass-300">
        {title}
      </h2>
      <ul className="mt-5 space-y-2.5 text-sm">
        {links.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              className="text-stone-400 transition-colors hover:text-ivory"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
