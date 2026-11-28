import { useState } from 'react'
import { Plus, Trash2, CreditCard, ChevronDown } from 'lucide-react'
import { PRODUCTS, productById, type ProductId } from '../lib/products'
import { createOrder, deleteOrder, updateOrder, useOrders, type DeliveryStatus, type Order, type PayStatus } from '../lib/store'

type Filter = 'all' | 'unpaid' | 'deliver' | 'done'

export default function Orders() {
  const orders = useOrders()
  const [filter, setFilter] = useState<Filter>('all')
  const [showNew, setShowNew] = useState(orders.length === 0)
  const list = orders.filter((o) =>
    filter === 'all' ? true
    : filter === 'unpaid' ? o.payment === 'unpaid'
    : filter === 'deliver' ? o.payment === 'paid' && o.delivery === 'pending'
    : o.payment === 'paid' && o.delivery === 'delivered',
  )
  const counts = {
    all: orders.length,
    unpaid: orders.filter((o) => o.payment === 'unpaid').length,
    deliver: orders.filter((o) => o.payment === 'paid' && o.delivery === 'pending').length,
    done: orders.filter((o) => o.payment === 'paid' && o.delivery === 'delivered').length,
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 md:py-10">
      <div className="flex items-end justify-between">
        <h1 className="display text-6xl">Orders<span className="text-gold">.</span></h1>
        <button className="btn btn-gold !py-3 !text-base" onClick={() => setShowNew(!showNew)}><Plus size={18} /> New</button>
      </div>
      <p className="text-[10px] opacity-50 mt-2">Stored only on this device. Nicknames only — no contact details needed.</p>

      {showNew && <NewOrder onDone={() => setShowNew(false)} />}

      <div className="flex gap-2 mt-6 overflow-x-auto no-scrollbar -mx-4 px-4">
        {([['all', 'All'], ['unpaid', 'Unpaid'], ['deliver', 'To deliver'], ['done', 'Done']] as [Filter, string][]).map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={`shrink-0 px-3 py-2 text-[11px] tracking-[0.15em] uppercase border ${filter === k ? 'bg-cream text-ink border-cream' : 'border-cream/25'}`}>
            {l} <span className="opacity-60">{counts[k]}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {list.length === 0 && <div className="text-center py-16 opacity-50 text-sm">No orders here yet.</div>}
        {list.map((o) => <OrderRow key={o.id} o={o} />)}
      </div>
    </div>
  )
}

function NewOrder({ onDone }: { onDone: () => void }) {
  const [product, setProduct] = useState<ProductId>('icon')
  const [price, setPrice] = useState('')
  const [nickname, setNickname] = useState('')
  const [payment, setPayment] = useState<PayStatus>('unpaid')
  const [delivery, setDelivery] = useState<DeliveryStatus>('pending')
  const [notes, setNotes] = useState('')
  const p = productById(product)!
  return (
    <form
      className="mt-6 border-2 border-gold p-4 space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (payment === 'paid' && !window.confirm('Mark as PAID — you have verified the money arrived?')) return
        createOrder({ product, price: Number(price || p.price), nickname: nickname.trim(), payment, paymentMethod: payment === 'paid' ? 'manual' : '', delivery, notes, ...(payment === 'paid' ? { paidAt: new Date().toISOString() } : {}), ...(delivery === 'delivered' ? { deliveredAt: new Date().toISOString() } : {}) })
        setNickname(''); setPrice(''); setNotes(''); setPayment('unpaid'); setDelivery('pending')
        onDone()
      }}
    >
      <div className="grid grid-cols-3 gap-2">
        {PRODUCTS.map((x) => (
          <button type="button" key={x.id} onClick={() => setProduct(x.id)} className={`border-2 py-2 ${product === x.id ? 'border-gold text-gold' : 'border-cream/20'}`}>
            <div className="display text-base leading-none">{x.name.replace('THE ', '')}</div>
            <div className="text-[10px] mt-1 opacity-70">AED {x.price}</div>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[1fr_100px] gap-3">
        <label><span className="label">Nickname (optional)</span><input className="field" value={nickname} onChange={(e) => setNickname(e.target.value)} /></label>
        <label><span className="label">Price AED</span><input className="field" inputMode="decimal" placeholder={String(p.price)} value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ''))} /></label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Seg value={payment} onChange={setPayment} options={[['unpaid', 'Unpaid'], ['paid', 'Paid']]} />
        <Seg value={delivery} onChange={setDelivery} options={[['pending', 'Pending'], ['delivered', 'Delivered']]} />
      </div>
      <label className="block"><span className="label">Notes (optional)</span><input className="field" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      <button className="btn btn-gold w-full">Add order · AED {price || p.price}</button>
    </form>
  )
}

function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="grid grid-cols-2 border border-cream/25">
      {options.map(([v, l]) => (
        <button type="button" key={v} onClick={() => onChange(v)} className={`py-2.5 text-[11px] tracking-[0.12em] uppercase ${value === v ? 'bg-cream text-ink' : ''}`}>{l}</button>
      ))}
    </div>
  )
}

function OrderRow({ o }: { o: Order }) {
  const [open, setOpen] = useState(false)
  const p = productById(o.product)
  const t = new Date(o.createdAt)
  const setPay = (v: PayStatus) => {
    if (v === o.payment) return
    if (v === 'paid' && !window.confirm(`Mark ${o.id} as PAID? Only do this after verifying AED ${o.price} arrived.`)) return
    updateOrder(o.id, { payment: v, paymentMethod: v === 'paid' ? (o.paymentMethod || 'manual') : o.paymentMethod })
  }
  return (
    <div className={`border ${o.payment === 'paid' ? 'border-cream/20' : 'border-gold/60'}`}>
      <button className="w-full text-left p-4 flex items-center gap-3" onClick={() => setOpen(!open)}>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-[10px] tracking-[0.15em] opacity-60">
            <span>{o.id}</span><span>·</span><span>{t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          </div>
          <div className="display text-2xl truncate mt-0.5">{o.nickname || 'Guest'} <span className="text-cream/50">— {p?.name.replace('THE ', '')}</span></div>
          <div className="flex gap-1.5 mt-2 text-[10px] tracking-[0.12em]">
            <span className={`px-1.5 py-0.5 ${o.payment === 'paid' ? 'bg-gold text-ink' : o.payment === 'refunded' ? 'bg-red-500/80' : 'border border-gold text-gold'}`}>{o.payment.toUpperCase()}</span>
            <span className={`px-1.5 py-0.5 ${o.delivery === 'delivered' ? 'bg-cream text-ink' : 'border border-cream/30'}`}>{o.delivery.toUpperCase()}</span>
          </div>
        </div>
        <div className="display text-3xl text-gold">{o.price}</div>
        <ChevronDown size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-4 border-t border-cream/10 pt-4">
          <div>
            <div className="label mb-1.5">Payment</div>
            <div className="grid grid-cols-3 border border-cream/25">
              {(['unpaid', 'paid', 'refunded'] as PayStatus[]).map((v) => (
                <button key={v} onClick={() => setPay(v)} className={`py-2.5 text-[11px] tracking-[0.12em] uppercase ${o.payment === v ? 'bg-cream text-ink' : ''}`}>{v}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="label mb-1.5">Delivery</div>
            <div className="grid grid-cols-2 border border-cream/25">
              {(['pending', 'delivered'] as DeliveryStatus[]).map((v) => (
                <button key={v} onClick={() => updateOrder(o.id, { delivery: v })} className={`py-2.5 text-[11px] tracking-[0.12em] uppercase ${o.delivery === v ? 'bg-cream text-ink' : ''}`}>{v}</button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-[1fr_100px] gap-3">
            <label><span className="label">Nickname</span><input className="field" defaultValue={o.nickname} onBlur={(e) => updateOrder(o.id, { nickname: e.target.value })} /></label>
            <label><span className="label">Price AED</span><input className="field" inputMode="decimal" defaultValue={o.price} onBlur={(e) => { const n = Number(e.target.value); if (!Number.isNaN(n)) updateOrder(o.id, { price: n }) }} /></label>
          </div>
          <label className="block"><span className="label">Notes</span><input className="field" defaultValue={o.notes} onBlur={(e) => updateOrder(o.id, { notes: e.target.value })} /></label>
          <div className="flex gap-2">
            <a href={`#/pay/${o.product}?order=${o.id}`} className="btn btn-ghost flex-1 !text-base !py-3"><CreditCard size={16} /> Pay screen</a>
            <button className="btn !py-3 border-2 border-red-400/60 text-red-300" onClick={() => { if (window.confirm(`Delete order ${o.id}? This can't be undone.`)) deleteOrder(o.id) }}><Trash2 size={16} /></button>
          </div>
        </div>
      )}
    </div>
  )
}
