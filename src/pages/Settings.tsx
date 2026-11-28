import { useEffect, useState } from 'react'
import { Check, ImagePlus, Trash2, FileDown, AlertTriangle } from 'lucide-react'
import { PRODUCTS } from '../lib/products'
import { DEFAULT_SETTINGS, saveOrders, saveSettings, saveShowcase, saveTally, setUnlocked, useOrders, useSettings, useShowcase, useTally, type Settings } from '../lib/store'
import { buildCsv, downloadCsv } from '../lib/csv'
import { loadPhoto } from '../lib/render'

const validLink = (u: string) => !u.trim() || /^https:\/\/\S+$/i.test(u.trim())

export default function SettingsPage() {
  const stored = useSettings()
  const [s, setS] = useState<Settings>(stored)
  const [saved, setSaved] = useState(false)
  useEffect(() => setS(stored), [stored])
  const dirty = JSON.stringify(s) !== JSON.stringify(stored)
  const linksOk = PRODUCTS.every((p) => validLink(s.ziina[p.id]))
  const orders = useOrders()
  const tally = useTally()
  const showcase = useShowcase()

  const save = () => {
    if (!linksOk) return
    saveSettings({ ...s, ziina: { memory: s.ziina.memory.trim(), icon: s.ziina.icon.trim(), crew: s.ziina.crew.trim() } })
    if (s.pin !== stored.pin) setUnlocked(true)
    setSaved(true); setTimeout(() => setSaved(false), 1600)
  }

  const addShowcase = async (files: FileList | null) => {
    if (!files?.length) return
    const out = [...showcase]
    for (const f of Array.from(files).slice(0, 6 - out.length)) {
      try {
        const c = await loadPhoto(f, 1000)
        out.push(c.toDataURL('image/jpeg', 0.82))
      } catch { /* skip */ }
    }
    saveShowcase(out.slice(0, 6))
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 md:py-10 space-y-12">
      <h1 className="display text-6xl">Settings<span className="text-gold">.</span></h1>

      <Section title="Ziina payment links" hint="Paste the payment link you created in your Ziina app for each product. Customers see a Pay with Ziina button and a QR code. Leave empty to show the manual payment message instead.">
        {PRODUCTS.map((p) => (
          <label key={p.id} className="block">
            <span className="label">{p.name} · AED {p.price}</span>
            <input
              className={`field ${validLink(s.ziina[p.id]) ? '' : '!border-red-400'}`}
              type="url" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false}
              placeholder="https://pay.ziina.com/…"
              value={s.ziina[p.id]}
              onChange={(e) => setS({ ...s, ziina: { ...s.ziina, [p.id]: e.target.value } })}
            />
            {!validLink(s.ziina[p.id]) && <span className="text-[10px] text-red-300">Must be a full https:// link.</span>}
            {s.ziina[p.id] && validLink(s.ziina[p.id]) && <a className="text-[10px] text-gold underline" href={`#/pay/${p.id}`}>Preview pay screen →</a>}
          </label>
        ))}
        <label className="block">
          <span className="label">Manual payment message (shown when no link is set)</span>
          <textarea className="field min-h-24" value={s.manualPayment} onChange={(e) => setS({ ...s, manualPayment: e.target.value })} />
        </label>
      </Section>

      <Section title="Payment fees" hint="Used by the Control Room to estimate fees on paid orders. Check your Ziina dashboard for your actual rate.">
        <div className="grid grid-cols-2 gap-4">
          <label><span className="label">Fee %</span><input className="field" inputMode="decimal" value={s.feePercent} onChange={(e) => setS({ ...s, feePercent: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} /></label>
          <label><span className="label">Fixed fee AED / order</span><input className="field" inputMode="decimal" value={s.feeFixed} onChange={(e) => setS({ ...s, feeFixed: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} /></label>
        </div>
      </Section>

      <Section title="Event defaults" hint="Pre-filled in Frame Studio for every new customer.">
        <div className="grid grid-cols-[1fr_110px_70px] gap-3">
          <label><span className="label">Event name</span><input className="field" value={s.eventName} onChange={(e) => setS({ ...s, eventName: e.target.value })} /></label>
          <label><span className="label">Date</span><input className="field" value={s.eventDate} onChange={(e) => setS({ ...s, eventDate: e.target.value })} /></label>
          <label><span className="label">Next no.</span><input className="field" inputMode="numeric" value={s.nextEdition} onChange={(e) => setS({ ...s, nextEdition: Math.max(1, Number(e.target.value.replace(/\D/g, '')) || 1) })} /></label>
        </div>
      </Section>

      <Section title="Operator PIN" hint="Optional. Locks Studio, Orders, Control Room and Settings on this device when someone else is holding your phone. Leave empty to disable.">
        <input className="field w-40 tracking-[0.4em]" inputMode="numeric" type="password" autoComplete="new-password" value={s.pin} onChange={(e) => setS({ ...s, pin: e.target.value.replace(/\D/g, '').slice(0, 8) })} placeholder="none" />
      </Section>

      <div className="sticky bottom-24 md:bottom-4 z-10">
        <button className="btn btn-gold w-full !text-2xl shadow-[0_10px_30px_rgba(0,0,0,.6)]" disabled={!dirty || !linksOk} onClick={save}>
          {saved ? <><Check /> Saved</> : dirty ? 'Save settings' : 'All saved'}
        </button>
      </div>

      <Section title="Showcase photos" hint="Optional. Replace the illustrated sample art on the public pages with real photos — only use photos of people who agreed to be shown. Stored on this device only (max 6).">
        <div className="grid grid-cols-3 gap-2">
          {showcase.map((u, i) => (
            <div key={i} className="relative aspect-[4/5] bg-cream/10">
              <img src={u} alt="" className="w-full h-full object-cover" />
              <button className="absolute top-1 right-1 bg-ink/80 p-1.5" aria-label="Remove" onClick={() => saveShowcase(showcase.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
            </div>
          ))}
          {showcase.length < 6 && (
            <label className="aspect-[4/5] border-2 border-dashed border-cream/25 flex flex-col items-center justify-center gap-2 text-[10px] tracking-[0.15em] cursor-pointer">
              <ImagePlus /> ADD
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => { addShowcase(e.target.files); e.target.value = '' }} />
            </label>
          )}
        </div>
      </Section>

      <Section title="Data" hint="Orders and stats live in this browser's storage only. Export before clearing browser data or switching devices.">
        <button className="btn btn-ghost w-full" onClick={() => downloadCsv(buildCsv(orders, tally, stored), `frame-results-${new Date().toISOString().slice(0, 10)}.csv`)}><FileDown size={18} /> Export CSV</button>
        <button
          className="btn w-full border-2 border-red-400/60 text-red-300 !text-base"
          onClick={() => {
            if (!window.confirm('Delete ALL orders, expenses and the approached counter on this device?')) return
            if (!window.confirm('Really? Export CSV first if you need it. This cannot be undone.')) return
            saveOrders([]); saveTally({ approached: 0, expenses: [] })
          }}
        >
          <AlertTriangle size={16} /> Reset tonight's data
        </button>
        <button className="text-[10px] opacity-40 underline" onClick={() => { if (window.confirm('Restore default settings? Ziina links will be cleared.')) saveSettings(DEFAULT_SETTINGS) }}>Restore default settings</button>
      </Section>
    </div>
  )
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="display text-3xl border-b border-cream/15 pb-2">{title}</h2>
      {hint && <p className="text-[11px] opacity-60 mt-2 leading-relaxed">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  )
}
