// Pure logic: money, orders, phone numbers, share codes. No DOM here, so it can be tested with node.
(function (root) {
  'use strict';
  var DAY = 864e5;
  var OPEN = ['new', 'confirmed', 'shipped'];
  var NEXT = { new: 'confirmed', confirmed: 'shipped', shipped: 'paid' };

  // ---------- text ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function westernDigits(s) {
    return String(s == null ? '' : s)
      .replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; })
      .replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 0x6F0; });
  }
  function toInt(v) {
    var n = parseInt(westernDigits(v).replace(/[^\d-]/g, ''), 10);
    return isFinite(n) ? Math.max(0, Math.min(n, 99999999)) : 0;
  }
  function group(n, sep) {
    var neg = n < 0; n = Math.abs(Math.round(n));
    return (neg ? '\u2212' : '') + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep || '\u202F');
  }

  // ---------- Algerian mobile numbers ----------
  function normPhone(v) {
    var d = westernDigits(v).replace(/\D/g, '');
    if (d.indexOf('00213') === 0) d = d.slice(5);
    else if (d.indexOf('213') === 0 && d.length >= 12) d = d.slice(3);
    if (d.length === 9 && /^[567]/.test(d)) d = '0' + d;
    return d;
  }
  function validPhone(v) { return /^0[567]\d{8}$/.test(normPhone(v)); }
  function waNumber(v) { return '213' + normPhone(v).replace(/^0/, ''); }
  function showPhone(v) {
    var p = normPhone(v);
    return p.length === 10 ? p.replace(/(\d{4})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4') : p;
  }

  // ---------- orders ----------
  function sum(a, f) { return a.reduce(function (t, x) { return t + f(x); }, 0); }
  function goods(o) { return sum(o.items, function (i) { return i.price * i.qty; }); }
  function cost(o) { return sum(o.items, function (i) { return i.cost * i.qty; }); }
  function total(o) { return goods(o) + (o.fee || 0); }          // what the customer hands to the courier
  function margin(o) { return goods(o) - cost(o); }              // what the seller keeps; delivery goes to the courier
  function profit(o) {
    if (o.status === 'paid') return margin(o);
    if (o.status === 'returned') return -(o.returnCost || 0);
    return 0;
  }
  function closed(o) { return o.closedAt || o.at; }

  function stats(orders, from, to) {
    var inRange = function (o) { var t = closed(o); return t >= from && t < to; };
    var paid = orders.filter(function (o) { return o.status === 'paid' && inRange(o); });
    var back = orders.filter(function (o) { return o.status === 'returned' && inRange(o); });
    var finished = paid.length + back.length;
    return {
      sales: sum(paid, goods), goods: sum(paid, cost), returns: sum(back, function (o) { return o.returnCost || 0; }),
      profit: sum(paid.concat(back), profit), paid: paid.length, returned: back.length,
      returnRate: finished ? back.length / finished : null
    };
  }
  function courierCash(orders) {
    return sum(orders.filter(function (o) { return o.status === 'shipped'; }), goods);
  }
  function weekly(orders, now, n) {
    var out = [];
    for (var i = n - 1; i >= 0; i--) {
      var to = now + 1 - i * 7 * DAY, from = to - 7 * DAY;
      out.push({ from: from, to: to, profit: stats(orders, from, to).profit });
    }
    return out;
  }
  function byWilaya(orders) {
    var m = {};
    orders.forEach(function (o) {
      if (o.status !== 'paid' && o.status !== 'returned') return;
      var r = m[o.wilaya] || (m[o.wilaya] = { w: o.wilaya, paid: 0, returned: 0 });
      r[o.status]++;
    });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) {
      return b.returned - a.returned || (b.paid + b.returned) - (a.paid + a.returned);
    });
  }
  function byProduct(orders, from, to) {
    var m = {};
    orders.forEach(function (o) {
      if (o.status !== 'paid' || closed(o) < from || closed(o) >= to) return;
      o.items.forEach(function (i) {
        var r = m[i.pid] || (m[i.pid] = { pid: i.pid, name: i.name, qty: 0, profit: 0 });
        r.qty += i.qty; r.profit += (i.price - i.cost) * i.qty;
      });
    });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return b.profit - a.profit; });
  }
  // Pieces already promised or sold. A returned or cancelled order gives its pieces back.
  function taken(orders, pid) {
    return sum(orders, function (o) {
      return o.status === 'returned' || o.status === 'cancelled' || o.status === 'new' ? 0
        : sum(o.items, function (i) { return i.pid === pid ? i.qty : 0; });
    });
  }
  function left(p, orders) { return p.stock == null ? null : Math.max(0, p.stock - taken(orders, p.id)); }
  function history(orders, phone, exceptId) {
    var n = normPhone(phone), r = { paid: 0, returned: 0 };
    if (!n) return r;
    orders.forEach(function (o) {
      if (o.id !== exceptId && normPhone(o.phone) === n && r[o.status] != null) r[o.status]++;
    });
    return r;
  }

  // ---------- share codes: the whole message travels in the text, so no server is needed ----------
  function b64e(s) {
    var bytes = new TextEncoder().encode(s), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64d(s) {
    var bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  function pack(kind, data) { return 'N3' + kind + '.' + b64e(JSON.stringify(data)); }
  function unpack(kind, text) {
    var m = String(text).match(new RegExp('N3' + kind + '\\.([A-Za-z0-9_-]+)'));
    if (!m) return null;
    try { return JSON.parse(b64d(m[1])); } catch (e) { return null; }
  }
  function str(v, max) { return typeof v === 'string' ? v.trim().slice(0, max) : ''; }

  function shopCode(shop, products) {
    return pack('S', [1, shop.name, shop.phone, shop.wilaya, shop.feeHome, shop.feeDesk,
      products.map(function (p) { return [p.id, p.name, p.price, p.art || '', p.color || 0]; })]);
  }
  function readShop(text) {
    var d = unpack('S', text);
    if (!Array.isArray(d) || d[0] !== 1 || !Array.isArray(d[6]) || !validPhone(d[2])) return null;
    return {
      name: str(d[1], 40), phone: normPhone(d[2]), wilaya: toInt(d[3]), feeHome: toInt(d[4]), feeDesk: toInt(d[5]),
      products: d[6].slice(0, 60).filter(Array.isArray).map(function (p) {
        return { id: str(p[0], 24), name: str(p[1], 60), price: toInt(p[2]), art: str(p[3], 16), color: toInt(p[4]) % 4 };
      }).filter(function (p) { return p.id && p.name; })
    };
  }
  function resellCode(shop, products) {
    return pack('R', [1, shop.name, shop.phone,
      products.filter(function (p) { return p.rprice > 0; })
        .map(function (p) { return [p.id, p.name, p.rprice, p.price, p.art || '', p.color || 0]; })]);
  }
  function readResell(text) {
    var d = unpack('R', text);
    if (!Array.isArray(d) || d[0] !== 1 || !Array.isArray(d[3]) || !validPhone(d[2])) return null;
    var items = d[3].slice(0, 60).filter(Array.isArray).map(function (p) {
      return { id: str(p[0], 24), name: str(p[1], 60), cost: toInt(p[2]), price: toInt(p[3]), art: str(p[4], 16), color: toInt(p[5]) % 4 };
    }).filter(function (p) { return p.id && p.name && p.cost; });
    return items.length ? { name: str(d[1], 40), phone: normPhone(d[2]), items: items } : null;
  }
  function orderCode(o) {
    return pack('O', [1, o.name, o.phone, o.wilaya, o.address, o.ship, o.items.map(function (i) { return [i.pid, i.qty]; })]);
  }
  // Prices always come from the seller's own list, never from the customer's message.
  function readOrder(text, products, shop) {
    var d = unpack('O', text);
    if (!Array.isArray(d) || d[0] !== 1 || !Array.isArray(d[6])) return null;
    var items = [], missing = 0;
    d[6].slice(0, 30).forEach(function (r) {
      var p = Array.isArray(r) && products.filter(function (x) { return x.id === r[0]; })[0];
      var q = Array.isArray(r) ? Math.min(toInt(r[1]), 99) : 0;
      if (p && q) items.push({ pid: p.id, name: p.name, price: p.price, cost: p.cost, qty: q }); else missing++;
    });
    var ship = d[5] === 'desk' ? 'desk' : 'home';
    return {
      name: str(d[1], 50), phone: normPhone(d[2]), wilaya: toInt(d[3]), address: str(d[4], 120), ship: ship,
      fee: ship === 'desk' ? shop.feeDesk : shop.feeHome, items: items, missing: missing
    };
  }

  // ---------- read an ordinary chat message ("Amine 0550... Oran, 2 boxes") ----------
  function fold(s) {
    return westernDigits(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064B-\u0652\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/['’\-_.]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var ALSO = { 16: ['algiers', 'dzair', 'الجزائر العاصمه', 'العاصمه'], 31: ['wahran', 'وهرن'], 25: ['qsentina', 'ksantina'], 6: ['bgayet', 'bougie'], 23: ['3annaba'], 9: ['el boulaida'], 19: ['stif'] };
  function readChat(text, wilayas) {
    var out = { phone: '', wilaya: 0 };
    var m = westernDigits(text).match(/(?:\+|00)?(?:213[\s.-]?)?0?[567](?:[\s.-]?\d){8}(?!\d)/g) || [];
    for (var i = 0; i < m.length; i++) if (validPhone(m[i])) { out.phone = normPhone(m[i]); break; }
    var t = ' ' + fold(text).replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ') + ' ', best = 0;
    wilayas.forEach(function (w) {
      [w[1], w[2]].concat(ALSO[w[0]] || []).forEach(function (n) {
        var f = fold(n), bare = f.replace(/^ال/, '');
        [f, 'ل' + bare, 'لل' + bare, 'ب' + f, 'في ' + f].forEach(function (x) {
          if (f.length > best && t.indexOf(' ' + x + ' ') >= 0) { best = f.length; out.wilaya = w[0]; }
        });
      });
    });
    return out;
  }

  var api = {
    DAY: DAY, OPEN: OPEN, NEXT: NEXT, esc: esc, toInt: toInt, group: group, westernDigits: westernDigits,
    normPhone: normPhone, validPhone: validPhone, waNumber: waNumber, showPhone: showPhone,
    goods: goods, cost: cost, total: total, margin: margin, profit: profit, closed: closed,
    stats: stats, courierCash: courierCash, weekly: weekly, byWilaya: byWilaya, byProduct: byProduct,
    taken: taken, left: left, history: history,
    shopCode: shopCode, readShop: readShop, resellCode: resellCode, readResell: readResell,
    orderCode: orderCode, readOrder: readOrder, readChat: readChat
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Core = api;
})(typeof self !== 'undefined' ? self : this);
