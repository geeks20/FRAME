import type { ReactNode } from 'react'

export function Corners({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const s = size === 'sm' ? 'w-3 h-3 border-[3px]' : 'w-6 h-6 border-4'
  return (
    <>
      <span className={`absolute -top-1 -left-1 ${s} border-gold border-r-0 border-b-0`} />
      <span className={`absolute -top-1 -right-1 ${s} border-gold border-l-0 border-b-0`} />
      <span className={`absolute -bottom-1 -left-1 ${s} border-gold border-r-0 border-t-0`} />
      <span className={`absolute -bottom-1 -right-1 ${s} border-gold border-l-0 border-t-0`} />
    </>
  )
}

export function Logo({ className = '', corners = true, ink = false }: { className?: string; corners?: boolean; ink?: boolean }) {
  return (
    <span className={`relative inline-block display ${corners ? 'px-[0.28em] py-[0.22em]' : ''} ${className}`}>
      {corners && <LogoCorners />}
      <span className={ink ? 'text-ink' : 'text-cream'}>FRAME</span>
      <span className="text-gold">.</span>
    </span>
  )
}
function LogoCorners() {
  const c = 'absolute w-[0.3em] h-[0.3em] border-gold'
  const t = { borderWidth: '0.065em' }
  return (
    <>
      <span className={`${c} top-0 left-0 border-r-0 border-b-0`} style={t} />
      <span className={`${c} top-0 right-0 border-l-0 border-b-0`} style={t} />
      <span className={`${c} bottom-0 left-0 border-r-0 border-t-0`} style={t} />
      <span className={`${c} bottom-0 right-0 border-l-0 border-t-0`} style={t} />
    </>
  )
}

export function Mark({ className = '' }: { className?: string }) {
  // Concept 02 — F. inside a viewfinder
  return (
    <span className={`relative inline-flex items-center justify-center display aspect-square ${className}`}>
      <LogoCorners />
      <span className="text-cream">F</span>
      <span className="text-gold">.</span>
    </span>
  )
}

export function Kicker({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase ${className}`}>
      <span className="inline-block w-2 h-2 bg-gold" />
      {children}
    </div>
  )
}

export function Rec({ label = 'REC' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.2em]">
      <span className="rec inline-block w-2 h-2 rounded-full bg-red-500" />
      {label}
    </span>
  )
}
