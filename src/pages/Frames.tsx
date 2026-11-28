import { Kicker } from '../components/Brand'
import { FramePreview } from '../components/FramePreview'
import { TEMPLATES, productById } from '../lib/products'
import { sampleData, useShowcaseImages } from '../lib/samples'

export default function Frames() {
  const imgs = useShowcaseImages()
  return (
    <section className="max-w-6xl mx-auto px-4 py-12 md:py-20">
      <Kicker>The frames</Kicker>
      <h1 className="display text-7xl md:text-9xl mt-4">Six ways to<br /><span className="text-gold">be iconic.</span></h1>
      <p className="text-sm opacity-75 mt-5 max-w-md">Every frame is designed live around your real photo — no filters on your face, no AI guesswork. Below are sample designs.</p>
      <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-16">
        {TEMPLATES.map((t, i) => {
          const p = productById(t.product)!
          return (
            <div key={t.id}>
              <FramePreview data={sampleData(t.id, i, { bw: t.id === 'wanted' || t.id === 'original' })} src={imgs.length ? imgs[i % imgs.length] : null} width={360} label="SAMPLE" />
              <div className="flex items-start justify-between mt-4 gap-4">
                <div>
                  <div className="text-[11px] tracking-[0.2em] text-gold">0{i + 1} / {t.kicker}</div>
                  <div className="display text-4xl mt-1">{t.name}</div>
                </div>
                <a href={`#/pay/${p.id}`} className="text-right shrink-0">
                  <div className="text-[10px] tracking-[0.2em] opacity-60">FROM</div>
                  <div className="display text-3xl">AED {p.price}</div>
                </a>
              </div>
            </div>
          )
        })}
      </div>
      <div className="mt-20 border-t-2 border-cream pt-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="display text-5xl">Found your frame?</div>
        <a href="#/pricing" className="btn btn-gold text-2xl">Get framed.</a>
      </div>
    </section>
  )
}
