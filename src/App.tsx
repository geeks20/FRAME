import { useEffect, useState } from 'react'
import { Menu, X, Camera, ReceiptText, Gauge, Settings as Cog, Lock } from 'lucide-react'
import { useRoute, go } from './lib/router'
import { Logo } from './components/Brand'
import { isUnlocked, setUnlocked, useSettings } from './lib/store'
import Home from './pages/Home'
import Frames from './pages/Frames'
import Pricing from './pages/Pricing'
import Pay from './pages/Pay'
import Studio from './pages/Studio'
import Orders from './pages/Orders'
import Control from './pages/Control'
import SettingsPage from './pages/Settings'

const PUBLIC = [
  { to: '/', label: 'Home' },
  { to: '/frames', label: 'The Frames' },
  { to: '/pricing', label: 'Pricing' },
]
const OPS = [
  { to: '/studio', label: 'Studio', icon: Camera },
  { to: '/orders', label: 'Orders', icon: ReceiptText },
  { to: '/control', label: 'Control', icon: Gauge },
  { to: '/settings', label: 'Settings', icon: Cog },
]

export default function App() {
  const { path, query } = useRoute()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [path])
  const isOps = OPS.some((o) => path.startsWith(o.to))
  const isPay = path.startsWith('/pay')

  let page
  if (path === '/') page = <Home />
  else if (path === '/frames') page = <Frames />
  else if (path === '/pricing') page = <Pricing />
  else if (path.startsWith('/pay/')) page = <Pay productId={path.split('/')[2]} orderId={query.get('order') ?? ''} />
  else if (path === '/studio') page = <Gate><Studio /></Gate>
  else if (path === '/orders') page = <Gate><Orders /></Gate>
  else if (path === '/control') page = <Gate><Control /></Gate>
  else if (path === '/settings') page = <Gate><SettingsPage /></Gate>
  else page = <NotFound />

  return (
    <div className="grain min-h-[100dvh] flex flex-col">
      <header className="sticky top-0 z-40 bg-ink/90 backdrop-blur border-b border-cream/10">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <a href="#/" className="text-2xl" aria-label="FRAME. home"><Logo corners={false} /></a>
          <nav className="hidden md:flex items-center gap-6 text-xs tracking-[0.18em] uppercase">
            {PUBLIC.map((l) => (
              <a key={l.to} href={`#${l.to}`} className={path === l.to ? 'text-gold' : 'hover:text-gold'}>{l.label}</a>
            ))}
            <span className="w-px h-4 bg-cream/20" />
            {OPS.map((l) => (
              <a key={l.to} href={`#${l.to}`} className={`${path === l.to ? 'text-gold' : 'text-cream/50 hover:text-gold'}`}>{l.label}</a>
            ))}
            <a href="#/pricing" className="btn btn-gold !py-2 !px-4 !text-base">Get framed.</a>
          </nav>
          <button className="md:hidden p-2 -mr-2" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 top-14 z-30 bg-ink md:hidden flex flex-col px-4 pt-6 pb-10 overflow-auto">
          {PUBLIC.map((l, i) => (
            <a key={l.to} href={`#${l.to}`} className="display text-6xl py-2 rise flex items-baseline gap-3" style={{ animationDelay: `${i * 50}ms` }}>
              <span className="font-mono text-xs text-gold">0{i + 1}</span>
              <span className={path === l.to ? 'text-gold' : ''}>{l.label}</span>
            </a>
          ))}
          <a href="#/pricing" className="btn btn-gold mt-6 text-2xl">Get framed.</a>
          <div className="mt-auto pt-10">
            <div className="label mb-3">Operator</div>
            <div className="grid grid-cols-2 gap-2">
              {OPS.map((l) => (
                <a key={l.to} href={`#${l.to}`} className="flex items-center gap-2 border border-cream/20 px-3 py-3 text-xs uppercase tracking-widest">
                  <l.icon size={16} className="text-gold" /> {l.label}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}

      <main className={`flex-1 ${isOps ? 'pb-24 md:pb-0' : ''}`}>{page}</main>

      {isOps && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-ink border-t border-cream/15 grid grid-cols-4 safe-b pt-2">
          {OPS.map((l) => (
            <a key={l.to} href={`#${l.to}`} className={`flex flex-col items-center gap-1 text-[10px] tracking-[0.15em] uppercase ${path === l.to ? 'text-gold' : 'text-cream/60'}`}>
              <l.icon size={22} />
              {l.label}
            </a>
          ))}
        </nav>
      )}

      {!isOps && !isPay && <Footer />}
    </div>
  )
}

function Footer() {
  return (
    <footer className="border-t border-cream/10 px-4 py-10 text-xs">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row gap-6 md:items-end justify-between">
        <div>
          <Logo className="text-5xl" />
          <p className="mt-4 opacity-60 max-w-sm">You're the main character. We just frame it. All products are digital and delivered privately as high-res PNG files.</p>
        </div>
        <div className="opacity-50 leading-relaxed md:text-right">
          <p>FRAME. is an independent creative experience.</p>
          <p>Not affiliated with or sponsored by any event organiser.</p>
          <p>© {new Date().getFullYear()} FRAME. — We frame people. Legally.</p>
        </div>
      </div>
    </footer>
  )
}

function NotFound() {
  return (
    <div className="px-4 py-24 text-center">
      <div className="display text-7xl">OUT OF FRAME.</div>
      <a href="#/" className="btn btn-gold mt-8">Back home</a>
    </div>
  )
}

function Gate({ children }: { children: React.ReactNode }) {
  const settings = useSettings()
  const [ok, setOk] = useState(isUnlocked())
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)
  if (!settings.pin || ok) return <>{children}</>
  return (
    <div className="px-4 py-20 max-w-sm mx-auto text-center">
      <Lock className="mx-auto text-gold" size={32} />
      <div className="display text-5xl mt-4">OPERATORS ONLY.</div>
      <p className="text-xs opacity-60 mt-3">Enter the operator PIN set on this device.</p>
      <form
        className="mt-8"
        onSubmit={(e) => {
          e.preventDefault()
          if (pin === settings.pin) { setUnlocked(true); setOk(true) } else { setErr(true); setPin('') }
        }}
      >
        <input className="field text-center text-2xl tracking-[0.5em]" inputMode="numeric" type="password" autoFocus value={pin} onChange={(e) => { setPin(e.target.value); setErr(false) }} />
        {err && <p className="text-red-400 text-xs mt-2">Wrong PIN.</p>}
        <button className="btn btn-gold w-full mt-6">Unlock</button>
        <button type="button" className="text-xs opacity-50 mt-6 underline" onClick={() => go('/')}>Back to site</button>
      </form>
    </div>
  )
}
