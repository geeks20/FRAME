import { useEffect, useRef } from 'react'
import { ensureFonts, renderFrame, type FrameData } from '../lib/render'

interface Props {
  data: FrameData
  src?: CanvasImageSource | null
  width: number // css px
  className?: string
  label?: string
}

/** Renders a template sample to a canvas. Used for public showcase (sample art only). */
export function FramePreview({ data, src = null, width, className = '', label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const key = JSON.stringify(data)
  useEffect(() => {
    let alive = true
    ensureFonts().then(() => {
      if (!alive || !ref.current) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      renderFrame(ref.current, data, src, (width * dpr) / 1080)
    })
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, src, width])
  return (
    <div className={`relative ${className}`}>
      <canvas ref={ref} style={{ width: '100%', height: 'auto', display: 'block' }} aria-label={label ?? 'Sample frame'} role="img" />
      {label && (
        <span className="absolute top-2 left-2 bg-ink/80 text-cream text-[9px] tracking-[0.2em] px-1.5 py-0.5">{label}</span>
      )}
    </div>
  )
}
