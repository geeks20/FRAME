import { Kicker } from '../components/Brand'
import { ProductCard } from '../components/ProductCard'
import { PRODUCTS } from '../lib/products'
import { useShowcaseImages } from '../lib/samples'

export default function Pricing() {
  const imgs = useShowcaseImages()
  const src = (i: number) => (imgs.length ? imgs[i % imgs.length] : null)
  return (
    <section className="max-w-6xl mx-auto px-4 py-12 md:py-20">
      <Kicker>Pricing</Kicker>
      <h1 className="display text-7xl md:text-9xl mt-4">Your outfit<br /><span className="text-gold">deserves a budget.</span></h1>
      <div className="mt-6 inline-flex flex-wrap gap-x-6 gap-y-2 text-[11px] tracking-[0.18em] uppercase opacity-80">
        <span>● 100% digital</span><span>● Delivered privately</span><span>● Paid in AED via Ziina</span>
      </div>
      <div className="mt-14 grid md:grid-cols-3 gap-14 md:gap-8">
        {PRODUCTS.map((p, i) => <ProductCard key={p.id} product={p} index={i} src={src} />)}
      </div>
      <p className="mt-16 text-xs opacity-60 max-w-xl leading-relaxed">
        How it works: pick a product, we take your photo with your permission, design your frame live, you pay, and we send the finished file straight to your phone. Your photo is processed on our device and never posted publicly without your OK.
      </p>
    </section>
  )
}
