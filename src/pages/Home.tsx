import { ArrowRight, ArrowDown } from 'lucide-react'
import { Logo, Kicker, Rec, Corners } from '../components/Brand'
import { FramePreview } from '../components/FramePreview'
import { ProductCard } from '../components/ProductCard'
import { PRODUCTS, STATEMENTS } from '../lib/products'
import { sampleData, useShowcaseImages } from '../lib/samples'

export default function Home() {
  const imgs = useShowcaseImages()
  const src = (i: number) => (imgs.length ? imgs[i % imgs.length] : null)
  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 pt-8 pb-14 md:pt-16 md:pb-24 grid md:grid-cols-[1.1fr_1fr] gap-10 items-center">
          <div className="relative z-10">
            <div className="flex items-center justify-between md:justify-start md:gap-6 text-[10px] tracking-[0.2em] opacity-80">
              <Rec label="LIVE IN DUBAI" />
              <span>THE COOKOUT EDITION / 28.11.26</span>
            </div>
            <div className="mt-8 rise"><Logo className="text-[22vw] md:text-[9rem]" /></div>
            <h1 className="display text-[15vw] md:text-[6.4rem] mt-8 rise" style={{ animationDelay: '80ms' }}>
              You look good.<br />
              <span className="text-gold">Let's frame it.</span>
            </h1>
            <p className="mt-6 text-sm md:text-base max-w-md opacity-85 rise" style={{ animationDelay: '160ms' }}>
              Your face. Your style. Your own iconic memory.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 rise" style={{ animationDelay: '240ms' }}>
              <a href="#/pricing" className="btn btn-gold text-2xl">Get framed. <ArrowRight /></a>
              <a href="#/frames" className="btn btn-ghost">Explore the frames</a>
            </div>
          </div>

          {/* showcase fan */}
          <div className="relative h-[118vw] max-h-[620px] md:h-[600px]">
            <div className="absolute left-[2%] top-[8%] w-[50%] -rotate-[7deg] shadow-[0_30px_60px_rgba(0,0,0,.7)] transition-transform hover:-rotate-[4deg]">
              <FramePreview data={sampleData('memory', 0)} src={src(0)} width={300} label="SAMPLE" />
            </div>
            <div className="absolute right-[2%] top-[2%] w-[52%] rotate-[6deg] shadow-[0_30px_60px_rgba(0,0,0,.7)] transition-transform hover:rotate-[3deg]">
              <FramePreview data={sampleData('main', 2)} src={src(2)} width={300} label="SAMPLE" />
            </div>
            <div className="absolute left-1/2 -translate-x-1/2 bottom-0 w-[60%] shadow-[0_40px_80px_rgba(0,0,0,.8)] z-10">
              <div className="vf relative">
                <Corners />
                <FramePreview data={sampleData('icon', 1)} src={src(1)} width={340} label="SAMPLE" />
              </div>
            </div>
            <div className="absolute right-0 bottom-[10%] z-20 bg-gold text-ink display text-xl px-3 py-2 rotate-[-8deg]">
              MAIN CHARACTER<br />DETECTED.
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="bg-gold text-ink overflow-hidden py-3 border-y-2 border-ink">
        <div className="marquee flex whitespace-nowrap w-max">
          {[...STATEMENTS, ...STATEMENTS].map((s, i) => (
            <span key={i} className="display text-3xl md:text-4xl px-6 flex items-center gap-6">
              {s} <span className="inline-block w-3 h-3 bg-ink" />
            </span>
          ))}
        </div>
      </div>

      {/* EXPERIENCE */}
      <section className="max-w-6xl mx-auto px-4 py-20 md:py-28">
        <Kicker>The experience</Kicker>
        <h2 className="display text-6xl md:text-8xl mt-4">Three steps.<br />Zero awkwardness.</h2>
        <div className="mt-12 grid md:grid-cols-3 gap-10 md:gap-6">
          {[
            ['01', 'STRIKE A POSE.', "We shoot you right here, right now. With permission, obviously. Your face stays your face."],
            ['02', 'PICK YOUR FRAME.', 'Polaroid, magazine cover, movie poster, wanted poster. Pick the version of you that deserves a press tour.'],
            ['03', 'BECOME THE MAIN CHARACTER.', 'We design it live in minutes and send it straight to your phone. Post it. Frame it. Brag responsibly.'],
          ].map(([n, t, d]) => (
            <div key={n} className="border-l-2 border-gold pl-5">
              <div className="display text-8xl text-gold/90">{n}</div>
              <h3 className="display text-4xl mt-2">{t}</h3>
              <p className="text-sm opacity-75 mt-3 leading-relaxed">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PRODUCTS */}
      <section id="menu" className="bg-[#0b0b0b] border-y border-cream/10">
        <div className="max-w-6xl mx-auto px-4 py-20 md:py-28">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <div>
              <Kicker>The menu</Kicker>
              <h2 className="display text-6xl md:text-8xl mt-4">Pick your<br /><span className="text-gold">frame.</span></h2>
            </div>
            <p className="text-xs max-w-xs opacity-70 leading-relaxed">
              All products are <b className="text-cream">digital</b>. Delivered privately to your phone as high-res PNGs, sized for Stories, feed and square. No prints, no waiting.
            </p>
          </div>
          <div className="mt-14 grid md:grid-cols-3 gap-14 md:gap-8">
            {PRODUCTS.map((p, i) => <ProductCard key={p.id} product={p} index={i} src={src} />)}
          </div>
        </div>
      </section>

      {/* STATEMENT WALL */}
      <section className="max-w-6xl mx-auto px-4 py-20 md:py-28">
        <div className="grid md:grid-cols-2 gap-x-10">
          {STATEMENTS.map((s, i) => (
            <div key={s} className={`display text-5xl md:text-6xl py-5 border-b border-cream/15 ${i % 3 === 1 ? 'text-gold' : ''}`}>{s}</div>
          ))}
        </div>
      </section>

      {/* EDITION */}
      <section className="bg-cream text-ink relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 py-20 md:py-28 grid md:grid-cols-[1.2fr_1fr] gap-10 items-center">
          <div>
            <div className="text-[11px] tracking-[0.22em] flex gap-2 items-center"><span className="w-2 h-2 bg-ink inline-block" /> EDITION 001 · FIRST INDEPENDENT ACTIVATION</div>
            <h2 className="display text-[19vw] md:text-[9rem] mt-4">The Cookout<br />Edition.</h2>
            <div className="display text-4xl md:text-5xl mt-4 flex items-center gap-4">
              DUBAI <span className="inline-block w-10 h-[3px] bg-ink" /> 28.11.26
            </div>
            <p className="mt-6 text-sm max-w-md leading-relaxed opacity-80">
              Our very first night out. We're roaming the crowd tonight, turning the best-dressed people in the room into cover stars. FRAME. is an independent creative brand — we're here as guests, not as official partners or sponsors of the event.
            </p>
            <a href="#/pricing" className="btn btn-ink mt-8 text-2xl">Get framed tonight <ArrowRight /></a>
          </div>
          <div className="relative w-[78%] mx-auto md:w-full rotate-[3deg]">
            <FramePreview data={sampleData('wanted', 5, { bw: true })} src={src(5)} width={360} label="SAMPLE" className="shadow-[0_30px_60px_rgba(0,0,0,.35)]" />
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-20 text-center">
        <div className="display text-6xl md:text-8xl">Not famous yet?</div>
        <div className="display text-6xl md:text-8xl text-gold">We can fix that.</div>
        <a href="#/pricing" className="btn btn-gold text-2xl mt-10">Get framed. <ArrowDown className="-rotate-90" /></a>
      </section>
    </>
  )
}
