import { ArrowRight, Check } from 'lucide-react'
import type { Product } from '../lib/products'
import { FramePreview } from './FramePreview'
import { sampleData } from '../lib/samples'

export function ProductVisual({ product, src }: { product: Product; src?: (i: number) => CanvasImageSource | null }) {
  if (product.id === 'crew') {
    return (
      <div className="relative">
        <FramePreview data={sampleData('crew', 2, { format: 'portrait' })} src={src?.(2) ?? null} width={320} label="SAMPLE" />
        <div className="absolute -bottom-4 -right-2 flex gap-1.5 w-[58%]">
          {(['original', 'wanted', 'memory'] as const).map((t, i) => (
            <FramePreview key={t} data={sampleData(t, i + 3, { format: 'portrait' })} src={src?.(i + 3) ?? null} width={110} className="flex-1 shadow-[0_10px_30px_rgba(0,0,0,.6)] border border-ink" />
          ))}
        </div>
      </div>
    )
  }
  const i = product.id === 'memory' ? 0 : 1
  return <FramePreview data={sampleData(product.template, i, { format: 'portrait' })} src={src?.(i) ?? null} width={320} label="SAMPLE" />
}

export function ProductCard({ product, index, src }: { product: Product; index: number; src?: (i: number) => CanvasImageSource | null }) {
  return (
    <article className="group border-t-2 border-cream pt-5 flex flex-col">
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] tracking-[0.2em] text-gold">0{index + 1} / DIGITAL</span>
        <span className="text-[11px] tracking-[0.2em] opacity-60">HI-RES PNG</span>
      </div>
      <h3 className="display text-6xl mt-3">{product.name}</h3>
      <div className="flex items-baseline gap-2 mt-2">
        <span className="text-sm opacity-70">AED</span>
        <span className="display text-5xl text-gold">{product.price}</span>
      </div>
      <div className="mt-6 mb-8 px-6 md:px-4 transition-transform duration-300 group-hover:-rotate-1">
        <ProductVisual product={product} src={src} />
      </div>
      <p className="text-sm opacity-80 leading-relaxed">{product.blurb}</p>
      <ul className="mt-4 space-y-1.5 text-xs">
        {product.includes.map((x) => (
          <li key={x} className="flex gap-2 items-center"><Check size={14} className="text-gold shrink-0" /> {x}</li>
        ))}
      </ul>
      <a href={`#/pay/${product.id}`} className="btn btn-gold mt-6 w-full justify-between">
        Choose {product.name} <ArrowRight size={20} />
      </a>
    </article>
  )
}
