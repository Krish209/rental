'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { METHODS, addMonth, fmtDate, fmtMonth, info, inr, ymd, type Data, type House, type Method, type Payment, type Tenant } from '@/lib/rent';

type Update = (fn: (d: Data) => Data) => void;

const COLORS: Record<string, string> = { Paid: 's-paid', Verified: 's-paid', Occupied: 's-paid', Pending: 's-pend', 'Under maintenance': 's-pend', Overdue: 's-over' };
const Badge = ({ s }: { s: string }) => <span className={`badge ${COLORS[s] ?? 's-gray'}`}>{s}</span>;
const ord = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

const Rows = ({ r }: { r: [string, ReactNode][] }) => (
  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8">
    {r.map(([k, v]) => (
      <div key={k} className="flex justify-between gap-4 py-2.5 border-b line">
        <dt className="muted text-sm">{k}</dt>
        <dd className="text-sm font-semibold text-right">{v}</dd>
      </div>
    ))}
  </dl>
);

const Section = ({ t, act, children }: { t: string; act?: ReactNode; children: ReactNode }) => (
  <section className="card p-5 sm:p-6 mt-5">
    <div className="flex items-center justify-between gap-3 mb-2">
      <h2 className="text-lg font-bold">{t}</h2>
      {act}
    </div>
    {children}
  </section>
);

function F({ l, v, on, t = 'text', opts }: { l: string; v: string | number; on: (v: string) => void; t?: string; opts?: string[] }) {
  return (
    <label className="block text-sm">
      <span className="muted">{l}</span>
      {opts ? (
        <select className="inp" value={v} onChange={(e) => on(e.target.value)}>
          {opts.map((o) => <option key={o}>{o}</option>)}
        </select>
      ) : (
        <input className="inp" type={t} value={v} onChange={(e) => on(e.target.value)} />
      )}
    </label>
  );
}

/* ---------------------------------- Dashboard ---------------------------------- */

function Home({ data }: { data: Data }) {
  const hs = data.houses;
  const occ = hs.flatMap((h) => { const i = info(h); return i ? [{ h, i }] : []; });
  const pend = occ.filter((r) => r.i.status === 'Pending').length;
  const over = occ.filter((r) => r.i.status === 'Overdue').length;
  const month = ymd(new Date()).slice(0, 7);
  const collected = hs.flatMap((h) => h.payments).filter((p) => p.month === month).reduce((a, p) => a + p.amount, 0);
  const expected = occ.reduce((a, r) => a + r.h.rent.amount, 0);
  const stillPending = Math.max(0, expected - collected);
  const go = (id: number) => { location.hash = `house-${id}`; };
  const stats: [string, string, string][] = [
    ['Occupied', `${occ.length}/${hs.length}`, 'houses with a tenant'],
    ['Awaiting payment', `${pend} / ${over}`, 'pending / overdue'],
    ['Collected this month', inr(collected), `of ${inr(stillPending)} pending`],
    ['Expected this month', inr(expected), `${occ.length} occupied houses`],
  ];

  return (
    <>
      <header className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">Our houses</h1>
        <p className="muted mt-1">Rent and tenant details for the owners.</p>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map(([k, v, sub]) => (
          <div key={k} className="card p-4">
            <div className="muted text-sm">{k}</div>
            <div className="text-2xl font-extrabold mt-1">{v}</div>
            <div className="muted text-xs mt-0.5">{sub}</div>
          </div>
        ))}
      </div>

      <section className="card mt-6 overflow-hidden">
        <h2 className="text-lg font-bold px-5 pt-5">Rent due dates</h2>
        <p className="muted text-sm px-5 pb-2">Nearest first</p>
        <div className="tbl">
          <table className="w-full text-sm" style={{ minWidth: 560 }}>
            <thead><tr className="border-b line"><th>House</th><th>Tenant</th><th>Rent</th><th>Next due</th><th>Status</th></tr></thead>
            <tbody>
              {[...occ].sort((a, b) => a.i.due.localeCompare(b.i.due)).map(({ h, i }) => (
                <tr key={h.id} className="row border-b line cursor-pointer" onClick={() => go(h.id)}>
                  <td className="font-bold"><a className="accent" href={`#house-${h.id}`}>House {h.id}</a></td>
                  <td>{h.tenant!.name}<div className="muted text-xs">{h.tenant!.phone}</div></td>
                  <td className="font-semibold">{inr(h.rent.nextAmount)}</td>
                  <td>
                    <span className="font-semibold" style={i.days < 0 ? { color: 'var(--over)' } : undefined}>{i.text}</span>
                    <div className="muted text-xs">{fmtDate(i.due)}</div>
                  </td>
                  <td><Badge s={i.status} /></td>
                </tr>
              ))}
              {hs.filter((h) => !h.tenant).map((h) => (
                <tr key={h.id} className="row border-b line cursor-pointer" onClick={() => go(h.id)}>
                  <td className="font-bold"><a className="accent" href={`#house-${h.id}`}>House {h.id}</a></td>
                  <td className="muted">No tenant</td>
                  <td className="font-semibold">{inr(h.rent.amount)}</td>
                  <td className="muted">—</td>
                  <td><Badge s={h.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <h2 className="text-lg font-bold mt-8 mb-3">All houses</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {hs.map((h) => {
          const i = info(h);
          return (
            <a key={h.id} href={`#house-${h.id}`} className="house card p-4">
              <div className="flex items-center justify-between"><span className="text-lg font-extrabold">House {h.id}</span><Badge s={h.status} /></div>
              <div className="muted text-sm mt-0.5">{h.address}</div>
              <div className="mt-4 text-sm">
                {h.tenant ? <><div className="font-semibold">{h.tenant.name}</div><div className="muted">{h.tenant.phone}</div></> : <div className="muted">Ready for a new tenant</div>}
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t line text-sm">
                <span className="font-bold">{inr(h.rent.amount)}/month</span>{i && <Badge s={i.status} />}
              </div>
            </a>
          );
        })}
      </div>
    </>
  );
}

/* --------------------------------- House profile -------------------------------- */

const blankTenant = (): Tenant => ({ name: '', phone: '', alt: '', address: '', people: 1, occupation: '', joined: ymd(new Date()), leaving: '', idStatus: 'Pending' });

function HousePage({ h, update }: { h: House; update: Update }) {
  const [edit, setEdit] = useState<House | null>(null);
  const [ending, setEnding] = useState(false);
  const i = info(h);
  const t = h.tenant;
  const [pay, setPay] = useState({ month: i?.month ?? ymd(new Date()).slice(0, 7), amount: h.rent.nextAmount, paidOn: ymd(new Date()), method: h.rent.method as Method });
  const [end, setEnd] = useState({ left: ymd(new Date()), settlement: '' });

  const put = (nh: House) => update((d) => ({ houses: d.houses.map((x) => (x.id === nh.id ? nh : x)) }));
  const set = (fn: (x: House) => void) => { const c = structuredClone(edit!); fn(c); setEdit(c); };

  const addPayment = () => {
    if (!pay.month || !pay.amount || !pay.paidOn) return;
    const p: Payment = { id: crypto.randomUUID(), month: pay.month, amount: pay.amount, paidOn: pay.paidOn, method: pay.method };
    put({ ...h, payments: [...h.payments, p] });
    setPay({ ...pay, month: addMonth(pay.month) });
  };
  const removePayment = (id: string) => {
    if (confirm('Remove this payment?')) put({ ...h, payments: h.payments.filter((p) => p.id !== id) });
  };
  const endTenancy = () => {
    if (!t) return;
    put({
      ...h, tenant: null, status: 'Vacant', payments: [],
      past: [{ id: crypto.randomUUID(), name: t.name, joined: t.joined, left: end.left, rent: h.rent.amount, settlement: end.settlement || 'Not recorded', payments: h.payments }, ...h.past],
    });
    setEnding(false);
  };

  const payments = [...h.payments].sort((a, b) => b.month.localeCompare(a.month) || b.paidOn.localeCompare(a.paidOn));

  return (
    <>
      <a href="#" className="inline-block text-sm font-semibold accent mb-4">Back to dashboard</a>
      <header className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">House {h.id}</h1>
          <Badge s={h.status} />
        </div>
        {!edit && <button className="btn btn-p" onClick={() => setEdit(structuredClone(h))}>Edit details</button>}
      </header>

      {edit ? (
        <>
          <Section t="Property details">
            <div className="grid sm:grid-cols-2 gap-3">
              <F l="Property address" v={edit.address} on={(v) => set((x) => { x.address = v; })} />
              <F l="Property status" v={edit.status} opts={['Occupied', 'Vacant', 'Under maintenance']} on={(v) => set((x) => { x.status = v as House['status']; })} />
            </div>
          </Section>

          <Section t="Tenant details">
            {edit.tenant ? (
              <div className="grid sm:grid-cols-2 gap-3">
                <F l="Full name" v={edit.tenant.name} on={(v) => set((x) => { x.tenant!.name = v; })} />
                <F l="Contact number" v={edit.tenant.phone} t="tel" on={(v) => set((x) => { x.tenant!.phone = v; })} />
                <F l="Alternative contact number" v={edit.tenant.alt} t="tel" on={(v) => set((x) => { x.tenant!.alt = v; })} />
                <F l="Permanent address" v={edit.tenant.address} on={(v) => set((x) => { x.tenant!.address = v; })} />
                <F l="Number of people" v={edit.tenant.people} t="number" on={(v) => set((x) => { x.tenant!.people = +v; })} />
                <F l="Occupation" v={edit.tenant.occupation} on={(v) => set((x) => { x.tenant!.occupation = v; })} />
                <F l="Date of joining" v={edit.tenant.joined} t="date" on={(v) => set((x) => { x.tenant!.joined = v; })} />
                <F l="Expected leaving date" v={edit.tenant.leaving} t="date" on={(v) => set((x) => { x.tenant!.leaving = v; })} />
                <F l="ID verification" v={edit.tenant.idStatus} opts={['Verified', 'Pending']} on={(v) => set((x) => { x.tenant!.idStatus = v as Tenant['idStatus']; })} />
              </div>
            ) : (
              <button className="btn" onClick={() => set((x) => { x.tenant = blankTenant(); x.status = 'Occupied'; })}>Add a tenant</button>
            )}
          </Section>

          <Section t="Rent details">
            <div className="grid sm:grid-cols-2 gap-3">
              <F l="Monthly rent (₹)" v={edit.rent.amount} t="number" on={(v) => set((x) => { x.rent.amount = +v; })} />
              <F l="Security deposit (₹)" v={edit.rent.deposit} t="number" on={(v) => set((x) => { x.rent.deposit = +v; })} />
              <F l="Rent due on day of month" v={edit.rent.dueDay} t="number" on={(v) => set((x) => { x.rent.dueDay = Math.min(31, Math.max(1, +v)); })} />
              <F l="Payment method" v={edit.rent.method} opts={METHODS} on={(v) => set((x) => { x.rent.method = v as Method; })} />
              <F l="Next expected rent amount (₹)" v={edit.rent.nextAmount} t="number" on={(v) => set((x) => { x.rent.nextAmount = +v; })} />
            </div>
          </Section>

          <div className="flex gap-3 mt-5">
            <button className="btn btn-p" onClick={() => { put(edit); setEdit(null); }}>Save changes</button>
            <button className="btn" onClick={() => setEdit(null)}>Cancel</button>
          </div>
        </>
      ) : (
        <>
          <Section t="Property details">
            <Rows r={[['House number', h.id], ['Property address', h.address], ['Property status', <Badge key="s" s={h.status} />]]} />
          </Section>

          <Section t="Tenant details" act={t && !ending && <button className="btn btn-d" onClick={() => setEnding(true)}>End tenancy</button>}>
            {ending && t && (
              <div className="rounded-xl border line p-4 mb-3 grid sm:grid-cols-2 gap-3">
                <p className="sm:col-span-2 font-semibold">Are you sure you want to end {t.name}’s tenancy?</p>
                <F l="Leaving date" v={end.left} t="date" on={(v) => setEnd({ ...end, left: v })} />
                <F l="Deposit settlement (for example, returned in full)" v={end.settlement} on={(v) => setEnd({ ...end, settlement: v })} />
                <div className="flex gap-3 sm:col-span-2">
                  <button className="btn btn-p" onClick={endTenancy}>Yes, end tenancy</button>
                  <button className="btn" onClick={() => setEnding(false)}>Cancel</button>
                </div>
              </div>
            )}
            {t ? (
              <Rows r={[
                ['Full name', t.name],
                ['Contact number', t.phone ? <a key="p" className="accent" href={`tel:${t.phone.replace(/\s/g, '')}`}>{t.phone}</a> : '—'],
                ['Alternative number', t.alt || '—'], ['Permanent address', t.address || '—'], ['People living here', t.people],
                ['Occupation', t.occupation || '—'], ['Date of joining', fmtDate(t.joined)], ['Expected leaving date', fmtDate(t.leaving)],
                ['ID verification', <Badge key="v" s={t.idStatus} />],
              ]} />
            ) : (
              <p className="muted py-3">No tenant at the moment. Use Edit details to add one.</p>
            )}
          </Section>

          <Section t="Rent details">
            <Rows r={[
              ['Monthly rent', inr(h.rent.amount)], ['Security deposit', inr(h.rent.deposit)], ['Rent due date', `Every ${ord(h.rent.dueDay)}`],
              ['Last rent paid', payments[0] ? fmtDate(payments[0].paidOn) : '—'], ['Next rent due', i ? fmtDate(i.due) : '—'],
              ['Payment method', h.rent.method], ['Payment status', i ? <Badge key="r" s={i.status} /> : <Badge key="r" s={h.status} />],
              ['Next expected amount', inr(h.rent.nextAmount)],
            ]} />
          </Section>
        </>
      )}

      {t && !edit && (
        <Section t="Record a payment">
          <p className="muted text-sm mb-3">
            Next rent is for {i && fmtMonth(i.month)}{i && ` (${i.text}, ${fmtDate(i.due)})`}. A saved payment appears in the history below.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 items-end">
            <F l="For month" v={pay.month} t="month" on={(v) => setPay({ ...pay, month: v })} />
            <F l="Amount (₹)" v={pay.amount} t="number" on={(v) => setPay({ ...pay, amount: +v })} />
            <F l="Paid on" v={pay.paidOn} t="date" on={(v) => setPay({ ...pay, paidOn: v })} />
            <F l="Method" v={pay.method} opts={METHODS} on={(v) => setPay({ ...pay, method: v as Method })} />
            <button className="btn btn-p" onClick={addPayment}>Save payment</button>
          </div>
        </Section>
      )}

      <Section t="Payment history">
        {payments.length ? (
          <div className="tbl">
            <table className="w-full text-sm" style={{ minWidth: 520 }}>
              <thead><tr className="border-b line"><th>Month</th><th>Amount</th><th>Paid on</th><th>Method</th><th>Status</th><th /></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b line">
                    <td className="font-semibold">{fmtMonth(p.month)}</td><td>{inr(p.amount)}</td><td>{fmtDate(p.paidOn)}</td><td>{p.method}</td>
                    <td><Badge s="Paid" /></td>
                    <td className="text-right"><button className="text-xs muted underline" onClick={() => removePayment(p.id)}>Remove</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted py-3">No payments recorded yet.</p>
        )}
      </Section>

      <Section t="Previous tenants">
        {h.past.length ? (
          <div className="tbl">
            <table className="w-full text-sm" style={{ minWidth: 640 }}>
              <thead><tr className="border-b line"><th>Tenant</th><th>Joined</th><th>Left</th><th>Rent</th><th>Rent paid</th><th>Deposit settlement</th></tr></thead>
              <tbody>
                {h.past.map((p) => (
                  <tr key={p.id} className="border-b line">
                    <td className="font-semibold">{p.name}</td><td>{fmtDate(p.joined)}</td><td>{fmtDate(p.left)}</td><td>{inr(p.rent)}</td>
                    <td>{p.payments.length} payments, {inr(p.payments.reduce((a, x) => a + x.amount, 0))}</td><td>{p.settlement}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted py-3">No previous tenants yet.</p>
        )}
      </Section>
    </>
  );
}

/* ------------------------------------- PIN ------------------------------------- */

function PinScreen({ onDone }: { onDone: () => void }) {
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState('');
  const submit = async (value: string) => {
    const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: value }) }).catch(() => null);
    if (r?.ok) { onDone(); return; }
    setPin('');
    setMsg(!r ? 'No connection. Try again.' : r.status === 401 ? 'Wrong PIN. Try again.' : r.status === 429 ? 'Too many wrong tries. Wait 10 minutes.' : 'The PIN is not set up on the server yet.');
  };
  return (
    <div className="card p-6 max-w-sm mx-auto mt-24 text-center">
      <h1 className="text-2xl font-extrabold">Our houses</h1>
      <p className="muted text-sm mt-1">Enter the 4-digit PIN</p>
      <input
        className="inp text-center text-2xl tracking-widest" type="password" inputMode="numeric" autoComplete="off"
        maxLength={4} autoFocus value={pin}
        onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 4); setPin(v); setMsg(''); if (v.length === 4) submit(v); }}
      />
      {msg && <p className="text-sm mt-3" style={{ color: 'var(--over)' }}>{msg}</p>}
    </div>
  );
}

/* ------------------------------------- Page ------------------------------------- */

export default function Page() {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState('');
  const [locked, setLocked] = useState(false);
  const [saving, setSaving] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [hash, setHash] = useState('');

  const load = useCallback(async () => {
    try {
      const r = await fetch('/api/data', { cache: 'no-store' });
      if (r.status === 401) { setLocked(true); return; }
      if (!r.ok) throw new Error();
      setLocked(false);
      setData(await r.json());
      setErr('');
    } catch {
      setErr('Could not load the data. On the live site, check that Upstash Redis is connected and APP_PIN is set in Vercel.');
    }
  }, []);

  useEffect(() => {
    load();
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  useEffect(() => {
    const onHash = () => { setHash(location.hash); window.scrollTo(0, 0); };
    onHash();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const update: Update = async (fn) => {
    if (!data) return;
    const next = fn(data);
    setData(next);
    setSaving('saving');
    try {
      const r = await fetch('/api/data', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) });
      if (r.status === 401) { setLocked(true); setSaving('idle'); return; }
      if (!r.ok) throw new Error();
      setSaving('saved');
    } catch {
      setSaving('error');
    }
  };

  if (locked) return <main className="px-4"><PinScreen onDone={() => { setLocked(false); load(); }} /></main>;

  const m = /^#house-(\d+)$/.exec(hash);
  const house = m && data ? data.houses.find((x) => x.id === +m[1]) : undefined;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {err && <p className="card p-4 text-sm" style={{ color: 'var(--over)' }}>{err}</p>}
      {!data && !err && <p className="muted">Loading…</p>}
      {data && (house ? <HousePage key={house.id} h={house} update={update} /> : <Home data={data} />)}
      {saving !== 'idle' && (
        <div className="fixed right-4 card px-3 py-1.5 text-sm font-semibold" style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))', color: saving === 'error' ? 'var(--over)' : undefined }}>
          {saving === 'saving' ? 'Saving…' : saving === 'saved' ? 'Saved' : 'Could not save. Try again.'}
        </div>
      )}
    </main>
  );
}
