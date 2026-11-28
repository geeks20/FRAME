# FRAME.

**You look good. Let's frame it.**

FRAME. turns people at events into magazine covers, digital Polaroids and posters. This repo is the customer website plus the operator tools (Frame Studio, Orders, Control Room).

## Run

```bash
npm install
npm run dev          # http://localhost:5173  (also on your LAN, so you can open it on your iPhone)
npm run build        # production build -> dist/
npm run preview      # serve the production build
```

`dist/` is a static site. You can deploy it to any static host (Vercel, Netlify, Cloudflare Pages). Camera upload and native sharing need **HTTPS** on iPhone, except on localhost.

## Routes

| Public | Operator (local to this device) |
| --- | --- |
| `#/` Home | `#/studio` Frame Studio |
| `#/frames` The Frames | `#/orders` Orders |
| `#/pricing` Pricing | `#/control` Control Room |
| `#/pay/:product` Pay screen | `#/settings` Settings (Ziina links, fees, PIN) |

## Privacy

- Customer photos are processed only in the browser's memory. They are never uploaded or written to storage.
- Orders, stats and settings are stored in this browser's `localStorage` on this device only.
- An order becomes paid only when the operator marks it paid after checking Ziina. Opening a payment link never changes an order.
