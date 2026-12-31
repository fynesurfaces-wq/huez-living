import { cn } from '@/lib/utils';
import { ROLE_LABEL, type Role } from '@/lib/permissions';

type Tone = 'green' | 'brass' | 'terracotta' | 'red' | 'gray' | 'blue';

const tones: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  brass: 'bg-primary-50 text-primary-800 ring-primary-200',
  terracotta: 'bg-secondary-50 text-secondary-800 ring-secondary-200',
  red: 'bg-danger-50 text-danger ring-red-200',
  gray: 'bg-muted text-ink-soft ring-stone-200',
  blue: 'bg-info-50 text-info ring-blue-200',
};

export function Badge({ tone = 'gray', dot, className, children }: { tone?: Tone; dot?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset', tones[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export const ORDER_STATUSES = ['Pending', 'Confirmed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled', 'Returned'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';

const ORDER_TONE: Record<OrderStatus, Tone> = { Pending: 'terracotta', Confirmed: 'brass', Packed: 'brass', Shipped: 'blue', 'Out for delivery': 'blue', Delivered: 'green', Cancelled: 'gray', Returned: 'red' };
const PAYMENT_TONE: Record<PaymentStatus, Tone> = { Pending: 'terracotta', Paid: 'green', Failed: 'red', Refunded: 'gray' };
const ROLE_TONE: Record<Role, Tone> = { superadmin: 'terracotta', admin: 'brass', editor: 'blue' };
const LEAD_TONE: Record<string, Tone> = { new: 'terracotta', contacted: 'blue', qualified: 'brass', won: 'green', lost: 'gray' };

export const OrderStatusBadge = ({ status }: { status: OrderStatus }) => <Badge tone={ORDER_TONE[status] ?? 'gray'} dot>{status}</Badge>;
export const PaymentStatusBadge = ({ status }: { status: PaymentStatus }) => <Badge tone={PAYMENT_TONE[status] ?? 'gray'} dot>{status}</Badge>;
export const RoleBadge = ({ role }: { role: Role }) => <Badge tone={ROLE_TONE[role]}>{ROLE_LABEL[role]}</Badge>;
export const LeadStatusBadge = ({ status }: { status: string }) => <Badge tone={LEAD_TONE[status] ?? 'gray'} dot>{status[0].toUpperCase() + status.slice(1)}</Badge>;
export const ActiveBadge = ({ active, on = 'Active', off = 'Draft' }: { active: boolean; on?: string; off?: string }) => (
  <Badge tone={active ? 'green' : 'gray'} dot>{active ? on : off}</Badge>
);

export const ORDER_STATUS_COLORS: Record<OrderStatus, string> = {
  Pending: '#B5603F',
  Confirmed: '#A8834A',
  Packed: '#8C6A34',
  Shipped: '#2E5AAC',
  'Out for delivery': '#5B7FC4',
  Delivered: '#7D8C6A',
  Cancelled: '#A8A29E',
  Returned: '#B42318',
};
