import { useState } from 'react'
import { Minus, Plus, FileDown, Trash2 } from 'lucide-react'
import { computeMetrics, saveTally, useOrders, useSettings, useTally, loadTally } from '../lib/store'
import { buildCsv, downloadCsv } from '../lib/csv'

const aed = (n: number) => `${n.toLocaleString('en-AE', { maximumFractionDigits: 2 })}`

export default function Control() {
  const orders = useOrders()
  const tally = useTally()
  const settings = useSettings()
  const m = computeMetrics(orders, tally, settings)
  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState('')

  const bump = (d: number) => {
    const t = loadTally()
    saveTally({ ...t, approached: Math.max(0, t.approached + d) })
    navigator.vibrate?.(10)
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-10">
      <div className="flex items-end justify-between gap-3">
        <h1 className="display text-5xl md:text-6xl">Control room<span className="text-gold">.</span></h1>
        <button className="btn btn-ghost !py-2.5 !text-sm shrink-0" onClick={() => downloadCsv(buildCsv(orders, tally, settings), `frame-results-${new Date().toISOString().slice(0, 10)}.csv`)}>
          <FileDown size={16} /> CSV
        </button>
      </div>

      {/* NET */}
      <div className="mt-6 bg-gold text-ink p-5">
        <div className="text-[10px] tracking-[0.2em]">NET CASH RESULT · AED</div>
        <div className={`display text-8xl mt-1 ${m.net < 0 ? 'text-red-700' : ''}`}>{aed(m.net)}</div>
        <div className="grid grid-cols-3 gap-2 mt-4 text-[10px] tracking-[0.12em]">
          <div><div className="opacity-70">GROSS</div><div className="display text-2xl">{aed(m.gross)}</div></div>
          <div><div className="opacity-70">FEES</div><div className="display text-2xl">−{aed(m.fees)}</div></div>
          <div><div className="opacity-70">EXPENSES</div><div className="display text-2xl">−{aed(m.expenses)}</div></div>
        </div>
      </div>

      {/* APPROACHED */}
      <div className="mt-4 border-2 border-cream/20 p-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="label">People approached</div>
            <div className="display text-6xl">{m.approached}</div>
          </div>
          <div className="text-right">
            <div className="label">Conversion</div>
            <div className="display text-4xl text-gold">{m.conversion}%</div>
          </div>
        </div>
        <div className="grid grid-cols-[72px_1fr] gap-2 mt-3">
          <button className="btn btn-ghost !py-5" onClick={() => bump(-1)} aria-label="Minus one"><Minus /></button>
          <button className="btn btn-gold !py-5 !text-2xl" onClick={() => bump(1)}><Plus /> Approached</button>
        </div>
      </div>

      {/* GRID */}
      <div className="grid grid-cols-2 gap-px bg-cream/15 mt-4 border border-cream/15">
        <Stat k="Customers" v={m.customers} />
        <Stat k="Orders placed" v={m.orders} />
        <Stat k="Products sold" v={m.productsSold} sub={`MEM ${m.byProduct.memory} · ICON ${m.byProduct.icon} · CREW ${m.byProduct.crew}`} />
        <Stat k="Unpaid orders" v={m.unpaid} warn={m.unpaid > 0} />
        <Stat k="Pending delivery" v={m.pendingDelivery} warn={m.pendingDelivery > 0} />
        <Stat k="Delivered" v={m.delivered} />
      </div>
      <p className="text-[10px] opacity-50 mt-2">Revenue counts only orders you marked as paid. Fees: {settings.feePercent}% + AED {settings.feeFixed} per paid order — <a href="#/settings" className="underline">change</a>.</p>

      {/* EXPENSES */}
      <div className="mt-8">
        <div className="flex items-baseline gap-3 border-b border-cream/15 pb-2">
          <h2 className="display text-3xl">Expenses</h2>
          <span className="text-xs opacity-60">AED {aed(m.expenses)}</span>
        </div>
        <form
          className="grid grid-cols-[1fr_90px_auto] gap-2 items-end mt-3"
          onSubmit={(e) => {
            e.preventDefault()
            const n = Number(amount)
            if (!label.trim() || !n) return
            const t = loadTally()
            saveTally({ ...t, expenses: [...t.expenses, { id: Math.random().toString(36).slice(2), label: label.trim(), amount: n, at: new Date().toISOString() }] })
            setLabel(''); setAmount('')
          }}
        >
          <label><span className="label">What</span><input className="field" placeholder="Entry ticket, data, cab…" value={label} onChange={(e) => setLabel(e.target.value)} /></label>
          <label><span className="label">AED</span><input className="field" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} /></label>
          <button className="btn btn-gold !py-3 !px-4" aria-label="Add expense"><Plus size={18} /></button>
        </form>
        <ul className="mt-3 divide-y divide-cream/10">
          {tally.expenses.map((x) => (
            <li key={x.id} className="flex items-center justify-between py-2.5 text-sm">
              <span>{x.label}</span>
              <span className="flex items-center gap-4">
                <span>AED {aed(x.amount)}</span>
                <button className="opacity-50 hover:opacity-100" aria-label="Remove expense" onClick={() => { const t = loadTally(); saveTally({ ...t, expenses: t.expenses.filter((e) => e.id !== x.id) }) }}><Trash2 size={14} /></button>
              </span>
            </li>
          ))}
          {!tally.expenses.length && <li className="text-xs opacity-40 py-3">No expenses logged.</li>}
        </ul>
      </div>
    </div>
  )
}

function Stat({ k, v, sub, warn }: { k: string; v: number; sub?: string; warn?: boolean }) {
  return (
    <div className="bg-ink p-4">
      <div className="label">{k}</div>
      <div className={`display text-5xl mt-1 ${warn ? 'text-gold' : ''}`}>{v}</div>
      {sub && <div className="text-[9px] tracking-[0.1em] opacity-50 mt-1">{sub}</div>}
    </div>
  )
}
