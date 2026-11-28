import { useCallback, useEffect, useState } from 'react'
import type { ProductId } from './products'

// Everything here lives in this device's localStorage only. No customer photos are stored.

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}
const readArr = <T,>(key: string): T[] => {
  try {
    const raw = localStorage.getItem(key)
    const v = raw ? JSON.parse(raw) : []
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    window.dispatchEvent(new CustomEvent('frame-store', { detail: key }))
  } catch (e) {
    alert('Could not save on this device (storage full or private mode).')
    console.warn(e)
  }
}

function useStored<T>(key: string, load: () => T) {
  const [value, setValue] = useState<T>(load)
  useEffect(() => {
    const onChange = (e: Event) => {
      const k = (e as CustomEvent).detail ?? (e as StorageEvent).key
      if (k === key) setValue(load())
    }
    window.addEventListener('frame-store', onChange)
    window.addEventListener('storage', onChange)
    return () => {
      window.removeEventListener('frame-store', onChange)
      window.removeEventListener('storage', onChange)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return value
}

/* ---------- settings ---------- */
export interface Settings {
  ziina: Record<ProductId, string>
  manualPayment: string
  feePercent: number
  feeFixed: number
  eventName: string
  eventDate: string
  pin: string
  nextEdition: number
}
const SETTINGS_KEY = 'frame.settings.v1'
export const DEFAULT_SETTINGS: Settings = {
  ziina: { memory: '', icon: '', crew: '' },
  manualPayment: 'Pay the FRAME. team directly (cash or bank transfer). Your frame is delivered once payment is confirmed.',
  feePercent: 0,
  feeFixed: 0,
  eventName: 'THE COOKOUT EDITION',
  eventDate: '28.11.26',
  pin: '',
  nextEdition: 1,
}
export const loadSettings = (): Settings => {
  const s = read(SETTINGS_KEY, DEFAULT_SETTINGS)
  return { ...s, ziina: { ...DEFAULT_SETTINGS.ziina, ...s.ziina } }
}
export const saveSettings = (s: Settings) => write(SETTINGS_KEY, s)
export const useSettings = () => useStored(SETTINGS_KEY, loadSettings)

/* ---------- orders ---------- */
export type PayStatus = 'unpaid' | 'paid' | 'refunded'
export type DeliveryStatus = 'pending' | 'delivered'
export interface Order {
  id: string
  createdAt: string
  nickname: string
  product: ProductId
  price: number
  payment: PayStatus
  paymentMethod: 'ziina' | 'manual' | ''
  paidAt?: string
  delivery: DeliveryStatus
  deliveredAt?: string
  notes: string
}
const ORDERS_KEY = 'frame.orders.v1'
export const loadOrders = () => readArr<Order>(ORDERS_KEY)
export const useOrders = () => useStored(ORDERS_KEY, loadOrders)
export const saveOrders = (o: Order[]) => write(ORDERS_KEY, o)

export const newId = () => {
  const n = loadOrders().length + 1
  return `F${String(n).padStart(3, '0')}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}
export function createOrder(partial: Partial<Order> & { product: ProductId; price: number }): Order {
  const order: Order = {
    id: newId(),
    createdAt: new Date().toISOString(),
    nickname: '',
    payment: 'unpaid',
    paymentMethod: '',
    delivery: 'pending',
    notes: '',
    ...partial,
  }
  saveOrders([order, ...loadOrders()])
  return order
}
export function updateOrder(id: string, patch: Partial<Order>) {
  saveOrders(
    loadOrders().map((o) => {
      if (o.id !== id) return o
      const next = { ...o, ...patch }
      if (patch.payment === 'paid' && o.payment !== 'paid') next.paidAt = new Date().toISOString()
      if (patch.payment && patch.payment !== 'paid') next.paidAt = undefined
      if (patch.delivery === 'delivered' && o.delivery !== 'delivered') next.deliveredAt = new Date().toISOString()
      if (patch.delivery === 'pending') next.deliveredAt = undefined
      return next
    }),
  )
}
export const deleteOrder = (id: string) => saveOrders(loadOrders().filter((o) => o.id !== id))

/* ---------- control room ---------- */
export interface Expense { id: string; label: string; amount: number; at: string }
export interface Tally { approached: number; expenses: Expense[] }
const TALLY_KEY = 'frame.tally.v1'
export const loadTally = (): Tally => read(TALLY_KEY, { approached: 0, expenses: [] as Expense[] })
export const saveTally = (t: Tally) => write(TALLY_KEY, t)
export const useTally = () => useStored(TALLY_KEY, loadTally)

/* ---------- showcase photos (operator-provided, consented) ---------- */
const SHOWCASE_KEY = 'frame.showcase.v1'
export const loadShowcase = () => readArr<string>(SHOWCASE_KEY)
export const saveShowcase = (s: string[]) => write(SHOWCASE_KEY, s)
export const useShowcase = () => useStored(SHOWCASE_KEY, loadShowcase)

/* ---------- operator unlock ---------- */
export const isUnlocked = () => {
  try { return sessionStorage.getItem('frame.unlocked') === '1' } catch { return false }
}
export const setUnlocked = (v: boolean) => {
  try { v ? sessionStorage.setItem('frame.unlocked', '1') : sessionStorage.removeItem('frame.unlocked') } catch { /* ignore */ }
}

export function useNow(ms = 30000) {
  const [, set] = useState(0)
  const tick = useCallback(() => set((n) => n + 1), [])
  useEffect(() => { const t = setInterval(tick, ms); return () => clearInterval(t) }, [ms, tick])
}

/* ---------- metrics ---------- */
export function computeMetrics(orders: Order[], tally: Tally, s: Settings) {
  const paid = orders.filter((o) => o.payment === 'paid')
  const gross = paid.reduce((a, o) => a + (Number(o.price) || 0), 0)
  const fees = paid.reduce((a, o) => a + (Number(o.price) || 0) * (s.feePercent / 100) + s.feeFixed, 0)
  const expenses = tally.expenses.reduce((a, e) => a + (Number(e.amount) || 0), 0)
  const customers = new Set(paid.map((o) => (o.nickname.trim().toLowerCase() || o.id))).size
  const byProduct = { memory: 0, icon: 0, crew: 0 } as Record<ProductId, number>
  paid.forEach((o) => { byProduct[o.product] = (byProduct[o.product] ?? 0) + 1 })
  return {
    approached: tally.approached,
    orders: orders.length,
    customers,
    productsSold: paid.length,
    byProduct,
    gross,
    fees: Math.round(fees * 100) / 100,
    expenses,
    net: Math.round((gross - fees - expenses) * 100) / 100,
    unpaid: orders.filter((o) => o.payment === 'unpaid').length,
    pendingDelivery: orders.filter((o) => o.delivery === 'pending' && o.payment !== 'refunded').length,
    delivered: orders.filter((o) => o.delivery === 'delivered').length,
    conversion: tally.approached ? Math.round((customers / tally.approached) * 100) : 0,
  }
}
