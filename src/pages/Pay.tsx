import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { ArrowLeft, ExternalLink, ShieldCheck, BadgeCheck, Hand } from 'lucide-react'
import { productById } from '../lib/products'
import { updateOrder, useOrders, useSettings } from '../lib/store'
import { Logo, Corners } from '../components/Brand'
import { ProductVisual } from '../components/ProductCard'
import { useShowcaseImages } from '../lib/samples'

const isSafeLink = (u: string) => /^https:\/\/\S+$/i.test(u.trim())

export default function Pay({ productId, orderId }: { productId: string; orderId: string }) {
  const settings = useSettings()
  const orders = useOrders()
  const order = orderId ? orders.find((o) => o.id === orderId) : undefined
  const product = productById(order?.product ?? productId)
  const imgs = useShowcaseImages()
  const link = product ? settings.ziina[product.id]?.trim() : ''
  const hasLink = !!link && isSafeLink(link)
  const [qr, setQr] = useState('')
  const [showQr, setShowQr] = useState(true)

  useEffect(() => {
    if (!hasLink) { setQr(''); return }
    QRCode.toDataURL(link, { margin: 1, width: 600, color: { dark: '#111111', light: '#F5F0E6' } }).then(setQr).catch(() => setQr(''))
  }, [link, hasLink])

  if (!product) {
    return (
      <div className="px-4 py-24 text-center">
        <div className="display text-6xl">Pick a frame first.</div>
        <a href="#/pricing" className="btn btn-gold mt-8">See pricing</a>
      </div>
    )
  }
  const price = order ? order.price : product.price
  const paid = order?.payment === 'paid'

  const markPaid = (method: 'ziina' | 'manual') => {
    if (!order) return
    const ok = window.confirm(`Confirm you have VERIFIED AED ${price} was received${method === 'ziina' ? ' in your Ziina account' : ''} for order ${order.id}?`)
    if (ok) updateOrder(order.id, { payment: 'paid', paymentMethod: method })
  }

  return (
    <div className="max-w-md mx-auto px-4 pt-6 pb-16 min-h-[calc(100dvh-3.5rem)] flex flex-col">
      <a href={order ? '#/studio' : '#/pricing'} className="text-xs tracking-[0.2em] uppercase opacity-60 flex items-center gap-2"><ArrowLeft size={14} /> Back</a>

      <div className="mt-6 flex items-start justify-between gap-4">
        <div>
          <div className="text-[11px] tracking-[0.2em] text-gold">YOUR FRAME · DIGITAL</div>
          <h1 className="display text-6xl mt-2">{product.name}</h1>
        </div>
        <div className="w-24 shrink-0 -rotate-3">
          <ProductVisual product={product} src={(i) => (imgs.length ? imgs[i % imgs.length] : null)} />
        </div>
      </div>

      <div className="mt-6 border-y-2 border-cream py-5 flex items-end justify-between">
        <div className="text-xs opacity-70 uppercase tracking-[0.18em]">Total</div>
        <div className="flex items-baseline gap-2"><span className="text-sm opacity-70">AED</span><span className="display text-7xl text-gold">{price}</span></div>
      </div>
      {order && (
        <div className="mt-3 text-[11px] tracking-[0.15em] opacity-60 flex justify-between">
          <span>ORDER {order.id}</span>{order.nickname && <span>FOR {order.nickname.toUpperCase()}</span>}
        </div>
      )}

      {paid ? (
        <div className="mt-10 text-center">
          <BadgeCheck className="mx-auto text-gold" size={56} />
          <div className="display text-5xl mt-4">Payment verified.</div>
          <p className="text-sm opacity-70 mt-2">Thank you, main character. Your frame is on its way.</p>
          <a href="#/studio" className="btn btn-gold w-full mt-8">Back to studio</a>
        </div>
      ) : hasLink ? (
        <div className="mt-8">
          <a href={link} target="_blank" rel="noopener noreferrer" className="btn btn-gold w-full text-2xl py-5">
            Pay with Ziina <ExternalLink size={20} />
          </a>
          <button className="w-full text-xs tracking-[0.2em] uppercase opacity-70 mt-4" onClick={() => setShowQr(!showQr)}>
            {showQr ? 'Hide QR code' : 'Show QR code to scan'}
          </button>
          {showQr && qr && (
            <div className="mt-5 flex flex-col items-center">
              <div className="relative p-3 bg-cream">
                <Corners />
                <img src={qr} alt={`QR code to pay AED ${price} with Ziina`} className="w-56 h-56 block" />
              </div>
              <p className="text-[11px] tracking-[0.15em] uppercase opacity-60 mt-4 text-center">Scan with your phone camera to pay AED {price}</p>
            </div>
          )}
          <p className="text-[11px] opacity-50 mt-6 leading-relaxed text-center flex gap-2 items-start justify-center">
            <ShieldCheck size={14} className="shrink-0 mt-0.5" /> Secure payment handled by Ziina. We never see your card details. Your frame is delivered once we confirm payment.
          </p>
        </div>
      ) : (
        <div className="mt-8 border-2 border-dashed border-cream/30 p-5">
          <div className="flex items-center gap-2 text-gold"><Hand size={18} /><span className="display text-2xl">Pay the FRAME. team</span></div>
          <p className="text-sm opacity-80 mt-3 leading-relaxed whitespace-pre-line">{settings.manualPayment}</p>
        </div>
      )}

      {order && !paid && (
        <div className="mt-auto pt-12">
          <div className="label mb-2">Operator only — after verifying funds</div>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn btn-ghost !text-base !py-3" onClick={() => markPaid('ziina')}>Verified Ziina</button>
            <button className="btn btn-ghost !text-base !py-3" onClick={() => markPaid('manual')}>Verified manual</button>
          </div>
          <p className="text-[10px] opacity-40 mt-2">Opening the payment link never marks an order as paid. Check your Ziina app first.</p>
        </div>
      )}

      <div className="mt-10 text-center opacity-70"><Logo className="text-2xl" /></div>
    </div>
  )
}
