// Run with: node --test nbi3/tests/core.test.js
const test = require('node:test');
const assert = require('node:assert');
const C = require('../app/js/core.js');
const W = require('../app/js/wilayas.js');

const shop = { name: 'دار لينة', phone: '0500000001', wilaya: 16, feeHome: 600, feeDesk: 400 };
const products = [
  { id: 'a', name: 'Makrout', price: 1800, cost: 1100, rprice: 1400, stock: 10, art: 'makrout', color: 0 },
  { id: 'b', name: 'سلة « حلفاء »', price: 2500, cost: 1500, rprice: 0, stock: null, art: '', color: 2 }
];
const item = (p, qty) => ({ pid: p.id, name: p.name, price: p.price, cost: p.cost, qty });
const now = Date.UTC(2026, 11, 31);
const order = (o) => ({ id: 'x', name: 'N', phone: '0500000002', wilaya: 31, address: '', ship: 'home', fee: 600, items: [item(products[0], 2)], at: now - C.DAY, status: 'new', ...o });

test('there are 69 wilayas with unique ids and both names', () => {
  assert.equal(W.length, 69);
  assert.equal(new Set(W.map((w) => w[0])).size, 69);
  assert.ok(W.every((w) => w[1] && w[2]));
});

test('phone numbers in every common form end up the same', () => {
  for (const v of ['0550123456', '+213 550 12 34 56', '00213550123456', '213550123456', '550123456', '٠٥٥٠١٢٣٤٥٦', '0550-12-34-56'])
    assert.equal(C.normPhone(v), '0550123456', v);
  assert.equal(C.waNumber('0550123456'), '213550123456');
  for (const bad of ['', '021123456', '05501234', '055012345678', 'abc']) assert.equal(C.validPhone(bad), false, bad);
});

test('the delivery fee is collected but never counted as profit', () => {
  const o = order({ status: 'paid', closedAt: now });
  assert.equal(C.total(o), 4200);
  assert.equal(C.margin(o), 1400);
  assert.equal(C.profit(o), 1400);
});

test('only paid orders earn, and a return costs money', () => {
  assert.equal(C.profit(order({ status: 'shipped' })), 0);
  assert.equal(C.profit(order({ status: 'cancelled', returnCost: 250 })), 0);
  const s = C.stats([order({ status: 'paid', closedAt: now - 1 }), order({ status: 'returned', returnCost: 250, closedAt: now - 1 }), order({})], now - 30 * C.DAY, now);
  assert.deepEqual(s, { sales: 3600, goods: 2200, returns: 250, profit: 1150, paid: 1, returned: 1, returnRate: 0.5 });
  assert.equal(C.stats([], 0, now).returnRate, null);
});

test('weekly profit adds up to the total for the same days', () => {
  const list = [1, 6, 8, 20, 55].map((d) => order({ status: 'paid', closedAt: now - d * C.DAY }));
  const w = C.weekly(list, now, 8);
  assert.equal(w.length, 8);
  assert.equal(w.reduce((t, x) => t + x.profit, 0), 5 * 1400);
});

test('stock goes down when confirmed and comes back on return', () => {
  assert.equal(C.left(products[0], [order({ status: 'new' })]), 10);
  assert.equal(C.left(products[0], [order({ status: 'confirmed' })]), 8);
  assert.equal(C.left(products[0], [order({ status: 'returned' })]), 10);
  assert.equal(C.left(products[1], []), null);
});

test('a phone number that returned a parcel before is recognised in any form', () => {
  const list = [order({ id: '1', status: 'returned' }), order({ id: '2', status: 'paid' })];
  assert.deepEqual(C.history(list, '+213500000002'), { paid: 1, returned: 1 });
  assert.deepEqual(C.history(list, '0500000002', '1'), { paid: 1, returned: 0 });
  assert.deepEqual(C.history(list, ''), { paid: 0, returned: 0 });
});

test('a shop survives the trip through its link, Arabic included', () => {
  const back = C.readShop('https://example.dz/#' + C.shopCode(shop, products));
  assert.equal(back.name, shop.name);
  assert.equal(back.feeDesk, 400);
  assert.deepEqual(back.products.map((p) => [p.id, p.name, p.price]), [['a', 'Makrout', 1800], ['b', products[1].name, 2500]]);
});

test('the shop link never reveals cost prices', () => {
  const raw = Buffer.from(C.shopCode(shop, products).slice(4), 'base64url').toString();
  assert.ok(!raw.includes('1100') && !raw.includes('1400'));
});

test('an order message comes back complete and uses the seller prices', () => {
  const o = order({ name: 'سمير', address: 'Hai Es-Salem, 12', ship: 'desk', items: [item(products[0], 3)] });
  const back = C.readOrder('Bonjour !\n' + C.orderCode(o) + '\nMerci', products, shop);
  assert.equal(back.name, 'سمير');
  assert.equal(back.fee, 400);
  assert.deepEqual(back.items, [item(products[0], 3)]);
  assert.equal(C.readOrder(C.orderCode(order({ items: [{ pid: 'gone', qty: 1 }] })), products, shop).missing, 1);
});

test('broken or hostile codes are refused, not crashed on', () => {
  for (const t of ['', 'hello', 'N3O.', 'N3O.@@@', 'N3O.AAAA', 'N3S.' + Buffer.from('[1]').toString('base64url'), 'N3R.' + Buffer.from('{"a":1}').toString('base64url')]) {
    assert.equal(C.readOrder(t, products, shop), null, t);
    assert.equal(C.readShop(t), null, t);
    assert.equal(C.readResell(t), null, t);
  }
  const huge = Buffer.from(JSON.stringify([1, 'x'.repeat(999), '0500000002', 16, 'y'.repeat(999), 'home', [['a', 100000]]])).toString('base64url');
  const back = C.readOrder('N3O.' + huge, products, shop);
  assert.equal(back.name.length, 50);
  assert.equal(back.items[0].qty, 99);
  assert.equal(C.esc('<img src=x onerror="a">'), '&lt;img src=x onerror=&quot;a&quot;&gt;');
});

test('a reseller list only carries products with a reseller price', () => {
  const back = C.readResell(C.resellCode(shop, products));
  assert.equal(back.items.length, 1);
  assert.deepEqual([back.items[0].cost, back.items[0].price], [1400, 1800]);
  assert.equal(C.readResell(C.resellCode(shop, [products[1]])), null);
});

test('an ordinary chat message gives the phone and the wilaya', () => {
  const cases = [
    ['Salam, Amine 0550 12 34 56 Oran 2 boites svp', '0550123456', 31],
    ['سلام حبيت وحدة، التوصيل لوهران 0661234567', '0661234567', 31],
    ['نحب زوج علب للجزائر العاصمة رقمي +213770112233', '0770112233', 16],
    ['Livraison a Bejaia 0799.11.22.33', '0799112233', 6],
    ['Tizi-Ouzou 0555112233 merci', '0555112233', 15],
    ['bonjour prix svp', '', 0]
  ];
  for (const [t, phone, w] of cases) assert.deepEqual(C.readChat(t, W), { phone, wilaya: w }, t);
});
