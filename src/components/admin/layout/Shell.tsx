'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  BadgePercent, BookOpen, FileText, ExternalLink, FolderTree, Home, Inbox, LogOut, MapPin, Menu, MessageCircleQuestion,
  Package, ScrollText, Settings, ShieldCheck, ShoppingBag, Star, Users, X,
} from 'lucide-react';
import { cn, initials } from '@/lib/utils';
import { api, useMe } from '@/lib/admin-client';
import { P, type Permission } from '@/lib/permissions';
import { RoleBadge } from '@/components/admin/ui/Badge';
import { LogoSlot } from './LogoSlot';

interface NavItem { href: string; label: string; icon: React.ComponentType<{ className?: string }>; permission: Permission }

const NAV: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { href: '/admin', label: 'Home', icon: Home, permission: P.DASHBOARD },
      { href: '/admin/orders', label: 'Orders', icon: ShoppingBag, permission: P.ORDERS_READ },
      { href: '/admin/products', label: 'Products', icon: Package, permission: P.PRODUCTS_READ },
      { href: '/admin/categories', label: 'Collections', icon: FolderTree, permission: P.CATEGORIES_READ },
      { href: '/admin/reviews', label: 'Reviews', icon: Star, permission: P.PRODUCTS_READ },
      { href: '/admin/customers', label: 'Customers', icon: Users, permission: P.CUSTOMERS_READ },
      { href: '/admin/leads', label: 'Leads', icon: Inbox, permission: P.LEADS_READ },
      { href: '/admin/coupons', label: 'Discounts', icon: BadgePercent, permission: P.COUPONS_READ },
    ],
  },
  {
    title: 'Content',
    items: [
      { href: '/admin/blogs', label: 'Journal', icon: BookOpen, permission: P.CONTENT_READ },
      { href: '/admin/cities', label: 'City pages', icon: MapPin, permission: P.CONTENT_READ },
      { href: '/admin/faqs', label: 'FAQs', icon: MessageCircleQuestion, permission: P.CONTENT_READ },
      { href: '/admin/pages', label: 'Pages', icon: FileText, permission: P.CONTENT_READ },
    ],
  },
  {
    title: 'Store',
    items: [
      { href: '/admin/settings', label: 'Settings', icon: Settings, permission: P.SETTINGS_READ },
      { href: '/admin/staff', label: 'Staff', icon: ShieldCheck, permission: P.USERS_MANAGE },
      { href: '/admin/activity', label: 'Activity log', icon: ScrollText, permission: P.USERS_MANAGE },
    ],
  },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const isActive = (href: string) => (href === '/admin' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  async function signOut() {
    await api('/auth/logout', { method: 'POST', body: {} }).catch(() => undefined);
    qc.clear();
    router.replace('/admin/login');
  }

  const nav = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-border px-5">
        <Link href="/admin" onClick={() => setOpen(false)}><LogoSlot /></Link>
        <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted lg:hidden" aria-label="Close menu"><X className="h-5 w-5" /></button>
      </div>
      <nav className="scrollbar-thin flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Admin">
        {NAV.map((section, i) => {
          const items = section.items.filter((it) => perms.has(it.permission));
          if (!items.length) return null;
          return (
            <div key={i}>
              {section.title && <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{section.title}</p>}
              <ul className="space-y-0.5">
                {items.map((it) => {
                  const active = isActive(it.href);
                  return (
                    <li key={it.href}>
                      <Link
                        href={it.href}
                        onClick={() => setOpen(false)}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                          active ? 'bg-primary-50 text-primary-800' : 'text-ink-soft hover:bg-muted hover:text-ink'
                        )}
                      >
                        <it.icon className={cn('h-4 w-4', active ? 'text-primary' : 'text-muted-foreground group-hover:text-ink-soft')} />
                        {it.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="border-t border-border p-3">
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-ink">
          <ExternalLink className="h-4 w-4" /> View store
        </a>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-surface lg:block">{nav}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-ink/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[90vw] animate-slide-in-left bg-surface shadow-pop">{nav}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/85 px-4 backdrop-blur sm:px-6">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-ink-soft hover:bg-muted lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          <div className="lg:hidden"><LogoSlot compact /></div>
          <div className="ml-auto flex items-center gap-3">
            {me && (
              <>
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-medium leading-tight text-ink">{me.user.name}</p>
                  <RoleBadge role={me.user.role} />
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-100 text-xs font-semibold text-primary-800">{initials(me.user.name)}</span>
              </>
            )}
            <button onClick={signOut} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-ink" aria-label="Sign out" title="Sign out"><LogOut className="h-4 w-4" /></button>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
