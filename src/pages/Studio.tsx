import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, ImagePlus, Download, Share2, RotateCcw, X, CreditCard, Check, UserPlus, Move, Loader2 } from 'lucide-react'
import { FORMATS, canvasToBlob, ensureFonts, loadPhoto, renderFrame, type FormatId, type FrameData, type PhotoBox } from '../lib/render'
import { PRESET_CAPTIONS, PRESET_HEADLINES, PRODUCTS, TEMPLATES, productById, templateById, type ProductId, type TemplateId } from '../lib/products'
import { createOrder, loadSettings, saveSettings, updateOrder, useOrders, useSettings } from '../lib/store'
import { go } from '../lib/router'
import { FramePreview } from '../components/FramePreview'

/* Studio session lives in memory only (survives page switches, never persisted — customer photos stay off disk). */
interface Session { data: FrameData; photo: HTMLCanvasElement | null; orderId: string }
let session: Session | null = null

function freshData(): FrameData {
  const s = loadSettings()
  const t = templateById('icon')
  return {
    template: 'icon', format: 'story',
    name: '', headline: t.defaults.headline, caption: t.defaults.caption,
    event: s.eventName, date: s.eventDate, edition: String(s.nextEdition),
    offsetX: 0, offsetY: 0, zoom: 1, bw: false, grain: true,
  }
}

export default function Studio() {
  if (!session) session = { data: freshData(), photo: null, orderId: '' }
  const [data, setData] = useState<FrameData>(session.data)
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(session.photo)
  const [orderId, setOrderId] = useState(session.orderId)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ url: string; file: File } | null>(null)
  const [exporting, setExporting] = useState(false)
  useEffect(() => { session = { data, photo, orderId } }, [data, photo, orderId])

  const set = <K extends keyof FrameData>(k: K, v: FrameData[K]) => setData((d) => ({ ...d, [k]: v }))
  const patch = (p: Partial<FrameData>) => setData((d) => ({ ...d, ...p }))

  /* ---------- photo input ---------- */
  const camRef = useRef<HTMLInputElement>(null)
  const libRef = useRef<HTMLInputElement>(null)
  const onFile = async (f?: File) => {
    if (!f) return
    setError(''); setLoading(true)
    try {
      const c = await loadPhoto(f)
      setPhoto(c)
      patch({ offsetX: 0, offsetY: 0, zoom: 1 })
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
      if (camRef.current) camRef.current.value = ''
      if (libRef.current) libRef.current.value = ''
    }
  }

  /* ---------- live preview ---------- */
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const boxRef = useRef<PhotoBox | null>(null)
  const raf = useRef(0)
  const [fontsOk, setFontsOk] = useState(false)
  useEffect(() => { ensureFonts().then(() => setFontsOk(true)) }, [])

  const draw = useCallback(() => {
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(() => {
      const c = canvasRef.current
      if (!c) return
      const cssW = c.clientWidth || 360
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const scale = Math.min(1, (cssW * dpr) / 1080)
      boxRef.current = renderFrame(c, { ...data, sample: 1 }, photo, scale)
    })
  }, [data, photo])
  useEffect(() => { if (fontsOk) draw() }, [draw, fontsOk])
  useEffect(() => {
    const on = () => draw()
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [draw])

  /* ---------- drag / pinch to position ---------- */
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<{ ox: number; oy: number; zoom: number; x: number; y: number; dist: number } | null>(null)
  const startGesture = () => {
    const pts = [...pointers.current.values()]
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length
    const cy = pts.reduce((a, p) => a + p.y, 0) / pts.length
    const dist = pts.length > 1 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0
    gesture.current = { ox: data.offsetX, oy: data.offsetY, zoom: data.zoom, x: cx, y: cy, dist }
  }
  const onDown = (e: React.PointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    startGesture()
  }
  const onMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current
    const pts = [...pointers.current.values()]
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length
    const cy = pts.reduce((a, p) => a + p.y, 0) / pts.length
    const c = canvasRef.current!
    const k = 1080 / c.clientWidth
    const b = boxRef.current
    const next: Partial<FrameData> = {}
    if (b) {
      const sx = (b.dw - b.w) / 2, sy = (b.dh - b.h) / 2
      if (sx > 1) next.offsetX = clamp(g.ox + ((cx - g.x) * k) / sx, -1, 1)
      if (sy > 1) next.offsetY = clamp(g.oy + ((cy - g.y) * k) / sy, -1, 1)
    }
    if (pts.length > 1 && g.dist > 0) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
      next.zoom = clamp(g.zoom * (dist / g.dist), 1, 3)
    }
    patch(next)
  }
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId)
    if (pointers.current.size) startGesture(); else gesture.current = null
  }

  /* ---------- export ---------- */
  const doExport = async () => {
    setExporting(true); setError('')
    try {
      await ensureFonts()
      const c = document.createElement('canvas')
      renderFrame(c, { ...data, sample: 1 }, photo, 1)
      const blob = await canvasToBlob(c)
      c.width = c.height = 0
      const slug = (data.name || 'main-character').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      const file = new File([blob], `FRAME-${slug}-${data.template}-${data.format}.png`, { type: 'image/png' })
      if (result) URL.revokeObjectURL(result.url)
      setResult({ url: URL.createObjectURL(blob), file })
    } catch (e) {
      setError('Export failed: ' + (e as Error).message)
    } finally {
      setExporting(false)
    }
  }

  /* ---------- orders ---------- */
  const orders = useOrders()
  const settings = useSettings()
  const order = orders.find((o) => o.id === orderId)
  const defaultProduct = templateById(data.template).product
  const [prod, setProd] = useState<ProductId | ''>('')
  const product = productById(prod || defaultProduct)!
  const [price, setPrice] = useState<string>('')

  const charge = () => {
    const o = createOrder({ product: product.id, price: Number(price || product.price), nickname: data.name.trim() })
    setOrderId(o.id)
    go(`/pay/${o.product}?order=${o.id}`)
  }
  const newCustomer = () => {
    if (!window.confirm('Start a new customer? This clears the current photo and text.')) return
    const s = loadSettings()
    const next = Math.max(s.nextEdition, (Number(data.edition) || 0) + 1)
    saveSettings({ ...s, nextEdition: next })
    if (result) URL.revokeObjectURL(result.url)
    setResult(null)
    setPhoto(null)
    setOrderId(''); setProd(''); setPrice('')
    setData({ ...freshData(), edition: String(next), template: data.template, format: data.format, headline: data.headline, caption: data.caption })
    window.scrollTo(0, 0)
  }

  const f = FORMATS[data.format]
  const size = useFitSize(wrapRef, f.w / f.h)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (fontsOk) draw() }, [size.w, size.h])

  return (
    <div className="max-w-6xl mx-auto md:px-4 md:py-8 md:grid md:grid-cols-[minmax(0,1fr)_420px] md:gap-10">
      {/* PREVIEW */}
      <div className="sticky top-14 z-20 bg-ink md:static md:z-auto">
        <div className="px-4 pt-3 pb-3 md:p-0 md:sticky md:top-20">
          <div className="flex items-center justify-between text-[10px] tracking-[0.2em] uppercase opacity-70 mb-2">
            <span>Frame Studio · {templateById(data.template).name}</span>
            <span>{f.sub}</span>
          </div>
          <div ref={wrapRef} className="w-full flex justify-center">
          <div className="relative" style={{ width: size.w, height: size.h }}>
            <canvas
              ref={canvasRef}
              className="block w-full h-full touch-none select-none cursor-grab active:cursor-grabbing shadow-[0_20px_50px_rgba(0,0,0,.6)]"
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
            />
            {!photo && (
              <div className="absolute inset-x-0 bottom-3 flex justify-center pointer-events-none">
                <span className="bg-ink/85 text-[10px] tracking-[0.2em] px-2 py-1">SAMPLE · ADD A PHOTO</span>
              </div>
            )}
            {photo && (
              <div className="absolute top-2 right-2 pointer-events-none bg-ink/70 p-1"><Move size={14} /></div>
            )}
            {loading && <div className="absolute inset-0 flex items-center justify-center bg-ink/60"><Loader2 className="animate-spin text-gold" size={36} /></div>}
          </div>
          </div>
        </div>
      </div>

      {/* CONTROLS */}
      <div className="px-4 pb-10 md:p-0 space-y-9 mt-4 md:mt-0">
        {error && <div className="border border-red-400 text-red-300 text-xs p-3 flex justify-between gap-3">{error}<button onClick={() => setError('')}><X size={14} /></button></div>}

        {/* 1 PHOTO */}
        <Step n="01" title="Photo">
          <div className="grid grid-cols-2 gap-2">
            <button className="btn btn-gold !text-lg" onClick={() => camRef.current?.click()}><Camera size={20} /> Take photo</button>
            <button className="btn btn-ghost !text-lg" onClick={() => libRef.current?.click()}><ImagePlus size={20} /> Upload</button>
          </div>
          <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <input ref={libRef} type="file" accept="image/jpeg,image/png,image/heic,image/heif,image/webp,image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <p className="text-[10px] opacity-50 mt-2">Ask permission first. Photos stay on this device — never uploaded.</p>
        </Step>

        {/* 2 FRAME */}
        <Step n="02" title="Frame">
          <div className="flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 pb-1 snap-x">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  const old = templateById(data.template)
                  patch({
                    template: t.id,
                    headline: data.headline === old.defaults.headline ? t.defaults.headline : data.headline,
                    caption: data.caption === old.defaults.caption ? t.defaults.caption : data.caption,
                    offsetX: 0, offsetY: 0, zoom: 1,
                  })
                }}
                className={`snap-start shrink-0 w-24 text-left ${data.template === t.id ? '' : 'opacity-60'}`}
              >
                <div className={`p-0.5 ${data.template === t.id ? 'bg-gold' : 'bg-cream/10'}`}>
                  <FramePreview data={thumbData(t.id)} src={photo} width={92} />
                </div>
                <div className="text-[10px] tracking-[0.1em] mt-1.5 leading-tight uppercase">{t.name}</div>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4">
            {(Object.keys(FORMATS) as FormatId[]).map((k) => (
              <button key={k} onClick={() => set('format', k)} className={`border-2 py-2 text-center ${data.format === k ? 'border-gold text-gold' : 'border-cream/20'}`}>
                <div className="display text-lg">{FORMATS[k].label}</div>
                <div className="text-[9px] opacity-60">{FORMATS[k].sub}</div>
              </button>
            ))}
          </div>
        </Step>

        {/* 3 PERSONALIZE */}
        <Step n="03" title="Personalise">
          <div className="space-y-5">
            <Field label={data.template === 'crew' ? 'Names (crew)' : 'Name / nickname'}>
              <input className="field display !text-2xl" value={data.name} placeholder={data.template === 'crew' ? 'NOOR, ZAYN & MAYA' : 'LAYLA'} onChange={(e) => set('name', e.target.value)} autoCapitalize="characters" />
            </Field>
            <Field label="Headline">
              <input className="field" value={data.headline} onChange={(e) => set('headline', e.target.value)} />
              <Chips items={PRESET_HEADLINES} active={data.headline} onPick={(v) => set('headline', v)} />
            </Field>
            <Field label="Caption">
              <input className="field" value={data.caption} onChange={(e) => set('caption', e.target.value)} />
              <Chips items={PRESET_CAPTIONS} active={data.caption} onPick={(v) => set('caption', v)} />
            </Field>
            <div className="grid grid-cols-[1fr_auto_auto] gap-3">
              <Field label="Event"><input className="field" value={data.event} onChange={(e) => set('event', e.target.value)} /></Field>
              <Field label="Date"><input className="field w-24" value={data.date} onChange={(e) => set('date', e.target.value)} /></Field>
              <Field label="No."><input className="field w-14" inputMode="numeric" value={data.edition} onChange={(e) => set('edition', e.target.value)} /></Field>
            </div>

            <div className="border border-cream/15 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="label">Photo position {photo ? '· drag / pinch preview' : ''}</span>
                <button className="text-[10px] tracking-[0.2em] flex items-center gap-1 opacity-70" onClick={() => patch({ offsetX: 0, offsetY: 0, zoom: 1 })}><RotateCcw size={12} /> RESET</button>
              </div>
              <Slider label="Zoom" min={1} max={3} step={0.01} value={data.zoom} onChange={(v) => set('zoom', v)} />
              <Slider label="Left / right" min={-1} max={1} step={0.01} value={data.offsetX} onChange={(v) => set('offsetX', v)} />
              <Slider label="Up / down" min={-1} max={1} step={0.01} value={data.offsetY} onChange={(v) => set('offsetY', v)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Toggle on={data.bw} onClick={() => set('bw', !data.bw)}>Black &amp; white</Toggle>
              <Toggle on={data.grain} onClick={() => set('grain', !data.grain)}>Film grain</Toggle>
            </div>
          </div>
        </Step>

        {/* 4 EXPORT */}
        <Step n="04" title="Export">
          <button className="btn btn-gold w-full !text-2xl !py-5" onClick={doExport} disabled={exporting}>
            {exporting ? <Loader2 className="animate-spin" /> : <Download />} Export PNG · {f.sub}
          </button>
          {!photo && <p className="text-[10px] opacity-50 mt-2">No photo yet — this would export the sample art.</p>}
        </Step>

        {/* 5 ORDER */}
        <Step n="05" title="Order & payment">
          {order ? (
            <div className="border-2 border-cream/20 p-4 space-y-3">
              <div className="flex justify-between text-xs"><span className="opacity-60">ORDER</span><span>{order.id}</span></div>
              <div className="flex justify-between items-baseline"><span className="display text-2xl">{productById(order.product)?.name}</span><span className="display text-2xl text-gold">AED {order.price}</span></div>
              <div className="flex gap-2 text-[10px] tracking-[0.15em]">
                <Badge ok={order.payment === 'paid'}>{order.payment === 'paid' ? 'PAID ✓' : 'NOT PAID'}</Badge>
                <Badge ok={order.delivery === 'delivered'}>{order.delivery === 'delivered' ? 'DELIVERED ✓' : 'NOT DELIVERED'}</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button className="btn btn-ghost !text-base !py-3" onClick={() => go(`/pay/${order.product}?order=${order.id}`)}><CreditCard size={16} /> Pay screen</button>
                <button className="btn btn-ghost !text-base !py-3" disabled={order.delivery === 'delivered'} onClick={() => updateOrder(order.id, { delivery: 'delivered' })}><Check size={16} /> Delivered</button>
              </div>
              {order.payment !== 'paid' && <p className="text-[10px] opacity-50">Deliver only after you've verified payment in Ziina.</p>}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {PRODUCTS.map((p) => (
                  <button key={p.id} onClick={() => { setProd(p.id); setPrice('') }} className={`border-2 py-2 ${product.id === p.id ? 'border-gold text-gold' : 'border-cream/20'}`}>
                    <div className="display text-base leading-none">{p.name.replace('THE ', '')}</div>
                    <div className="text-[10px] mt-1 opacity-70">AED {p.price}</div>
                  </button>
                ))}
              </div>
              <div className="flex items-end gap-3">
                <Field label="Price charged (AED)"><input className="field w-28" inputMode="decimal" value={price} placeholder={String(product.price)} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ''))} /></Field>
                <button className="btn btn-gold flex-1 !text-lg" onClick={charge}><CreditCard size={18} /> Charge AED {price || product.price}</button>
              </div>
              {!settings.ziina[product.id] && <p className="text-[10px] text-gold/80">No Ziina link set for {product.name} — customer will see manual payment. <a className="underline" href="#/settings">Add link</a></p>}
            </div>
          )}
          <button className="btn btn-ghost w-full mt-6 !text-lg" onClick={newCustomer}><UserPlus size={18} /> Next customer</button>
        </Step>
      </div>

      {/* RESULT SHEET */}
      {result && (
        <div className="fixed inset-0 z-50 bg-ink/95 flex flex-col">
          <div className="flex items-center justify-between px-4 h-14 border-b border-cream/10">
            <span className="display text-2xl">Framed<span className="text-gold">.</span></span>
            <button onClick={() => setResult(null)} className="p-2 -mr-2" aria-label="Close"><X /></button>
          </div>
          <div className="flex-1 min-h-0 flex items-center justify-center p-4">
            <img src={result.url} alt="Exported frame" className="max-h-full max-w-full object-contain shadow-[0_20px_60px_rgba(0,0,0,.8)]" style={{ WebkitTouchCallout: 'default' }} />
          </div>
          <p className="text-center text-[10px] opacity-60 px-4">iPhone tip: long-press the image → “Save to Photos”, or use Share → AirDrop / WhatsApp.</p>
          <div className="grid grid-cols-2 gap-2 p-4 safe-b">
            <a className="btn btn-ghost" href={result.url} download={result.file.name}><Download size={18} /> Download</a>
            <ShareButton file={result.file} />
            {order && order.delivery !== 'delivered' && (
              <button className="btn btn-gold col-span-2" onClick={() => { updateOrder(order.id, { delivery: 'delivered' }); setResult(null) }}>
                <Check size={18} /> Mark order {order.id} delivered
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function ShareButton({ file }: { file: File }) {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean }
  const can = typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))
  if (!can) return <button className="btn btn-gold" disabled title="Sharing isn't supported in this browser"><Share2 size={18} /> Share</button>
  return (
    <button
      className="btn btn-gold"
      onClick={() => {
        nav.share({ files: [file], title: 'FRAME.' }).catch((e: Error) => {
          if (e.name !== 'AbortError') alert('Share failed — use Download or long-press the image instead.')
        })
      }}
    >
      <Share2 size={18} /> Share
    </button>
  )
}

const thumbCache = new Map<TemplateId, FrameData>()
function thumbData(id: TemplateId): FrameData {
  let d = thumbCache.get(id)
  if (!d) {
    const t = templateById(id)
    d = { template: id, format: 'portrait', name: 'YOU', headline: t.defaults.headline, caption: '', event: 'FRAME.', date: '28.11.26', edition: '1', offsetX: 0, offsetY: 0, zoom: 1, bw: false, grain: false, sample: 1 }
    thumbCache.set(id, d)
  }
  return d
}

function useFitSize(ref: React.RefObject<HTMLDivElement | null>, ratio: number) {
  const [w, setW] = useState(360)
  const [vh, setVh] = useState(() => window.innerHeight)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    const onR = () => setVh(window.innerHeight)
    window.addEventListener('resize', onR)
    setW(el.clientWidth)
    return () => { ro.disconnect(); window.removeEventListener('resize', onR) }
  }, [ref])
  const maxH = window.matchMedia('(min-width: 768px)').matches ? Math.min(vh - 140, 820) : vh * 0.44
  let h = Math.min(maxH, w / ratio)
  if (h <= 0) h = 300
  return { w: Math.round(h * ratio), h: Math.round(h) }
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="flex items-baseline gap-3 mb-4 border-b border-cream/15 pb-2">
        <span className="text-gold text-xs">{n}</span>
        <h2 className="display text-3xl">{title}</h2>
      </div>
      {children}
    </section>
  )
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="label">{label}</span>{children}</label>
}
function Chips({ items, active, onPick }: { items: string[]; active: string; onPick: (v: string) => void }) {
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 mt-2">
      {items.map((h) => (
        <button key={h} type="button" onClick={() => onPick(h)} className={`shrink-0 text-[10px] tracking-[0.08em] px-2.5 py-1.5 border ${active === h ? 'bg-gold text-ink border-gold' : 'border-cream/25'}`}>{h}</button>
      ))}
    </div>
  )
}
function Slider({ label, ...p }: { label: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  return (
    <div className="grid grid-cols-[88px_1fr] items-center gap-3">
      <span className="text-[10px] tracking-[0.15em] uppercase opacity-70">{label}</span>
      <input type="range" min={p.min} max={p.max} step={p.step} value={p.value} onChange={(e) => p.onChange(Number(e.target.value))} />
    </div>
  )
}
function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`border-2 py-3 px-3 flex items-center justify-between text-xs uppercase tracking-[0.12em] ${on ? 'border-gold text-gold' : 'border-cream/20 opacity-70'}`}>
      {children}
      <span className={`w-8 h-4 relative ${on ? 'bg-gold' : 'bg-cream/20'}`}><span className={`absolute top-0.5 w-3 h-3 bg-ink transition-all ${on ? 'left-4.5' : 'left-0.5'}`} /></span>
    </button>
  )
}
function Badge({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return <span className={`px-2 py-1 ${ok ? 'bg-gold text-ink' : 'border border-cream/30'}`}>{children}</span>
}
