import { addMonth, type Data, type House, type Method, type Payment, type PastTenant, type Tenant } from './rent';

// Sample data shown the first time the site opens. Edit everything from the website.
const run = (from: string, to: string, amount: number, day: number, method: Method): Payment[] => {
  const out: Payment[] = [];
  for (let m = from; m <= to; m = addMonth(m)) out.push({ id: `seed-${m}`, month: m, amount, paidOn: `${m}-${String(day).padStart(2, '0')}`, method });
  return out;
};
const tn = (name: string, phone: string, joined: string, leaving: string, occupation: string, people: number, idStatus: Tenant['idStatus'] = 'Verified'): Tenant =>
  ({ name, phone, alt: '', address: '', people, occupation, joined, leaving, idStatus });
const home = (id: number, tenant: Tenant | null, amount: number, dueDay: number, method: Method, payments: Payment[], past: PastTenant[] = []): House => ({
  id, address: `${10 + id * 2}, Shanti Nagar, Ahmedabad`, status: tenant ? 'Occupied' : 'Vacant', tenant,
  rent: { amount, deposit: amount * 2, dueDay, method, nextAmount: amount }, payments, past,
});

export const seed = (): Data => ({
  houses: [
    home(1, tn('Rahul Sharma', '98250 11111', '2026-06-01', '2027-05-31', 'Bank clerk', 4), 7000, 5, 'UPI', run('2026-06', '2026-11', 7000, 5, 'UPI')),
    home(2, tn('Priya Nair', '98250 33333', '2026-06-01', '2027-05-31', 'School teacher', 3), 6000, 5, 'UPI', run('2026-06', '2026-11', 6000, 5, 'UPI')),
    home(3, tn('Amit Verma', '98250 55555', '2025-01-01', '2027-12-31', 'Shop owner', 5), 8000, 5, 'Bank transfer', run('2026-06', '2026-12', 8000, 3, 'Bank transfer')),
    home(4, tn('Neha Iyer', '98250 66666', '2026-01-10', '2027-01-09', 'Nurse', 2, 'Pending'), 5500, 5, 'UPI', run('2026-05', '2026-10', 5500, 5, 'UPI')),
    home(5, tn('Karan Patel', '98250 88888', '2025-09-01', '2027-08-31', 'Software engineer', 3), 7500, 5, 'UPI', run('2026-06', '2026-11', 7500, 5, 'UPI')),
    home(6, null, 6500, 5, 'UPI', [], [
      { id: 'seed-past-6', name: 'Jignesh Parmar', joined: '2023-05-01', left: '2026-09-30', rent: 6000, settlement: '₹12,000 returned, ₹800 deducted for painting', payments: run('2026-07', '2026-09', 6000, 5, 'Cash') },
    ]),
    home(7, tn('Farhan Qureshi', '98250 12121', '2024-11-01', '2027-10-31', 'Electrician', 4), 6000, 10, 'Cash', run('2026-06', '2026-11', 6000, 10, 'Cash')),
  ],
});
