export type Method = 'Cash' | 'UPI' | 'Bank transfer';
export const METHODS: Method[] = ['Cash', 'UPI', 'Bank transfer'];
export type Payment = { id: string; month: string; amount: number; paidOn: string; method: Method };
export type Tenant = {
  name: string; phone: string; alt: string; address: string; people: number;
  occupation: string; joined: string; leaving: string; idStatus: 'Verified' | 'Pending';
};
export type PastTenant = { id: string; name: string; joined: string; left: string; rent: number; settlement: string; payments: Payment[] };
export type House = {
  id: number; address: string; status: 'Occupied' | 'Vacant' | 'Under maintenance'; tenant: Tenant | null;
  rent: { amount: number; deposit: number; dueDay: number; method: Method; nextAmount: number };
  payments: Payment[]; past: PastTenant[];
};
export type Data = { houses: House[] };
export type RentStatus = 'Paid' | 'Pending' | 'Overdue';

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const utc = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));

export const inr = (n: number) => '₹' + n.toLocaleString('en-IN');
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fmtDate = (d: string) => (d ? `${d.slice(8, 10)} ${MON[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}` : '—');
export const fmtMonth = (m: string) => `${MON[+m.slice(5, 7) - 1]} ${m.slice(0, 4)}`;
export const addMonth = (m: string, n = 1) => ymd(new Date(+m.slice(0, 4), +m.slice(5, 7) - 1 + n, 1)).slice(0, 7);
export const dueDate = (m: string, day: number) => {
  const last = new Date(+m.slice(0, 4), +m.slice(5, 7), 0).getDate();
  return `${m}-${String(Math.min(day, last)).padStart(2, '0')}`;
};

/** Next unpaid month, its due date, days left, and status. Null when nobody lives in the house. */
export function info(h: House) {
  if (!h.tenant) return null;
  const today = ymd(new Date());
  const last = h.payments.map((p) => p.month).sort().pop();
  const month = last ? addMonth(last) : (h.tenant.joined || today).slice(0, 7);
  const due = dueDate(month, h.rent.dueDay);
  const days = Math.round((utc(due) - utc(today)) / 864e5);
  const status: RentStatus = days < 0 ? 'Overdue' : month > today.slice(0, 7) ? 'Paid' : 'Pending';
  const text = days < 0 ? `${-days}d overdue` : days === 0 ? 'due today' : `in ${days}d`;
  return { month, due, days, status, text };
}
