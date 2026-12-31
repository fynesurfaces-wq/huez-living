/** RBAC — the single source of truth for what each staff role may do. Edge-safe (no Node imports). */
export const ROLES = ['superadmin', 'admin', 'editor'] as const;
export type Role = (typeof ROLES)[number];

export const P = {
  DASHBOARD: 'dashboard:view',
  PRODUCTS_READ: 'products:read',
  PRODUCTS_WRITE: 'products:write',
  PRODUCTS_DELETE: 'products:delete',
  CATEGORIES_READ: 'categories:read',
  CATEGORIES_WRITE: 'categories:write',
  ORDERS_READ: 'orders:read',
  ORDERS_UPDATE: 'orders:update',
  CUSTOMERS_READ: 'customers:read',
  LEADS_READ: 'leads:read',
  LEADS_WRITE: 'leads:write',
  CONTENT_READ: 'content:read', // blogs, city pages, FAQs
  CONTENT_WRITE: 'content:write',
  COUPONS_READ: 'coupons:read',
  COUPONS_WRITE: 'coupons:write',
  SETTINGS_READ: 'settings:read',
  SETTINGS_WRITE: 'settings:write',
  MEDIA_UPLOAD: 'media:upload',
  USERS_MANAGE: 'users:manage',
} as const;
export type Permission = (typeof P)[keyof typeof P];

const ALL = Object.values(P) as Permission[];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  superadmin: ALL,
  admin: ALL.filter((p) => p !== P.USERS_MANAGE && p !== P.SETTINGS_WRITE),
  editor: [P.DASHBOARD, P.PRODUCTS_READ, P.PRODUCTS_WRITE, P.CATEGORIES_READ, P.CATEGORIES_WRITE, P.CONTENT_READ, P.CONTENT_WRITE, P.MEDIA_UPLOAD],
};

export const ROLE_LABEL: Record<Role, string> = { superadmin: 'Super Admin', admin: 'Admin', editor: 'Editor' };

export const can = (role: Role | undefined, p: Permission) => !!role && ROLE_PERMISSIONS[role]?.includes(p);
export const permissionsFor = (role: Role) => ROLE_PERMISSIONS[role] ?? [];

/** Admin page → permission (longest prefix wins). Used by middleware and the sidebar. */
export const ADMIN_ROUTES: { prefix: string; permission: Permission }[] = [
  { prefix: '/admin/staff', permission: P.USERS_MANAGE },
  { prefix: '/admin/activity', permission: P.USERS_MANAGE },
  { prefix: '/admin/pages', permission: P.CONTENT_READ },
  { prefix: '/admin/settings', permission: P.SETTINGS_READ },
  { prefix: '/admin/orders', permission: P.ORDERS_READ },
  { prefix: '/admin/customers', permission: P.CUSTOMERS_READ },
  { prefix: '/admin/leads', permission: P.LEADS_READ },
  { prefix: '/admin/coupons', permission: P.COUPONS_READ },
  { prefix: '/admin/products', permission: P.PRODUCTS_READ },
  { prefix: '/admin/categories', permission: P.CATEGORIES_READ },
  { prefix: '/admin/blogs', permission: P.CONTENT_READ },
  { prefix: '/admin/cities', permission: P.CONTENT_READ },
  { prefix: '/admin/faqs', permission: P.CONTENT_READ },
  { prefix: '/admin', permission: P.DASHBOARD },
];

export function requiredFor(pathname: string) {
  return ADMIN_ROUTES.filter((r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`)).sort((a, b) => b.prefix.length - a.prefix.length)[0]?.permission;
}
