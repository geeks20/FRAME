import { productById } from './products'
import { computeMetrics, type Order, type Settings, type Tally } from './store'

const esc = (v: unknown) => {
  const s = String(v ?? '')
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
const row = (cells: unknown[]) => cells.map(esc).join(',')

export function buildCsv(orders: Order[], tally: Tally, settings: Settings) {
  const m = computeMetrics(orders, tally, settings)
  const lines: string[] = []
  lines.push(row(['FRAME. CONTROL ROOM EXPORT', new Date().toISOString()]))
  lines.push('')
  lines.push(row(['SUMMARY', 'VALUE']))
  ;([
    ['People approached', m.approached],
    ['Customers acquired (paid)', m.customers],
    ['Orders placed', m.orders],
    ['Products sold (paid orders)', m.productsSold],
    ['THE MEMORY. sold', m.byProduct.memory],
    ['THE ICON. sold', m.byProduct.icon],
    ['THE CREW. sold', m.byProduct.crew],
    ['Gross revenue (AED)', m.gross],
    ['Payment fees (AED)', m.fees],
    ['Expenses (AED)', m.expenses],
    ['Net cash result (AED)', m.net],
    ['Unpaid orders', m.unpaid],
    ['Pending deliveries', m.pendingDelivery],
    ['Completed deliveries', m.delivered],
    ['Conversion (customers / approached %)', m.conversion],
  ] as const).forEach((r) => lines.push(row(r as unknown as unknown[])))
  lines.push('')
  lines.push(row(['ORDERS']))
  lines.push(row(['id', 'created_at', 'nickname', 'product', 'price_aed', 'payment', 'payment_method', 'paid_at', 'delivery', 'delivered_at', 'notes']))
  orders.slice().reverse().forEach((o) =>
    lines.push(row([o.id, o.createdAt, o.nickname, productById(o.product)?.name ?? o.product, o.price, o.payment, o.paymentMethod, o.paidAt ?? '', o.delivery, o.deliveredAt ?? '', o.notes])),
  )
  lines.push('')
  lines.push(row(['EXPENSES']))
  lines.push(row(['label', 'amount_aed', 'at']))
  tally.expenses.forEach((e) => lines.push(row([e.label, e.amount, e.at])))
  return lines.join('\n')
}

export function downloadCsv(content: string, name: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
