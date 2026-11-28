// FRAME. canvas compositor. All layout is in logical units where width = 1080.
// Everything happens in the browser; nothing leaves the device.
import type { TemplateId } from './products'

export type FormatId = 'story' | 'portrait' | 'square'
export const FORMATS: Record<FormatId, { w: number; h: number; label: string; sub: string }> = {
  story: { w: 1080, h: 1920, label: 'STORY', sub: '1080×1920' },
  portrait: { w: 1080, h: 1350, label: 'PORTRAIT', sub: '1080×1350' },
  square: { w: 1080, h: 1080, label: 'SQUARE', sub: '1080×1080' },
}

export interface FrameData {
  template: TemplateId
  format: FormatId
  name: string
  headline: string
  caption: string
  event: string
  date: string
  edition: string
  offsetX: number // -1..1
  offsetY: number // -1..1
  zoom: number // 1..3
  bw: boolean
  grain: boolean
  sample?: number // placeholder portrait variant when no photo
}

export interface PhotoBox { x: number; y: number; w: number; h: number; dw: number; dh: number }

const GOLD = '#EBC346'
const INK = '#111111'
const CREAM = '#F5F0E6'
const ANTON = 'Anton, Impact, "Arial Narrow Bold", sans-serif'
const MONO = '"Space Mono", Menlo, monospace'

let fontsReady: Promise<void> | null = null
export function ensureFonts() {
  if (!fontsReady) {
    const fs = (document as Document & { fonts?: FontFaceSet }).fonts
    fontsReady = fs
      ? Promise.all([
          fs.load(`100px Anton`),
          fs.load(`400 40px "Space Mono"`),
          fs.load(`700 40px "Space Mono"`),
          fs.load(`italic 400 40px "Space Mono"`),
        ])
          .then(() => fs.ready)
          .then(() => undefined)
          .catch(() => undefined)
      : Promise.resolve()
  }
  return fontsReady
}

/* ---------------- text helpers ---------------- */
type Ctx = CanvasRenderingContext2D
const anton = (s: number) => `${s}px ${ANTON}`
const mono = (s: number, w: 400 | 700 = 400, italic = false) => `${italic ? 'italic ' : ''}${w} ${s}px ${MONO}`

function trackedWidth(ctx: Ctx, text: string, tracking: number) {
  let w = 0
  for (const ch of text) w += ctx.measureText(ch).width + tracking
  return w - (text.length ? tracking : 0)
}
function tracked(ctx: Ctx, text: string, x: number, y: number, tracking: number, align: 'left' | 'center' | 'right' = 'left') {
  const w = trackedWidth(ctx, text, tracking)
  let cx = align === 'left' ? x : align === 'center' ? x - w / 2 : x - w
  const prev = ctx.textAlign
  ctx.textAlign = 'left'
  for (const ch of text) {
    ctx.fillText(ch, cx, y)
    cx += ctx.measureText(ch).width + tracking
  }
  ctx.textAlign = prev
  return w
}
function fit(ctx: Ctx, text: string, fontFn: (s: number) => string, maxW: number, maxSize: number, minSize = 10) {
  let s = maxSize
  ctx.font = fontFn(s)
  const w = ctx.measureText(text).width
  if (w > maxW) s = Math.max(minSize, Math.floor((s * maxW) / w))
  ctx.font = fontFn(s)
  return s
}
function wrap(ctx: Ctx, text: string, maxW: number, maxLines = 99) {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ''
  for (const w of words) {
    const t = line ? `${line} ${w}` : w
    if (ctx.measureText(t).width > maxW && line) {
      lines.push(line)
      line = w
    } else line = t
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = kept[maxLines - 1].replace(/\s*\S*$/, '') + '…'
    return kept
  }
  return lines
}
/** Fit a block of display text into maxLines lines at the largest size ≤ maxSize. */
function fitBlock(ctx: Ctx, text: string, fontFn: (s: number) => string, maxW: number, maxSize: number, maxLines: number, minSize = 18) {
  for (let s = maxSize; s >= minSize; s -= 2) {
    ctx.font = fontFn(s)
    const lines = wrap(ctx, text, maxW)
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) return { size: s, lines }
  }
  ctx.font = fontFn(minSize)
  return { size: minSize, lines: wrap(ctx, text, maxW, maxLines) }
}
const capH = (ctx: Ctx, size: number) => {
  const m = ctx.measureText('H')
  return m.actualBoundingBoxAscent || size * 0.74
}

/* ---------------- brand marks ---------------- */
function corners(ctx: Ctx, x: number, y: number, w: number, h: number, len: number, thick: number, color = GOLD) {
  ctx.fillStyle = color
  const L = len, T = thick
  // tl
  ctx.fillRect(x, y, L, T); ctx.fillRect(x, y, T, L)
  // tr
  ctx.fillRect(x + w - L, y, L, T); ctx.fillRect(x + w - T, y, T, L)
  // bl
  ctx.fillRect(x, y + h - T, L, T); ctx.fillRect(x, y + h - L, T, L)
  // br
  ctx.fillRect(x + w - L, y + h - T, L, T); ctx.fillRect(x + w - T, y + h - L, T, L)
}

/** FRAME. wordmark with viewfinder corners. (x, y) = top-left of the corner box. Returns box size. */
function logo(ctx: Ctx, x: number, y: number, size: number, color = CREAM, dot = GOLD, withCorners = true) {
  ctx.font = anton(size)
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  const wF = ctx.measureText('FRAME').width
  const wDot = ctx.measureText('.').width
  const ch = capH(ctx, size)
  const pad = size * 0.32
  const bw = wF + wDot + pad * 2
  const bh = ch + pad * 2
  ctx.fillStyle = color
  ctx.fillText('FRAME', x + pad, y + pad + ch)
  ctx.fillStyle = dot
  ctx.fillText('.', x + pad + wF, y + pad + ch)
  if (withCorners) corners(ctx, x, y, bw, bh, size * 0.3, Math.max(2, size * 0.065), dot)
  return { w: bw, h: bh }
}
function logoWidth(ctx: Ctx, size: number) {
  ctx.font = anton(size)
  return ctx.measureText('FRAME.').width + size * 0.64
}

/* ---------------- photo ---------------- */
function srcSize(src: CanvasImageSource) {
  const s = src as HTMLImageElement & HTMLCanvasElement & ImageBitmap
  return { w: s.naturalWidth || s.width, h: s.naturalHeight || s.height }
}

/** Placeholder editorial portrait for samples (clearly a graphic, never a real person). */
const SAMPLE_PALETTES = [
  { bg1: '#EBC346', bg2: '#C9762B', fig: '#16110d', rim: '#FFE7A1', acc: '#111' },
  { bg1: '#C8452E', bg2: '#5A1712', fig: '#120c0a', rim: '#FFB59A', acc: '#EBC346' },
  { bg1: '#2F6F6A', bg2: '#0E2624', fig: '#0b0f0f', rim: '#B9F0E6', acc: '#EBC346' },
  { bg1: '#F5F0E6', bg2: '#B8AE9A', fig: '#1a1714', rim: '#FFFFFF', acc: '#EBC346' },
  { bg1: '#7B5CC9', bg2: '#22163F', fig: '#0e0b16', rim: '#E4D7FF', acc: '#EBC346' },
  { bg1: '#E58E9B', bg2: '#7A2B3A', fig: '#170c0f', rim: '#FFE1E6', acc: '#111' },
]
const sampleCache = new Map<string, HTMLCanvasElement>()
export function samplePortrait(variant = 0, group = false): HTMLCanvasElement {
  const key = `${variant}-${group}`
  const hit = sampleCache.get(key)
  if (hit) return hit
  const W = 900, H = 1125
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')!
  const p = SAMPLE_PALETTES[variant % SAMPLE_PALETTES.length]
  const g = ctx.createRadialGradient(W * 0.5, H * 0.35, 40, W * 0.5, H * 0.45, H * 0.85)
  g.addColorStop(0, p.bg1); g.addColorStop(1, p.bg2)
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
  // light streaks
  ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff'
  for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(W * (0.1 + i * 0.22), 0); ctx.rotate(0.25); ctx.fillRect(0, -100, 26 + i * 6, H * 1.4); ctx.restore() }
  ctx.globalAlpha = 1

  const figure = (cx: number, base: number, s: number, style: number) => {
    ctx.save()
    ctx.translate(cx, base)
    ctx.scale(s, s)
    ctx.fillStyle = p.fig
    ctx.shadowColor = p.rim; ctx.shadowBlur = 18
    // shoulders
    ctx.beginPath()
    ctx.moveTo(-330, 0)
    ctx.bezierCurveTo(-320, -250, -200, -330, -90, -350)
    ctx.lineTo(90, -350)
    ctx.bezierCurveTo(200, -330, 320, -250, 330, 0)
    ctx.closePath(); ctx.fill()
    // neck
    ctx.fillRect(-55, -460, 110, 140)
    // head
    ctx.beginPath(); ctx.ellipse(0, -560, 118, 150, 0, 0, Math.PI * 2); ctx.fill()
    // hair styles
    ctx.beginPath()
    if (style % 3 === 0) { ctx.arc(0, -620, 175, 0, Math.PI * 2) } // volume
    else if (style % 3 === 1) { ctx.ellipse(0, -655, 140, 85, 0, Math.PI, 0); ctx.rect(-150, -665, 300, 30); ctx.rect(-40, -670, 220, 24) } // cap
    else { ctx.ellipse(0, -640, 128, 110, 0, Math.PI, 0); ctx.arc(0, -760, 62, 0, Math.PI * 2) } // bun
    ctx.fill()
    ctx.shadowBlur = 0
    // shades
    ctx.fillStyle = p.acc === '#111' ? '#111' : '#0a0a0a'
    ctx.beginPath(); ctx.rect(-112, -590, 100, 54); ctx.rect(12, -590, 100, 54); ctx.fill()
    ctx.fillRect(-20, -580, 40, 10)
    ctx.fillStyle = p.acc === '#111' ? 'rgba(255,255,255,.55)' : p.acc
    ctx.fillRect(-92, -578, 34, 7); ctx.fillRect(32, -578, 34, 7)
    // collar detail
    ctx.strokeStyle = p.rim; ctx.globalAlpha = 0.35; ctx.lineWidth = 6
    ctx.beginPath(); ctx.moveTo(-60, -340); ctx.lineTo(0, -220); ctx.lineTo(60, -340); ctx.stroke()
    ctx.restore()
  }
  if (group) {
    figure(W * 0.22, H + 20, 0.72, variant + 1)
    figure(W * 0.78, H + 20, 0.74, variant + 2)
    figure(W * 0.5, H + 40, 0.86, variant)
  } else figure(W * 0.5, H + 40, 1.05, variant)
  sampleCache.set(key, c)
  return c
}

let noiseTile: HTMLCanvasElement | null = null
function noise() {
  if (noiseTile) return noiseTile
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')!
  const d = ctx.createImageData(256, 256)
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 255
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v
    d.data[i + 3] = 255
  }
  ctx.putImageData(d, 0, 0)
  noiseTile = c
  return c
}

/** Draw a photo (cover-fit with user offset/zoom) into a logical box. */
function photo(ctx: Ctx, src: CanvasImageSource, box: { x: number; y: number; w: number; h: number }, data: FrameData, scale: number, warm = false): PhotoBox {
  const { w: iw, h: ih } = srcSize(src)
  const s = Math.max(box.w / iw, box.h / ih) * Math.max(1, data.zoom)
  const dw = iw * s, dh = ih * s
  const dx = (box.w - dw) / 2 + data.offsetX * ((dw - box.w) / 2)
  const dy = (box.h - dh) / 2 + data.offsetY * ((dh - box.h) / 2)
  const pw = Math.max(1, Math.round(box.w * scale)), ph = Math.max(1, Math.round(box.h * scale))
  const off = document.createElement('canvas')
  off.width = pw; off.height = ph
  const o = off.getContext('2d')!
  o.imageSmoothingEnabled = true
  o.imageSmoothingQuality = 'high'
  o.drawImage(src, dx * scale, dy * scale, dw * scale, dh * scale)
  if (data.bw || warm) {
    const img = o.getImageData(0, 0, pw, ph)
    const px = img.data
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], g = px[i + 1], b = px[i + 2]
      if (data.bw) {
        let l = 0.299 * r + 0.587 * g + 0.114 * b
        l = (l - 128) * 1.18 + 128 // editorial contrast punch
        l = l < 0 ? 0 : l > 255 ? 255 : l
        px[i] = px[i + 1] = px[i + 2] = l
      } else {
        // soft vintage warmth + lifted blacks
        px[i] = Math.min(255, r * 0.94 + 22)
        px[i + 1] = Math.min(255, g * 0.92 + 16)
        px[i + 2] = Math.min(255, b * 0.84 + 14)
      }
    }
    o.putImageData(img, 0, 0)
  }
  ctx.drawImage(off, box.x, box.y, box.w, box.h)
  return { ...box, dw, dh }
}

function grainPass(ctx: Ctx, w: number, h: number, strength = 0.22) {
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  const pat = ctx.createPattern(noise(), 'repeat')
  if (pat) {
    ctx.globalCompositeOperation = 'overlay'
    ctx.globalAlpha = strength
    ctx.fillStyle = pat
    ctx.fillRect(0, 0, w, h)
  }
  ctx.restore()
}

function vgrad(ctx: Ctx, y0: number, y1: number, stops: [number, string][]) {
  const g = ctx.createLinearGradient(0, y0, 0, y1)
  stops.forEach(([o, c]) => g.addColorStop(o, c))
  return g
}

const editionLabel = (e: string) => {
  const t = e.trim()
  if (!t) return ''
  return /^\d+$/.test(t) ? `NO. ${t.padStart(3, '0')}` : t.toUpperCase()
}
const up = (s: string) => s.trim().toUpperCase()

/* ---------------- templates ---------------- */
type Tpl = (ctx: Ctx, W: number, H: number, d: FrameData, src: CanvasImageSource, scale: number) => PhotoBox

const tMemory: Tpl = (ctx, W, H, d, src, scale) => {
  ctx.fillStyle = '#141210'; ctx.fillRect(0, 0, W, H)
  // subtle spotlight
  const rg = ctx.createRadialGradient(W / 2, H * 0.5, 50, W / 2, H * 0.5, H * 0.7)
  rg.addColorStop(0, 'rgba(235,195,70,.10)'); rg.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H)

  const m = 64
  const top = H * (H > 1500 ? 0.13 : 0.11)
  const bottom = H * 0.1
  // headline
  ctx.fillStyle = CREAM; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
  const head = fitBlock(ctx, up(d.headline), anton, W - m * 2, H > 1500 ? 96 : 66, 2, 30)
  ctx.font = anton(head.size)
  const lh = head.size * 0.98
  const headTotal = lh * head.lines.length
  let hy = Math.max(m * 0.8, (top - headTotal) / 2 + 10) + capH(ctx, head.size)
  head.lines.forEach((l, i) => ctx.fillText(l, W / 2, hy + i * lh))
  hy += (head.lines.length - 1) * lh
  // card
  const avail = H - Math.max(top, hy + 30) - bottom
  const cw = Math.min(W * 0.8, (avail * 0.9) / 1.21)
  const ch = cw * 1.21
  const cx = W / 2, cy = Math.max(top, hy + 30) + avail / 2
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(-0.04)
  ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18
  ctx.fillStyle = '#F8F4EA'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch)
  ctx.shadowColor = 'transparent'
  const pm = cw * 0.055
  const pb = { x: -cw / 2 + pm, y: -ch / 2 + pm, w: cw - pm * 2, h: cw - pm * 2 }
  ctx.fillStyle = '#222'; ctx.fillRect(pb.x, pb.y, pb.w, pb.h)
  const box = photo(ctx, src, pb, d, scale, !d.bw)
  // inner vignette
  const vg = ctx.createRadialGradient(pb.x + pb.w / 2, pb.y + pb.h / 2, pb.w * 0.3, pb.x + pb.w / 2, pb.y + pb.h / 2, pb.w * 0.75)
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)')
  ctx.fillStyle = vg; ctx.fillRect(pb.x, pb.y, pb.w, pb.h)
  // film date stamp
  const stamp = d.date.trim() ? `'${d.date.replace(/\./g, ' ').trim()}` : ''
  if (stamp) {
    ctx.font = mono(Math.round(cw * 0.042), 700)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#FF9A3C'; ctx.shadowColor = 'rgba(255,120,30,.9)'; ctx.shadowBlur = 12
    ctx.fillText(stamp, pb.x + pb.w - cw * 0.04, pb.y + pb.h - cw * 0.04)
    ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'
  }
  // card bottom
  const by = pb.y + pb.h
  const bh = ch / 2 - by
  ctx.fillStyle = INK; ctx.textAlign = 'left'
  const nameSize = fit(ctx, up(d.name) || 'MAIN CHARACTER', anton, cw * 0.6, cw * 0.085)
  ctx.fillText(up(d.name) || 'MAIN CHARACTER', pb.x, by + bh * 0.48)
  ctx.font = mono(Math.round(cw * 0.03), 400, true)
  ctx.fillStyle = '#3a352d'
  const cap = wrap(ctx, d.caption.trim(), cw * 0.62, 2)
  cap.forEach((l, i) => ctx.fillText(l, pb.x, by + bh * 0.48 + nameSize * 0.2 + cw * 0.045 * (i + 1)))
  ctx.textAlign = 'right'
  ctx.font = mono(Math.round(cw * 0.026), 700); ctx.fillStyle = INK
  const ed = editionLabel(d.edition)
  if (ed) ctx.fillText(ed, pb.x + pb.w, by + bh * 0.48)
  ctx.font = mono(Math.round(cw * 0.022)); ctx.fillStyle = '#6b6457'
  ctx.fillText(up(d.event), pb.x + pb.w, by + bh * 0.48 + cw * 0.04)
  // tiny F. mark
  ctx.restore()
  // footer
  const ls = H > 1500 ? 46 : 34
  const lw = logoWidth(ctx, ls)
  logo(ctx, W / 2 - lw / 2, H - bottom / 2 - ls * 0.7, ls)
  ctx.font = mono(18); ctx.fillStyle = 'rgba(245,240,230,.6)'; ctx.textAlign = 'center'
  tracked(ctx, [up(d.event), d.date.trim()].filter(Boolean).join('  ·  '), W / 2, H - bottom / 2 - ls * 0.95, 3, 'center')
  return { ...box }
}

const tIcon: Tpl = (ctx, W, H, d, src, scale) => {
  const box = photo(ctx, src, { x: 0, y: 0, w: W, h: H }, d, scale)
  ctx.fillStyle = vgrad(ctx, 0, H * 0.3, [[0, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(0, 0, W, H * 0.3)
  ctx.fillStyle = vgrad(ctx, H * 0.5, H, [[0, 'rgba(0,0,0,0)'], [0.55, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,.85)']]); ctx.fillRect(0, H * 0.5, W, H * 0.5)

  const m = 56
  const story = H > 1500
  // issue line
  ctx.textBaseline = 'alphabetic'
  ctx.font = mono(20, 700); ctx.fillStyle = CREAM
  tracked(ctx, up(d.event) || 'FRAME. MAGAZINE', m, m + 18, 3)
  const ed = editionLabel(d.edition)
  tracked(ctx, [ed, d.date.trim()].filter(Boolean).join('  /  '), W - m, m + 18, 3, 'right')
  // masthead
  const mast = 'FRAME'
  let ms = 400
  ctx.font = anton(ms)
  const full = ctx.measureText(mast + '.').width
  ms = Math.floor((ms * (W - m * 2)) / full)
  ctx.font = anton(ms)
  const mh = capH(ctx, ms)
  const my = m + 44 + mh
  ctx.textAlign = 'left'
  ctx.fillStyle = CREAM
  ctx.fillText(mast, m, my)
  ctx.fillStyle = GOLD
  ctx.fillText('.', m + ctx.measureText(mast).width, my)
  // strap
  ctx.font = mono(19, 700); ctx.fillStyle = CREAM
  tracked(ctx, 'THE MAIN CHARACTER ISSUE', m, my + 40, 4)
  tracked(ctx, 'DIGITAL EDITION', W - m, my + 40, 4, 'right')

  // side cover lines
  const lines = ['TOO ICONIC FOR THE CAMERA ROLL', 'YOUR OUTFIT DESERVES A BUDGET', 'WE FRAME PEOPLE. LEGALLY.'].filter((l) => !up(d.headline).startsWith(l.slice(0, 12)))
  let sy = my + (story ? 170 : 110)
  ctx.textAlign = 'left'
  lines.slice(0, story ? 3 : H < 1200 ? 0 : 2).forEach((l, i) => {
    ctx.fillStyle = GOLD; ctx.fillRect(m, sy - 30, 8, 52)
    ctx.font = anton(story ? 40 : 32); ctx.fillStyle = CREAM
    const ws = wrap(ctx, l, W * 0.36)
    ws.forEach((w, j) => ctx.fillText(w, m + 24, sy + j * (story ? 40 : 32)))
    sy += ws.length * (story ? 40 : 32) + (story ? 44 : 30)
    if (i === 0) {
      ctx.font = mono(16); ctx.fillStyle = 'rgba(245,240,230,.8)'
      tracked(ctx, 'P. 24', m + 24, sy - (story ? 30 : 20), 2)
    }
  })

  // bottom block (bottom-up)
  let y = H - m
  // barcode
  const bcW = 150, bcH = 74
  ctx.fillStyle = '#fff'; ctx.fillRect(W - m - bcW, y - bcH, bcW, bcH)
  ctx.fillStyle = INK
  let bx = W - m - bcW + 10
  let seed = 7
  while (bx < W - m - 12) { seed = (seed * 9301 + 49297) % 233280; const bw = 1.5 + (seed / 233280) * 5; ctx.fillRect(bx, y - bcH + 8, bw, bcH - 28); bx += bw + 2 + ((seed >> 3) % 4) }
  ctx.font = mono(12, 700); ctx.textAlign = 'center'
  ctx.fillText('0 28112 6' + (d.edition.replace(/\D/g, '') || '1').padStart(3, '0'), W - m - bcW / 2, y - 8)
  // caption
  ctx.textAlign = 'left'
  ctx.font = mono(story ? 24 : 21, 400, true); ctx.fillStyle = CREAM
  const cap = wrap(ctx, d.caption.trim(), W - m * 2 - bcW - 40, 2)
  cap.slice().reverse().forEach((l, i) => ctx.fillText(l, m, y - 6 - i * (story ? 32 : 28)))
  y -= Math.max(bcH, cap.length * (story ? 32 : 28)) + (story ? 34 : 24)
  // name
  const name = up(d.name) || 'MAIN CHARACTER'
  const ns = fit(ctx, name, anton, W - m * 2, story ? 230 : 180, 60)
  ctx.fillStyle = CREAM
  ctx.fillText(name, m - ns * 0.02, y)
  y -= capH(ctx, ns) + (story ? 30 : 22)
  // headline
  const head = fitBlock(ctx, up(d.headline), anton, W * 0.8, story ? 92 : 72, 2, 34)
  ctx.font = anton(head.size); ctx.fillStyle = GOLD
  head.lines.slice().reverse().forEach((l, i) => ctx.fillText(l, m, y - i * head.size * 0.98))
  y -= head.lines.length * head.size * 0.98 + 10
  // exclusive tag
  ctx.font = mono(17, 700)
  const tag = 'EXCLUSIVE'
  const tw = trackedWidth(ctx, tag, 3) + 24
  ctx.fillStyle = CREAM; ctx.fillRect(m, y - 30, tw, 34)
  ctx.fillStyle = INK; tracked(ctx, tag, m + 12, y - 7, 3)
  return box
}

const tMain: Tpl = (ctx, W, H, d, src, scale) => {
  ctx.fillStyle = '#0B0B0B'; ctx.fillRect(0, 0, W, H)
  const story = H > 1500, square = H < 1200
  const m = 60
  // top credits
  ctx.textBaseline = 'alphabetic'; ctx.fillStyle = 'rgba(245,240,230,.75)'
  ctx.font = mono(story ? 22 : 18, 700)
  tracked(ctx, 'A FRAME. PRODUCTION', W / 2, m + 10, 6, 'center')
  const pTop = m + (story ? 50 : 34)
  const pH = H * (story ? 0.6 : square ? 0.5 : 0.56)
  const box = photo(ctx, src, { x: 0, y: pTop, w: W, h: pH }, d, scale)
  ctx.fillStyle = vgrad(ctx, pTop, pTop + 120, [[0, 'rgba(11,11,11,1)'], [1, 'rgba(11,11,11,0)']]); ctx.fillRect(0, pTop, W, 120)
  ctx.fillStyle = vgrad(ctx, pTop + pH * 0.55, pTop + pH, [[0, 'rgba(11,11,11,0)'], [1, 'rgba(11,11,11,1)']]); ctx.fillRect(0, pTop + pH * 0.55, W, pH * 0.45 + 2)
  // letterbox lines
  ctx.fillStyle = GOLD; ctx.fillRect(W / 2 - 40, pTop + 18, 80, 4)

  // title
  let y = pTop + pH - (story ? 30 : 10)
  const name = up(d.name) || 'MAIN CHARACTER'
  const ns = fit(ctx, name, anton, W - m * 2, story ? 250 : square ? 150 : 200, 50)
  ctx.textAlign = 'center'; ctx.fillStyle = CREAM
  ctx.fillText(name, W / 2, y)
  y += story ? 80 : 60
  // headline
  const head = fitBlock(ctx, up(d.headline), anton, W - m * 2.4, story ? 64 : 48, 2, 26)
  ctx.font = anton(head.size); ctx.fillStyle = GOLD
  head.lines.forEach((l, i) => ctx.fillText(l, W / 2, y + i * head.size))
  y += head.lines.length * head.size + (story ? 24 : 12)
  ctx.font = mono(story ? 24 : 20, 400, true); ctx.fillStyle = 'rgba(245,240,230,.8)'
  const cap = wrap(ctx, d.caption.trim(), W - m * 3, 1)
  if (cap[0]) ctx.fillText(cap[0], W / 2, y)

  // billing block
  const by = H - m - (story ? 150 : square ? 74 : 110)
  if (!square || ns) {
    ctx.fillStyle = 'rgba(245,240,230,.45)'
    const bill = `FRAME. PICTURES PRESENTS  A ${name} PRODUCTION  "${name}"  STYLED BY THEMSELVES  DIRECTED BY THE VIBE  CINEMATOGRAPHY BY FRAME.  ${up(d.event)}  EXECUTIVE PRODUCER GOOD LIGHTING  ${editionLabel(d.edition)}`
    const bs = story ? 26 : 21
    ctx.font = anton(bs)
    const bl = wrap(ctx, bill, W - m * 2.2, square ? 2 : 3)
    bl.forEach((l, i) => ctx.fillText(l, W / 2, by + i * bs * 1.05))
  }
  // date line
  ctx.fillStyle = GOLD; ctx.font = anton(story ? 46 : 36)
  const dl = [d.date.trim() ? `${d.date.trim()}` : '', 'ONE NIGHT ONLY'].filter(Boolean).join('  ·  ')
  ctx.fillText(dl, W / 2, H - m - (story ? 10 : 2))
  // corner logo
  const ls = story ? 30 : 24
  logo(ctx, m - 10, H - m - ls * 1.3 - (story ? 10 : 2), ls, CREAM, GOLD, false)
  ctx.font = mono(story ? 18 : 15, 700); ctx.fillStyle = 'rgba(245,240,230,.6)'
  tracked(ctx, 'NOT IN CINEMAS', W - m, H - m - (story ? 18 : 10), 2, 'right')
  return box
}

const tOriginal: Tpl = (ctx, W, H, d, src, scale) => {
  ctx.fillStyle = CREAM; ctx.fillRect(0, 0, W, H)
  const story = H > 1500, square = H < 1200
  const m = story ? 80 : 68
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = INK; ctx.font = mono(20, 700)
  tracked(ctx, 'FRAME. / THE ORIGINAL', m, m + 10, 3)
  tracked(ctx, editionLabel(d.edition) || '—', W - m, m + 10, 3, 'right')
  ctx.fillRect(m, m + 30, W - m * 2, 2)
  const pY = m + 70
  const bottomH = story ? 420 : square ? 250 : 320
  const pb = { x: m, y: pY, w: W - m * 2, h: H - pY - bottomH }
  ctx.fillStyle = '#ddd5c4'; ctx.fillRect(pb.x, pb.y, pb.w, pb.h)
  const box = photo(ctx, src, pb, d, scale)
  corners(ctx, pb.x - 22, pb.y - 22, pb.w + 44, pb.h + 44, story ? 80 : 64, 9)
  // bottom
  let y = pb.y + pb.h + (story ? 150 : square ? 110 : 130)
  const name = up(d.name) || 'MAIN CHARACTER'
  ctx.fillStyle = INK; ctx.textAlign = 'left'
  fit(ctx, name, anton, W * 0.58, story ? 160 : square ? 100 : 130, 40)
  ctx.fillText(name, m - 4, y)
  // right column
  const rx = W * 0.66
  ctx.font = mono(story ? 20 : 17, 700)
  const hl = wrap(ctx, up(d.headline), W - m - rx, 3)
  hl.forEach((l, i) => ctx.fillText(l, rx, y - (story ? 110 : 80) + i * (story ? 28 : 23)))
  ctx.font = mono(story ? 20 : 16, 400, true); ctx.fillStyle = '#4b463d'
  const cap = wrap(ctx, d.caption.trim(), W - m - rx, 2)
  cap.forEach((l, i) => ctx.fillText(l, rx, y - (story ? 110 : 80) + hl.length * (story ? 28 : 23) + 10 + i * (story ? 26 : 21)))
  // footer
  y = H - m + 6
  ctx.fillStyle = INK; ctx.fillRect(m, y - (story ? 52 : 44), W - m * 2, 2)
  ctx.font = mono(18, 700)
  tracked(ctx, [up(d.event), d.date.trim()].filter(Boolean).join('  ·  '), m, y - 4, 3)
  const ls = story ? 30 : 24
  const lw = logoWidth(ctx, ls)
  logo(ctx, W - m - lw + ls * 0.32, y - ls * 1.12, ls, INK, '#c99a14', false)
  return box
}

const tCrew: Tpl = (ctx, W, H, d, src, scale) => {
  ctx.fillStyle = GOLD; ctx.fillRect(0, 0, W, H)
  const story = H > 1500, square = H < 1200
  const m = story ? 64 : 54
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'
  // header
  ctx.fillStyle = INK; ctx.font = mono(19, 700)
  tracked(ctx, editionLabel(d.edition) || 'NO. 001', m, m + 8, 3)
  tracked(ctx, d.date.trim() ? `EST. ${d.date.trim()}` : 'FRAME.', W - m, m + 8, 3, 'right')
  let s = 400
  ctx.font = anton(s)
  s = Math.floor((s * (W - m * 2)) / ctx.measureText('THE CREW.').width)
  s = Math.min(s, story ? 999 : square ? 150 : 200)
  ctx.font = anton(s)
  const tY = m + 34 + capH(ctx, s)
  const tw = ctx.measureText('THE CREW.').width
  ctx.fillText('THE CREW', (W - tw) / 2, tY)
  ctx.fillStyle = CREAM
  ctx.fillText('.', (W - tw) / 2 + ctx.measureText('THE CREW').width, tY)
  // photo
  const pY = tY + (story ? 46 : 30)
  ctx.font = mono(story ? 20 : 17, 700)
  const names = up(d.name) ? `STARRING: ${up(d.name)}` : 'STARRING: THE WHOLE CREW'
  const nl = wrap(ctx, names, W - m * 2, 2)
  const head = fitBlock(ctx, up(d.headline), anton, W - m * 2, story ? 120 : square ? 60 : 90, 2, 30)
  const footH = story ? 50 : 42
  const bottomH = 10 + (story ? 30 : 22) + nl.length * (story ? 30 : 24) + (story ? 18 : 12) + head.lines.length * head.size * 0.96 + footH + (story ? 40 : 26) + m - 4
  const pb = { x: m, y: pY, w: W - m * 2, h: H - pY - bottomH }
  ctx.fillStyle = INK; ctx.fillRect(pb.x - 10, pb.y - 10, pb.w + 20, pb.h + 20)
  const box = photo(ctx, src, pb, d, scale)
  // sticker
  const r = story ? 118 : square ? 82 : 100
  const sx = W - m - r * 0.55, sy = pb.y + r * 0.6
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(0.22)
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r - 12, 0, Math.PI * 2); ctx.stroke()
  ctx.fillStyle = GOLD; ctx.textAlign = 'center'
  const st = ['MAIN', 'CHARACTERS', 'DETECTED']
  ctx.font = anton(r * 0.3)
  st.forEach((l, i) => ctx.fillText(l, 0, -r * 0.18 + i * r * 0.3))
  ctx.restore()
  // bottom
  ctx.textAlign = 'left'; ctx.fillStyle = INK
  let y = pb.y + pb.h + 10 + (story ? 30 : 22)
  ctx.font = mono(story ? 20 : 17, 700)
  nl.forEach((l) => { y += story ? 30 : 24; ctx.fillText(l, m, y) })
  y += story ? 18 : 12
  ctx.font = anton(head.size)
  head.lines.forEach((l) => { y += head.size * 0.96; ctx.fillText(l, m - 3, y) })
  // footer
  const fy = H - m + 4
  ctx.fillRect(m, fy - footH, W - m * 2, 3)
  ctx.font = mono(story ? 20 : 16, 400, true)
  const cap = wrap(ctx, d.caption.trim(), W * 0.55, 1)
  if (cap[0]) ctx.fillText(cap[0], m, fy - 4)
  ctx.font = mono(story ? 18 : 15, 700)
  tracked(ctx, up(d.event), W - m, fy - 4, 2, 'right')
  return box
}

const tWanted: Tpl = (ctx, W, H, d, src, scale) => {
  ctx.fillStyle = '#EFE7D6'; ctx.fillRect(0, 0, W, H)
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.8)
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(90,60,20,.22)')
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H)
  const story = H > 1500, square = H < 1200
  const m = story ? 64 : 52
  ctx.textBaseline = 'alphabetic'
  // WANTED
  let s = 500
  ctx.font = anton(s)
  s = Math.floor((s * (W - m * 2)) / ctx.measureText('WANTED').width)
  s = Math.min(s, square ? 170 : story ? 999 : 230)
  ctx.font = anton(s); ctx.fillStyle = INK; ctx.textAlign = 'center'
  const wy = m + capH(ctx, s)
  ctx.fillText('WANTED', W / 2, wy)
  // band
  const bandY = wy + (story ? 28 : 18), bandH = story ? 96 : square ? 64 : 78
  ctx.fillStyle = INK; ctx.fillRect(0, bandY, W, bandH)
  ctx.fillStyle = GOLD; ctx.font = anton(bandH * 0.68)
  tracked(ctx, 'TOO ICONIC', W / 2, bandY + bandH * 0.78, bandH * 0.08, 'center')
  // photo
  const pY = bandY + bandH + (story ? 50 : 30)
  const bottomH = story ? 430 : square ? 210 : 300
  const pw = square ? W * 0.56 : W - m * 2.6
  const pb = { x: (W - pw) / 2, y: pY, w: pw, h: H - pY - bottomH }
  ctx.fillStyle = INK; ctx.fillRect(pb.x - 12, pb.y - 12, pb.w + 24, pb.h + 24)
  const box = photo(ctx, src, pb, d, scale)
  // tape
  const tape = (x: number, y: number, rot: number) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot)
    ctx.fillStyle = 'rgba(235,195,70,.82)'; ctx.fillRect(-80, -20, 160, 40)
    ctx.restore()
  }
  const ty = pb.y + (square ? 34 : 6)
  tape(pb.x + 10, ty, -0.6); tape(pb.x + pb.w - 10, ty, 0.6)
  // side text for square
  if (square) {
    ctx.save(); ctx.fillStyle = INK; ctx.font = mono(15, 700)
    ctx.translate(m + 6, pb.y + pb.h); ctx.rotate(-Math.PI / 2)
    tracked(ctx, 'FOR CRIMES AGAINST THE CAMERA ROLL', 0, 0, 3)
    ctx.restore()
    ctx.save(); ctx.fillStyle = INK; ctx.font = mono(15, 700)
    ctx.translate(W - m - 6, pb.y); ctx.rotate(Math.PI / 2)
    tracked(ctx, [up(d.event), d.date.trim()].filter(Boolean).join(' · '), 0, 0, 3)
    ctx.restore()
  }
  // name
  let y = pb.y + pb.h + 12
  const name = up(d.name) || 'MAIN CHARACTER'
  ctx.fillStyle = INK; ctx.textAlign = 'center'
  const ns = fit(ctx, name, anton, W - m * 2, story ? 190 : square ? 92 : 130, 40)
  y += capH(ctx, ns) + (story ? 40 : 24)
  ctx.fillText(name, W / 2, y)
  ctx.font = mono(story ? 24 : 18, 700)
  const hl = wrap(ctx, up(d.headline), W - m * 2, 2)
  hl.forEach((l) => { y += story ? 38 : 28; ctx.fillText(l, W / 2, y) })
  if (!square) {
    ctx.font = mono(story ? 20 : 16, 400, true); ctx.fillStyle = '#4a4134'
    const cap = wrap(ctx, d.caption.trim(), W - m * 3, 1)
    if (cap[0]) { y += story ? 34 : 26; ctx.fillText(cap[0], W / 2, y) }
  }
  // footer
  const fy = H - m
  ctx.fillStyle = INK
  ctx.font = anton(story ? 40 : 30); ctx.textAlign = 'left'
  if (!square) ctx.fillText('REWARD: ETERNAL GLORY', m, fy)
  ctx.font = mono(story ? 18 : 15, 700); ctx.textAlign = 'right'
  ctx.fillText(editionLabel(d.edition) || '', W - m, fy - (story ? 22 : 18))
  ctx.font = mono(story ? 16 : 13)
  ctx.fillText(square ? 'FRAME.' : [up(d.event), d.date.trim()].filter(Boolean).join(' · '), W - m, fy)
  return box
}

const TEMPLATE_FNS: Record<TemplateId, Tpl> = {
  memory: tMemory,
  icon: tIcon,
  main: tMain,
  original: tOriginal,
  crew: tCrew,
  wanted: tWanted,
}

/** Render a frame onto `canvas`. `scale` = output pixels per logical unit (1 = full 1080 export). */
export function renderFrame(canvas: HTMLCanvasElement, data: FrameData, src: CanvasImageSource | null, scale = 1): PhotoBox {
  const f = FORMATS[data.format]
  const pw = Math.round(f.w * scale), ph = Math.round(f.h * scale)
  if (canvas.width !== pw) canvas.width = pw
  if (canvas.height !== ph) canvas.height = ph
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  ctx.shadowColor = 'transparent'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  const source = src ?? samplePortrait(data.sample ?? 0, data.template === 'crew')
  const box = TEMPLATE_FNS[data.template](ctx, f.w, f.h, data, source, scale)
  if (data.grain) grainPass(ctx, pw, ph)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  return box
}

/** Load a user-selected file into a size-capped canvas (keeps memory low on iPhone). */
export async function loadPhoto(file: File, maxSide = 2600): Promise<HTMLCanvasElement> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    await new Promise<void>((res, rej) => {
      img.onload = () => res()
      img.onerror = () => rej(new Error('This image format could not be opened. Try a JPEG or PNG.'))
      img.src = url
    })
    const iw = img.naturalWidth, ih = img.naturalHeight
    const k = Math.min(1, maxSide / Math.max(iw, ih))
    const c = document.createElement('canvas')
    c.width = Math.round(iw * k); c.height = Math.round(ih * k)
    const ctx = c.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, c.width, c.height)
    return c
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((res, rej) => {
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('Export failed'))), 'image/png')
  })
}
