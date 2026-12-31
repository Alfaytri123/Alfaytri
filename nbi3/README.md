# Nbi3 (نبيع, "I sell")

A free phone app that turns any phone into a small shop, made for sellers in Algeria.
It is a web app that installs on the phone and works offline. It has no server, no accounts and no running costs.

## What it does

| Part | What the seller gets |
|---|---|
| Products | Photo, price, cost, stock, and profit per piece |
| Posters | A ready image and caption for Instagram, Facebook, TikTok or a WhatsApp status |
| Orders | New, confirmed, on the way, paid or returned, with ready messages in Algerian Arabic and French |
| Paste a message | Reads the phone number and wilaya out of a customer's chat message |
| Shop link | The customer picks products and the order arrives on WhatsApp |
| Sell without stock | Import a supplier's product list, add a margin, pass orders on |
| Money | Real profit after product cost and returned parcels, by week, product and wilaya |

Languages: Algerian Arabic (default), French, English. Currency: DA. All 69 wilayas.

## Run it

```bash
cd nbi3/app && python3 -m http.server 8000    # then open http://localhost:8000
```

## Put it online for free

`nbi3/app` is plain files with no build step. Upload that folder to any free static host (Cloudflare Pages, Netlify, GitHub Pages).
It must be served over https, or phones will not install it. Change `VERSION` in `sw.js` with every release so phones pick up the update.

## Test it

```bash
node --test nbi3/tests/core.test.js    # money, orders, phone numbers, share codes
node nbi3/tests/e2e.js                 # the whole app in a browser, needs Playwright
```

## Limits to know about

- **Data lives on one phone.** Clearing the browser or losing the phone loses the shop, unless the seller saved a backup (Settings).
- **Photos do not travel in the shop link**, because the link itself carries the shop. Customers see a drawing instead. Fixing this needs a small database.
- **Orders are not automatic.** The customer sends a WhatsApp message and the seller pastes it into the app.
- **Law 18-05** asks online sellers in Algeria to be registered. Check the current rules with ANAE and CNRC before launch.
- The Algerian Arabic text should be read by a native speaker before launch.

## Credits

Wilaya names: [geoalgeria](https://geoalgeria.com) (MIT). Fonts: Lalezar and Readex Pro (SIL Open Font License).
Full licence texts are in `app/LICENSES.txt`; keep that file with the app.
The sample shop, names, phone numbers and prices are invented.
