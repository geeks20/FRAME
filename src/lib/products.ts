export type ProductId = 'memory' | 'icon' | 'crew'

export interface Product {
  id: ProductId
  name: string
  price: number
  blurb: string
  includes: string[]
  template: TemplateId
}

export type TemplateId = 'memory' | 'icon' | 'main' | 'original' | 'crew' | 'wanted'

export const PRODUCTS: Product[] = [
  {
    id: 'memory',
    name: 'THE MEMORY.',
    price: 15,
    blurb: 'One personalised digital Polaroid with vintage borders, event date and a custom caption.',
    includes: ['1 digital Polaroid', 'Event date stamp', 'Custom caption', 'Delivered as hi-res PNG'],
    template: 'memory',
  },
  {
    id: 'icon',
    name: 'THE ICON.',
    price: 25,
    blurb: "A personalised fashion magazine cover featuring your portrait, your name and editorial headlines.",
    includes: ['1 magazine cover', 'Your name on the masthead line', 'Editorial cover lines', 'Story, portrait or square'],
    template: 'icon',
  },
  {
    id: 'crew',
    name: 'THE CREW.',
    price: 50,
    blurb: 'One personalised group poster plus up to three individual digital frames.',
    includes: ['1 group poster', 'Up to 3 individual frames', 'Any frame style', 'Delivered as hi-res PNGs'],
    template: 'crew',
  },
]

export const productById = (id: string) => PRODUCTS.find((p) => p.id === id)

export interface TemplateMeta {
  id: TemplateId
  name: string
  kicker: string
  product: ProductId
  defaults: { headline: string; caption: string }
}

export const TEMPLATES: TemplateMeta[] = [
  { id: 'memory', name: 'THE MEMORY', kicker: 'Vintage Polaroid', product: 'memory', defaults: { headline: 'PROOF YOU ACTUALLY WENT OUTSIDE.', caption: 'best night of the year, obviously' } },
  { id: 'icon', name: 'THE ICON', kicker: 'Fashion magazine cover', product: 'icon', defaults: { headline: 'MAIN CHARACTER DETECTED.', caption: 'Inside: the outfit, the attitude, the legend' } },
  { id: 'main', name: 'MAIN CHARACTER', kicker: 'Cinematic movie poster', product: 'icon', defaults: { headline: 'NOT FAMOUS YET? WE CAN FIX THAT.', caption: 'One night. One outfit. One legend.' } },
  { id: 'original', name: 'THE ORIGINAL', kicker: 'Minimal editorial portrait', product: 'memory', defaults: { headline: 'TOO ICONIC FOR THE CAMERA ROLL.', caption: 'Portrait study, shot live' } },
  { id: 'crew', name: 'THE CREW', kicker: 'Group poster', product: 'crew', defaults: { headline: 'MAIN CHARACTERS. PLURAL.', caption: 'Came together. Left iconic.' } },
  { id: 'wanted', name: 'WANTED: TOO ICONIC', kicker: 'Streetwear poster', product: 'icon', defaults: { headline: 'YOUR OUTFIT DESERVES A BUDGET.', caption: 'Last seen looking unreasonably good' } },
]

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]

export const PRESET_HEADLINES = [
  'MAIN CHARACTER DETECTED.',
  'TOO ICONIC FOR THE CAMERA ROLL.',
  'YOUR OUTFIT DESERVES A BUDGET.',
  'PROOF YOU ACTUALLY WENT OUTSIDE.',
  'NOT FAMOUS YET? WE CAN FIX THAT.',
  'WE FRAME PEOPLE. LEGALLY.',
  'THE MOMENT. THE MYTH. THE FIT.',
  'CERTIFIED HEADLINER.',
  'SERVED. NO NOTES.',
  'ICONIC BEHAVIOUR ONLY.',
]

export const PRESET_CAPTIONS = [
  'best night of the year, obviously',
  'Last seen looking unreasonably good',
  'Came for the food. Left a legend.',
  'Exclusive: the outfit speaks',
  'No filter. Just facts.',
  'Shot live. Framed forever.',
]

export const STATEMENTS = [
  'TOO ICONIC FOR THE CAMERA ROLL.',
  'MAIN CHARACTER DETECTED.',
  'YOUR OUTFIT DESERVES A BUDGET.',
  'PROOF YOU ACTUALLY WENT OUTSIDE.',
  'WE FRAME PEOPLE. LEGALLY.',
  'NOT FAMOUS YET? WE CAN FIX THAT.',
]
