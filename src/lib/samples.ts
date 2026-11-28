import { useEffect, useState } from 'react'
import { useShowcase } from './store'
import type { FrameData } from './render'
import type { TemplateId } from './products'
import { templateById } from './products'

export function sampleData(template: TemplateId, sample = 0, over: Partial<FrameData> = {}): FrameData {
  const t = templateById(template)
  const names = ['LAYLA', 'OMAR', 'NOOR', 'ZAYN', 'MAYA', 'KARIM']
  return {
    template,
    format: 'portrait',
    name: template === 'crew' ? 'NOOR, ZAYN & MAYA' : names[sample % names.length],
    headline: t.defaults.headline,
    caption: t.defaults.caption,
    event: 'THE COOKOUT EDITION',
    date: '28.11.26',
    edition: String(sample + 1),
    offsetX: 0,
    offsetY: 0,
    zoom: 1,
    bw: false,
    grain: true,
    sample,
    ...over,
  }
}

/** Operator-provided showcase photos (with consent), loaded as images. */
export function useShowcaseImages() {
  const urls = useShowcase()
  const [imgs, setImgs] = useState<HTMLImageElement[]>([])
  useEffect(() => {
    let alive = true
    Promise.all(
      urls.map(
        (u) =>
          new Promise<HTMLImageElement | null>((res) => {
            const i = new Image()
            i.onload = () => res(i)
            i.onerror = () => res(null)
            i.src = u
          }),
      ),
    ).then((list) => alive && setImgs(list.filter(Boolean) as HTMLImageElement[]))
    return () => { alive = false }
  }, [urls])
  return imgs
}
