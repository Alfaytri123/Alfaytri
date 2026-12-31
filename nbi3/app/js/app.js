(function () {
  'use strict';
  var C = Core, esc = C.esc, $ = function (id) { return document.getElementById(id); };
  var preview = !!window.claude || window.self !== window.top;           // shown inside another page, not at its own address
  var hosted = !preview && /^https?:$/.test(location.protocol);
  var S = null, lang = 'en', route = 'home', sheets = [], opener = null;
  var ui = { filter: 'all', q: '', range: 30, look: 0, story: false, msgLang: null };
  var store = null, form = null, undoState = null, toastTimer = 0;

  // ---------- words ----------
  function t(k, v) {
    var s = (T[k] || [k, k, k])[LANGS.indexOf(lang)];
    if (v) Object.keys(v).forEach(function (x) { s = s.replace('{' + x + '}', function () { return v[x]; }); });
    return s;
  }
  function tin(l, k) { return T[k][LANGS.indexOf(l)]; }
  function h(k, v) { return esc(t(k, v)); }
  function money(n) { return C.group(n) + '\u00A0' + t('da'); }
  function hm(n) { return '<bdi dir="ltr">' + C.group(n) + '</bdi>&nbsp;' + h('da'); }
  function wilaya(id, l) { var w = WILAYAS.filter(function (x) { return x[0] === id; })[0]; return w ? ((l || lang) === 'ar' ? w[1] : w[2]) : ''; }
  function phone(p) { return '<bdi dir="ltr">' + esc(C.showPhone(p)) + '</bdi>'; }
  function find(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function pic(p, cls) {
    return '<span class="pic ' + (cls || '') + '">' + (p && p.photo ? '<img alt="" src="' + esc(p.photo) + '">' : ART.svg(p && p.art, p && p.color)) + '</span>';
  }

  // ---------- storage: everything stays on this phone ----------
  var db = null, mem = {};
  function openDb() {
    return new Promise(function (ok) {
      try {
        var r = indexedDB.open('nbi3', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
        r.onsuccess = function () { db = r.result; ok(); };
        r.onerror = r.onblocked = function () { ok(); };
      } catch (e) { ok(); }
    });
  }
  function get(k) {
    return new Promise(function (ok) {
      if (!db) return ok(mem[k]);
      try { var r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ok(); }; } catch (e) { ok(mem[k]); }
    });
  }
  function put(k, v) {
    mem[k] = v;
    if (db) try { db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) { /* kept in memory */ }
  }
  function save() { put('state', S); }

  // A backup file can come from anywhere, so every field is checked before it is used.
  function clean(d) {
    if (!d || typeof d !== 'object' || !d.shop || !Array.isArray(d.products) || !Array.isArray(d.orders)) return null;
    var s = function (v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }, n = C.toInt;
    var id = function (v) { return s(v, 24).replace(/[^\w-]/g, '') || uid(); };
    var time = function (v) { return isFinite(+v) && +v > 0 ? +v : 0; };
    var wid = function (v) { return wilaya(n(v)) ? n(v) : 0; };
    return {
      v: 1, sample: d.sample === true,
      shop: { name: s(d.shop.name, 40), phone: C.normPhone(s(d.shop.phone, 20)), wilaya: wid(d.shop.wilaya), feeHome: n(d.shop.feeHome), feeDesk: n(d.shop.feeDesk), returnCost: n(d.shop.returnCost), goal: n(d.shop.goal) },
      products: d.products.filter(Boolean).map(function (p) {
        return {
          id: id(p.id), name: s(p.name, 60), price: n(p.price), cost: n(p.cost), rprice: n(p.rprice), stock: p.stock == null ? null : n(p.stock),
          art: ART.has(p.art) ? p.art : '', color: n(p.color) % 4,
          photo: typeof p.photo === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.photo) ? p.photo : null,
          sup: p.sup && C.validPhone(p.sup.phone) ? { name: s(p.sup.name, 40), phone: C.normPhone(p.sup.phone) } : null
        };
      }),
      orders: d.orders.filter(function (o) { return o && Array.isArray(o.items); }).map(function (o) {
        return {
          id: id(o.id), status: T['s_' + o.status] ? o.status : 'new', name: s(o.name, 50), phone: C.normPhone(s(o.phone, 20)), wilaya: wid(o.wilaya),
          address: s(o.address, 120), ship: o.ship === 'desk' ? 'desk' : 'home', fee: n(o.fee), note: s(o.note, 300), at: time(o.at) || Date.now(), closedAt: time(o.closedAt), returnCost: n(o.returnCost),
          items: o.items.filter(Boolean).map(function (i) { return { pid: s(i.pid, 24), name: s(i.name, 60), price: n(i.price), cost: n(i.cost), qty: Math.max(1, n(i.qty)) }; })
        };
      })
    };
  }

  // ---------- pages ----------
  function head(title, action) {
    return '<div class="top"><div class="row"><h1>' + title + '</h1>' + (action || '') + '</div></div><div class="motif"></div>';
  }
  function addBtn(k, act) { return '<button class="btn y sm" data-do="' + act + '" aria-label="' + h(k) + '">' + ICON('plus') + h('add') + '</button>'; }
  function sampleNote() {
    return S.sample ? '<div class="note"><span>' + h('sample') + '</span><button data-do="open-new">' + h('sample_go') + '</button></div>' : '';
  }
  function itemsText(o) { return o.items.map(function (i) { return i.name + (i.qty > 1 ? ' ×' + i.qty : ''); }).join(lang === 'ar' ? '، ' : ', '); }

  var pages = {
    welcome: function () {
      return '<div class="hello"><div class="motif"></div><div class="in"><div class="seg">' + langButtons() + '</div>'
        + '<div class="big name">نبيع</div><h1>' + h('w_title') + '</h1><p>' + h('w_text') + '</p>'
        + '<button class="btn y w" data-do="open-new">' + h('w_start') + '</button><button class="btn s w" data-do="sample">' + h('w_sample') + '</button></div><div class="motif"></div></div>';
    },
    home: function () {
      var now = Date.now(), s = C.stats(S.orders, now - 30 * C.DAY, now + 1), goal = S.shop.goal;
      var open = S.orders.filter(function (o) { return C.OPEN.indexOf(o.status) >= 0; });
      var todo = open.filter(function (o) { return o.status !== 'shipped' || now - o.at > 2 * C.DAY; }).sort(function (a, b) {
        return C.OPEN.indexOf(a.status) - C.OPEN.indexOf(b.status) || a.at - b.at;
      });
      var word = { new: 'h_call', confirmed: 'h_send', shipped: 'h_cash' };
      var pct = goal ? Math.max(0, Math.min(100, Math.round(s.profit / goal * 100))) : 0;
      return sampleNote()
        + '<div class="top shop"><h1>' + esc(S.shop.name) + '</h1></div><div class="motif"></div>'
        + '<div class="cash"><span>' + h('h_profit') + '</span><span class="big"><bdi dir="ltr">' + C.group(s.profit) + '</bdi> <small>' + h('da') + '</small></span>'
        + (goal ? '<div class="goal"><i style="width:' + pct + '%"></i></div><div class="goal-t"><span>' + (pct >= 100 ? h('h_goal_done') : h('h_goal') + ' ' + hm(goal)) + '</span><bdi dir="ltr">' + pct + '%</bdi></div>' : '') + '</div>'
        + '<div class="pair"><button data-do="filter" data-v="shipped"><b>' + hm(C.courierCash(S.orders)) + '</b><span>' + h('h_courier') + '</span></button><button data-do="filter" data-v="open"><b>' + open.length + '</b><span>' + h('h_waiting') + '</span></button></div>'
        + '<div class="quick">' + [['paste', 'open-paste', 'q_paste'], ['plus', 'new-order', 'q_order'], ['image', 'poster', 'q_poster'], ['link', 'open-link', 'q_shop']].map(function (q) {
          return '<button data-do="' + q[1] + '">' + ICON(q[0]) + h(q[2]) + '</button>';
        }).join('') + '</div>'
        + '<div class="sec"><h2>' + h('h_todo') + '</h2>' + (todo.length ? '<ul class="list">' + todo.slice(0, 6).map(function (o) {
          return '<li class="todo"><button class="t" data-do="order" data-id="' + o.id + '"><b>' + h(word[o.status]) + '</b><span>' + esc(o.name) + (o.wilaya ? ' · ' + esc(wilaya(o.wilaya)) : '') + ' · ' + hm(C.total(o)) + '</span></button><button class="btn s sm" data-do="next" data-id="' + o.id + '">' + ICON('check') + h('h_done') + '<span class="sr">: ' + h('n_' + C.NEXT[o.status]) + '</span></button></li>';
        }).join('') + '</ul>' : '<p class="hint">' + h('h_todo_none') + '</p>') + '</div><div class="end"></div>';
    },
    orders: function () {
      var keys = ['all', 'open', 'new', 'confirmed', 'shipped', 'paid', 'returned', 'cancelled'];
      var is = function (o, k) { return k === 'all' || (k === 'open' ? C.OPEN.indexOf(o.status) >= 0 : o.status === k); };
      var q = ui.q.trim().toLowerCase(), qp = C.westernDigits(q).replace(/\D/g, '');
      var list = S.orders.filter(function (o) { return is(o, ui.filter) && (!q || o.name.toLowerCase().indexOf(q) >= 0 || (qp && o.phone.indexOf(qp) >= 0)); })
        .sort(function (a, b) { return b.at - a.at; });
      return head(h('t_orders'), addBtn('q_order', 'new-order'))
        + '<div class="chips">' + keys.map(function (k) {
          var n = S.orders.filter(function (o) { return is(o, k); }).length;
          return n || k === 'all' ? '<button data-do="filter" data-v="' + k + '" aria-pressed="' + (ui.filter === k) + '">' + h(k === 'all' ? 'all' : k === 'open' ? 'h_waiting' : 's_' + k) + ' ' + n + '</button>' : '';
        }).join('') + '</div>'
        + '<div style="padding:0 16px 8px"><label class="sr" for="q">' + h('o_search') + '</label><input id="q" type="search" placeholder="' + h('o_search') + '" value="' + esc(ui.q) + '"></div>'
        + (list.length ? '<ul class="list">' + list.map(function (o) {
          return '<li><button class="ord" data-do="order" data-id="' + o.id + '"><b>' + esc(o.name) + '</b><b>' + hm(C.total(o)) + '</b><span>' + esc((o.wilaya ? wilaya(o.wilaya) + ' · ' : '') + itemsText(o)) + '</span><span class="pill ' + o.status + '">' + h('s_' + o.status) + '</span></button></li>';
        }).join('') + '</ul>' : '<div class="empty">' + pic(null) + '<h3>' + h('o_none') + '</h3><p>' + h('o_none_hint') + '</p><button class="btn" data-do="open-paste">' + ICON('paste') + h('q_paste') + '</button></div>') + '<div class="end"></div>';
    },
    products: function () {
      return head(h('t_products'), addBtn('g_add', 'new-product'))
        + '<div class="note"><span>' + h('r_title') + '</span><button data-do="open-resell">' + h('g_resell_how') + '</button></div>'
        + (S.products.length ? '<div class="grid">' + S.products.map(function (p) {
          var l = C.left(p, S.orders), g = p.price - p.cost;
          return '<button class="card" data-do="product" data-id="' + p.id + '">' + pic(p) + '<b>' + esc(p.name) + '</b><span class="p">' + hm(p.price) + '</span><span class="' + (g >= 0 ? 'g' : 'err') + '">' + h(g >= 0 ? 'g_gain' : 'g_loss') + ' ' + hm(Math.abs(g)) + '</span><span>' + (p.sup ? h('g_from', { n: p.sup.name }) : l == null ? h('g_made') : l ? h('g_left', { n: l }) : h('g_out')) + '</span></button>';
        }).join('') + '</div>' : '<div class="empty">' + pic(null) + '<h3>' + h('g_none') + '</h3><p>' + h('g_none_hint') + '</p></div>');
    },
    money: function () {
      var now = Date.now(), from = ui.range ? now - ui.range * C.DAY : 0, s = C.stats(S.orders, from, now + 1);
      var weeks = C.weekly(S.orders, now, 8), best = C.byProduct(S.orders, from, now + 1).slice(0, 4), where = C.byWilaya(S.orders).filter(function (w) { return w.returned; }).slice(0, 5);
      var hi = Math.max.apply(0, weeks.map(function (w) { return w.profit; }).concat(1)), lo = Math.min.apply(0, weeks.map(function (w) { return w.profit; }).concat(0)), span = hi - lo, top = weeks.map(function (w) { return w.profit; }).indexOf(hi);
      var none = !S.orders.some(function (o) { return o.status === 'paid' || o.status === 'returned'; });
      return head(h('t_money')) + '<div class="cash"><span>' + h('m_profit') + '</span><span class="big"><bdi dir="ltr">' + C.group(s.profit) + '</bdi> <small>' + h('da') + '</small></span></div>'
        + '<div class="chips">' + [[7, 'm_7'], [30, 'm_30'], [0, 'm_all']].map(function (r) { return '<button data-do="range" data-v="' + r[0] + '" aria-pressed="' + (ui.range === r[0]) + '">' + h(r[1]) + '</button>'; }).join('') + '</div>'
        + (none ? '<div class="empty">' + pic(null) + '<p>' + h('m_none') + '</p></div>' :
          '<div class="sec" style="padding-top:0"><div class="sum"><div><span>' + h('m_sales') + '</span><b>' + hm(s.sales) + '</b></div><div><span>' + h('m_goods') + '</span><b>' + hm(-s.goods) + '</b></div><div><span>' + h('m_returns') + '</span><b>' + hm(-s.returns) + '</b></div><div class="t' + (s.profit < 0 ? ' l' : '') + '"><span>' + h('m_profit') + '</span><b>' + hm(s.profit) + '</b></div></div></div>'
          + '<div class="pair" style="border-top:1px solid var(--line);margin-top:12px"><div><b>' + s.paid + '</b><span>' + h('m_paid_n') + '</span></div><div><b>' + (s.returnRate == null ? '–' : '<bdi dir="ltr">' + Math.round(s.returnRate * 100) + '%</bdi>') + '</b><span>' + h('m_rate') + '</span></div></div>'
          + '<div class="sec"><h2>' + h('m_weeks') + '</h2><div class="bars">' + weeks.map(function (w, i) {
            var ht = Math.abs(w.profit) / span * 78, base = -lo / span * 78, d = new Date(w.from), neg = w.profit < 0;
            var lab = i === top || i === 7 ? '<em style="bottom:' + (neg ? base + 2 : base + ht + 2) + '%">' + C.group(w.profit) + '</em>' : '';
            return '<div><span class="c"><i class="' + (neg ? 'n' : '') + '" style="height:' + ht + '%;bottom:' + (neg ? base - ht : base) + '%"></i>' + lab + '</span><bdi dir="ltr">' + d.getDate() + '/' + (d.getMonth() + 1) + '</bdi><span class="sr">' + money(w.profit) + '</span></div>';
          }).join('') + '</div></div>'
          + (best.length ? '<div class="sec"><h2>' + h('m_best') + '</h2><div class="hb">' + best.map(function (b) {
            return '<div><span>' + esc(b.name) + ' <span class="hint">' + h('m_pieces', { n: b.qty }) + '</span></span><b>' + hm(b.profit) + '</b><u><i style="width:' + Math.max(0, b.profit / Math.max(1, best[0].profit) * 100) + '%"></i></u></div>';
          }).join('') + '</div></div>' : '')
          + (where.length ? '<div class="sec"><h2>' + h('m_where') + '</h2><div class="hb r">' + where.map(function (w) {
            var all = w.paid + w.returned;
            return '<div><span>' + esc(wilaya(w.w) || '–') + '</span><b>' + h('m_where_v', { r: w.returned, t: all }) + '</b><u><i style="width:' + w.returned / all * 100 + '%"></i></u></div>';
          }).join('') + '</div></div>' : '')) + '<div class="end"></div>';
    },
    settings: function () {
      return head(h('t_shop')) + sampleNote() + '<form class="sec stack" data-form="shop" novalidate>' + shopFields(S.shop)
        + '<div class="two">' + numField('c-home', 'c_home', S.shop.feeHome) + numField('c-desk', 'c_desk', S.shop.feeDesk) + '</div>'
        + '<div class="two">' + numField('c-ret', 'c_ret', S.shop.returnCost) + numField('c-goal', 'c_goal', S.shop.goal) + '</div><button class="btn w">' + h('save') + '</button></form>'
        + '<div class="sec"><h2>' + h('c_lang') + '</h2><div class="seg">' + langButtons() + '</div></div>'
        + '<div class="sec stack"><h2 style="margin:0">' + h('r_mine') + '</h2><p class="hint">' + h('r_mine_t') + '</p><button class="btn s" data-do="open-mine">' + ICON('hand') + h('r_mine') + '</button></div>'
        + '<div class="sec stack"><h2 style="margin:0">' + h('c_backup') + '</h2><p class="hint">' + h('c_backup_t') + '</p><div class="two"><button class="btn s" data-do="export">' + h('c_export') + '</button><button class="btn s" data-do="import">' + h('c_import') + '</button></div><input id="c-file" type="file" accept=".json,application/json" hidden></div>'
        + '<div class="sec stack"><h2 style="margin:0">' + h('c_law') + '</h2><p>' + h('c_law_t') + '</p></div>'
        + '<div class="sec"><button class="btn bad w" data-do="open-wipe">' + h('c_wipe') + '</button></div><div class="end"></div>';
    },
    store: function () {
      var n = 0, sum = 0;
      store.products.forEach(function (p) { var q = store.cart[p.id] || 0; n += q; sum += q * p.price; });
      var fee = store.ship === 'desk' ? store.shop.feeDesk : store.shop.feeHome;
      return (store.own ? '<div class="note"><span>' + h('k_you') + '</span><button data-do="store-exit">' + h('k_exit') + '</button></div>' : '')
        + '<div class="store"><div class="top shop"><h1>' + esc(store.shop.name) + '</h1><p>' + esc((store.shop.wilaya ? wilaya(store.shop.wilaya) + ' · ' : '') + t('k_pay')) + '</p></div><div class="motif"></div>'
        + '<div class="sec" style="padding-bottom:0"><h2 style="margin:0">' + h('k_pick') + '</h2></div><div class="grid">' + store.products.map(function (p) {
          var q = store.cart[p.id] || 0;
          return '<div class="card">' + pic(p) + '<b>' + esc(p.name) + '</b><span class="p">' + hm(p.price) + '</span>' + (q ? qty('cart', p.id, q) : '<button class="btn sm" data-do="cart" data-id="' + p.id + '" data-n="1">' + ICON('plus') + h('k_add') + '</button>') + '</div>';
        }).join('') + '</div>'
        + (n ? '<form class="sec stack" data-form="store" novalidate><h2 style="margin:0">' + h('k_details') + '</h2>'
          + field('k-name', 'o_name', store.name, 'autocomplete="name" maxlength="50"') + field('k-phone', 'o_phone', store.phone, 'type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="05 / 06 / 07"')
          + wilayaField('k-wilaya', store.wilaya) + field('k-address', 'o_address', store.address, 'maxlength="120"') + shipField('k', store.ship)
          + '<div class="sum"><div><span>' + h('o_goods') + '</span><b>' + hm(sum) + '</b></div><div><span>' + h('o_ship') + '</span><b>' + hm(fee) + '</b></div><div class="t"><span>' + h('o_total') + '</span><b>' + hm(sum + fee) + '</b></div></div>'
          + '<button class="btn w">' + ICON('chat') + h('k_send') + '</button></form>' : '<p class="empty hint">' + h('k_empty') + '</p>')
        + '<div class="made">' + h('k_made') + ' <b>نبيع Nbi3</b></div></div>';
    }
  };

  // ---------- form pieces ----------
  function field(id, k, v, attrs, hint) {
    return '<div class="f"><label for="' + id + '">' + h(k) + '</label><input id="' + id + '" value="' + esc(v == null ? '' : v) + '" ' + (attrs || '') + '>' + (hint ? '<span class="hint">' + h(hint) + '</span>' : '') + '</div>';
  }
  function numField(id, k, v, hint) {
    return '<div class="f"><label for="' + id + '">' + h(k) + '</label><div class="with"><input id="' + id + '" inputmode="numeric" autocomplete="off" value="' + (v ? v : '') + '"><span>' + h('da') + '</span></div>' + (hint ? '<span class="hint">' + h(hint) + '</span>' : '') + '</div>';
  }
  function wilayaField(id, v, k) {
    var list = WILAYAS.slice().sort(function (a, b) { var i = lang === 'ar' ? 1 : 2; return a[i].localeCompare(b[i], lang === 'ar' ? 'ar' : 'fr'); });
    return '<div class="f"><label for="' + id + '">' + h(k || 'o_wilaya') + '</label><select id="' + id + '"><option value="0">' + h('o_pick_wilaya') + '</option>' + list.map(function (w) {
      return '<option value="' + w[0] + '"' + (w[0] === v ? ' selected' : '') + '>' + esc(lang === 'ar' ? w[1] : w[2]) + '</option>';
    }).join('') + '</select></div>';
  }
  function shipField(ns, v) {
    return '<div class="f"><span>' + h('o_ship') + '</span><div class="seg">' + ['home', 'desk'].map(function (s) { return '<button type="button" data-do="ship" data-ns="' + ns + '" data-v="' + s + '" aria-pressed="' + (v === s) + '">' + h('o_' + s) + '</button>'; }).join('') + '</div></div>';
  }
  function shopFields(s) {
    return field('c-name', 'c_name', s.name, 'maxlength="40" autocomplete="organization"') + field('c-phone', 'c_phone', s.phone ? C.showPhone(s.phone) : '', 'type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="05 / 06 / 07"') + wilayaField('c-wilaya', s.wilaya, 'c_city');
  }
  function langButtons() {
    return [['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']].map(function (l) { return '<button type="button" lang="' + l[0] + '" data-do="lang" data-v="' + l[0] + '" aria-pressed="' + (lang === l[0]) + '">' + l[1] + '</button>'; }).join('');
  }
  function qty(act, id, n) {
    return '<span class="qty"><button type="button" class="ib" data-do="' + act + '" data-id="' + id + '" data-n="-1" aria-label="−1">' + ICON('minus') + '</button><output>' + n + '</output><button type="button" class="ib" data-do="' + act + '" data-id="' + id + '" data-n="1" aria-label="+1">' + ICON('plus') + '</button></span>';
  }
  function val(id) { var e = $(id); return e ? e.value.trim() : ''; }
  function check(rules) {   // [[id, ok, message key]…]; marks the wrong fields and moves to the first one
    var first = null;
    document.querySelectorAll('.err[data-e]').forEach(function (e) { e.remove(); });
    rules.forEach(function (r) {
      var e = $(r[0]); if (!e) return;
      e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby');
      if (r[1]) return;
      var m = document.createElement('span'); m.className = 'err'; m.dataset.e = 1; m.id = r[0] + '-e'; m.textContent = t(r[2]);
      (e.closest('.f') || e).append(m); e.setAttribute('aria-invalid', 'true'); e.setAttribute('aria-describedby', m.id);
      first = first || e;
    });
    if (first) { first.focus(); first.scrollIntoView({ block: 'center' }); }
    return !first;
  }

  // ---------- sheets ----------
  var views = {
    order: function (a) {
      var o = find(S.orders, a.id); if (!o) return null;
      var hist = C.history(S.orders, o.phone, o.id), open = C.OPEN.indexOf(o.status) >= 0, m = C.margin(o), back = o.status === 'returned';
      var sup = o.items.map(function (i) { return find(S.products, i.pid); }).filter(function (p) { return p && p.sup; })[0];
      return {
        title: esc(o.name), body:
          '<div><span class="pill ' + o.status + '">' + h('s_' + o.status) + '</span> <span class="hint">' + new Date(o.at).toLocaleDateString(lang === 'ar' ? 'ar-DZ-u-nu-latn' : lang === 'fr' ? 'fr-DZ' : 'en-GB', { day: 'numeric', month: 'long' }) + '</span></div>'
          + (hist.returned && open ? '<div class="warn">' + ICON('warn') + '<span>' + h('o_warn', { n: hist.returned }) + '. ' + h('o_warn_tip') + '</span></div>' : hist.paid && open ? '<div class="warn ok">' + ICON('check') + '<span>' + h('o_good', { n: hist.paid }) + '</span></div>' : '')
          + (o.status === 'new' ? o.items.map(function (i) {
            var p = find(S.products, i.pid), l = p ? C.left(p, S.orders) : null;
            return l != null && l < i.qty ? '<div class="warn">' + ICON('warn') + '<span>' + h('o_stock', { n: l, p: i.name }) + '</span></div>' : '';
          }).join('') : '')
          + '<div class="sum"><div><span>' + h('o_phone') + '</span><b>' + (o.phone ? phone(o.phone) : '–') + '</b></div><div><span>' + h('o_wilaya') + '</span><b>' + esc(wilaya(o.wilaya) || '–') + '</b></div>' + (o.address ? '<div><span>' + h('o_address') + '</span><b>' + esc(o.address) + '</b></div>' : '') + '<div><span>' + h('o_ship') + '</span><b>' + h('o_' + o.ship) + '</b></div>' + (o.note ? '<div><span>' + h('o_note') + '</span><b>' + esc(o.note) + '</b></div>' : '') + '</div>'
          + '<div class="sum">' + o.items.map(function (i) { return '<div><span>' + esc(i.name) + ' ×' + i.qty + '</span><b>' + hm(i.price * i.qty) + '</b></div>'; }).join('') + '<div><span>' + h('o_ship') + '</span><b>' + hm(o.fee) + '</b></div><div class="t"><span>' + h('o_total') + '</span><b>' + hm(C.total(o)) + '</b></div><div class="t' + (back || m < 0 ? ' l' : '') + '"><span>' + h(back ? 'o_lost' : 'o_you') + '</span><b>' + hm(back ? -o.returnCost : m) + '</b></div></div>'
          + (o.phone ? '<div class="stack"><h3>' + h('o_msg') + '</h3><div class="seg">' + ['confirm', 'shipped', 'thanks'].map(function (k) { return '<button data-do="msg" data-id="' + o.id + '" data-v="' + k + '">' + h('x_' + k) + '</button>'; }).join('') + (sup ? '<button data-do="msg" data-id="' + o.id + '" data-v="supplier">' + h('o_supplier') + '</button>' : '') + '</div></div>' : '')
          + '<div class="two"><button class="btn s sm" data-do="edit-order" data-id="' + o.id + '">' + h('edit') + '</button><button class="btn bad sm" data-do="del-order" data-id="' + o.id + '">' + h('del') + '</button></div>',
        foot: open ? '<button class="btn w" data-do="next" data-id="' + o.id + '">' + ICON('check') + h('n_' + C.NEXT[o.status]) + '</button>' + '<button class="btn s w" data-do="' + (o.status === 'shipped' ? 'open-return' : 'cancel-order') + '" data-id="' + o.id + '">' + h(o.status === 'shipped' ? 'n_returned' : 'n_cancel') + '</button>'
          : '<button class="btn s w" data-do="reopen" data-id="' + o.id + '">' + h('n_reopen') + '</button>'
      };
    },
    return: function (a) {
      return { title: h('n_returned'), body: '<form id="f-return" data-form="return" data-id="' + a.id + '" novalidate>' + numField('b-cost', 'o_retcost', S.shop.returnCost) + '</form>', foot: '<button class="btn w" form="f-return">' + h('save') + '</button>' };
    },
    orderForm: function () {
      var o = form, g = 0;
      S.products.forEach(function (p) { g += (o.cart[p.id] || 0) * (o.prices[p.id] == null ? p.price : o.prices[p.id]); });
      return {
        title: h(o.id ? 'edit' : 'q_order'), body: (o.hint ? '<div class="warn ok"><span>' + h(o.hint) + '</span></div>' : '') + (o.missing ? '<div class="warn">' + ICON('warn') + '<span>' + h('p_missing') + '</span></div>' : '')
          + '<form id="f-order" class="stack" data-form="order" novalidate>' + field('o-name', 'o_name', o.name, 'maxlength="50" autocomplete="off"') + field('o-phone', 'o_phone', o.phone ? C.showPhone(o.phone) : '', 'type="tel" inputmode="tel" dir="ltr" autocomplete="off" placeholder="05 / 06 / 07"')
          + wilayaField('o-wilaya', o.wilaya) + field('o-address', 'o_address', o.address, 'maxlength="120" autocomplete="off"') + shipField('o', o.ship) + numField('o-fee', 'o_fee', o.fee)
          + '<div class="f" id="o-items" tabindex="-1"><span>' + h('o_items') + '</span><div>' + (S.products.length ? S.products.map(function (p) {
            return '<div class="pick">' + pic(p) + '<div><b>' + esc(p.name) + '</b><span>' + hm(o.prices[p.id] == null ? p.price : o.prices[p.id]) + '</span></div>' + qty('pick', p.id, o.cart[p.id] || 0) + '</div>';
          }).join('') : '<button type="button" class="btn s w" data-do="new-product">' + h('g_add') + '</button>') + '</div></div>'
          + '<div class="f"><label for="o-note">' + h('o_note') + '</label><textarea id="o-note" maxlength="300" style="min-height:76px">' + esc(o.note) + '</textarea></div></form>',
        foot: '<div class="sum"><div class="t"><span>' + h('o_total') + '</span><b id="o-total">' + hm(g + o.fee) + '</b></div></div><button class="btn w" form="f-order">' + h('save') + '</button>'
      };
    },
    paste: function () {
      return { title: h('p_title'), body: '<p>' + h('p_text') + '</p><form id="f-paste" data-form="paste" novalidate class="stack"><div class="f"><label for="p-text">' + h('p_label') + '</label><textarea id="p-text"></textarea></div></form><button class="btn s" data-do="try-paste">' + h('p_try') + '</button>', foot: '<button class="btn w" form="f-paste">' + h('p_go') + '</button>' };
    },
    productForm: function () {
      var p = form;
      return {
        title: h(p.id ? 'g_edit' : 'g_add'), body: '<form id="f-product" class="stack" data-form="product" novalidate><div class="photo">' + pic(p) + '<div><input id="g-photo" type="file" accept="image/*"><label class="btn s sm" for="g-photo">' + ICON('image') + h(p.photo ? 'g_change' : 'g_take') + '</label></div></div>'
          + field('g-name', 'g_name', p.name, 'maxlength="60" autocomplete="off"') + '<div class="two">' + numField('g-price', 'g_price', p.price) + numField('g-cost', 'g_cost', p.cost) + '</div>' + gain(p.price, p.cost)
          + '<div class="f"><label for="g-stock">' + h('g_stock') + '</label><input id="g-stock" inputmode="numeric" autocomplete="off" value="' + (p.left == null ? '' : p.left) + '"><span class="hint">' + h('g_stock_h') + '</span></div>'
          + (p.sup ? '<p class="hint">' + h('g_from', { n: p.sup.name }) + '</p>' : numField('g-rprice', 'g_rprice', p.rprice, 'g_rprice_h')) + '</form>'
          + (p.id ? '<div class="two"><button class="btn s sm" data-do="poster" data-id="' + p.id + '">' + ICON('image') + h('q_poster') + '</button><button class="btn bad sm" data-do="del-product" data-id="' + p.id + '">' + h('del') + '</button></div>' : ''),
        foot: '<button class="btn w" form="f-product">' + h('save') + '</button>'
      };
    },
    poster: function (a) {
      var p = find(S.products, a.id);
      if (!p) return null;
      return {
        title: h('a_title'), body: '<canvas id="a-canvas" width="1080" height="1350" role="img" aria-label="' + esc(p.name + ', ' + money(p.price)) + '"></canvas>'
          + (S.products.length > 1 ? '<div class="f"><label for="a-pick">' + h('o_items') + '</label><select id="a-pick">' + S.products.map(function (x) { return '<option value="' + x.id + '"' + (x.id === p.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select></div>' : '')
          + '<div class="f"><span>' + h('a_style') + '</span><div class="seg">' + Poster.looks.map(function (l, i) { return '<button class="sw" data-do="look" data-v="' + i + '" aria-label="' + (i + 1) + '" aria-pressed="' + (ui.look === i) + '" style="background:' + l.field + '"></button>'; }).join('') + '</div></div><div class="f"><span>' + h('a_size') + '</span><div class="seg">'
          + '<button data-do="story" data-v="0" aria-pressed="' + !ui.story + '">' + h('a_post') + '</button><button data-do="story" data-v="1" aria-pressed="' + ui.story + '">' + h('a_story') + '</button></div></div>'
          + '<div class="f"><label for="a-text">' + h('a_caption') + '</label><textarea id="a-text">' + esc(caption(p)) + '</textarea></div><button class="btn s" data-do="copy" data-from="a-text">' + ICON('paste') + h('copy') + '</button>',
        foot: '<button class="btn w" data-do="save-poster" data-id="' + p.id + '">' + ICON('image') + h(canShare() ? 'a_share' : 'a_save') + '</button>',
        after: function () { drawPoster(p); }
      };
    },
    msg: function (a) {
      var o = find(S.orders, a.id); if (!o) return null;
      var l = ui.msgLang || (lang === 'fr' ? 'fr' : 'ar'), sup = a.k === 'supplier', to = o.phone, text = sup ? null : message(o, a.k, l);
      if (sup) {
        var first = o.items.map(function (i) { return find(S.products, i.pid); }).filter(function (p) { return p && p.sup; })[0];
        if (!first) return null;
        to = first.sup.phone; text = message(o, 'supplier', l, first.sup);
      }
      return {
        title: h(sup ? 'o_supplier' : 'x_' + a.k), body: '<div class="seg">' + [['ar', 'العربية'], ['fr', 'Français']].map(function (x) { return '<button lang="' + x[0] + '" data-do="msg-lang" data-v="' + x[0] + '" aria-pressed="' + (l === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div><div class="f"><label for="x-text">' + h('g_msg') + '</label><textarea id="x-text" style="min-height:230px" lang="' + l + '" dir="' + (l === 'ar' ? 'rtl' : 'ltr') + '">' + esc(text) + '</textarea></div>',
        foot: '<a class="btn w" target="_blank" rel="noopener" data-wa="' + to + '" data-from="x-text" href="' + esc(wa(to, text)) + '">' + ICON('chat') + h('g_wa') + '</a><button class="btn s w" data-do="copy" data-from="x-text">' + h('copy') + '</button>'
      };
    },
    link: function () {
      var url = location.href.split('#')[0] + '#' + C.shopCode(S.shop, selling());
      return {
        title: h('l_title'), body: '<p>' + h('l_text') + '</p>' + (hosted ? '<div class="code" id="l-url">' + esc(url) + '</div><button class="btn s" data-do="copy" data-from="l-url">' + ICON('paste') + h('copy') + '</button>' : '<div class="warn ok"><span>' + h('l_preview') + '</span></div>') + '<p class="hint">' + h('l_nophoto') + '</p>',
        foot: '<button class="btn w" data-do="see-store">' + h('l_see') + '</button>'
      };
    },
    mine: function () {
      var ok = S.products.some(function (p) { return p.rprice > 0; }), text = ok ? C.resellCode(S.shop, S.products) : '';
      return ok ? { title: h('r_mine'), body: '<p>' + h('r_mine_t') + '</p><div class="code" id="m-code">' + esc(text) + '</div>', foot: '<button class="btn w" data-do="copy" data-from="m-code">' + ICON('paste') + h('copy') + '</button>' }
        : { title: h('r_mine'), body: '<p>' + h('r_mine_none') + '</p>', foot: '<button class="btn w" data-do="tab" data-v="products">' + h('t_products') + '</button>' };
    },
    resell: function (a) {
      if (!a.data) return { title: h('r_title'), body: '<p>' + h('r_text') + '</p><form id="f-resell" data-form="resell" novalidate><div class="f"><label for="r-code">' + h('r_label') + '</label><textarea id="r-code" dir="ltr"></textarea></div></form><button class="btn s" data-do="try-resell">' + h('r_try') + '</button>', foot: '<button class="btn w" form="f-resell">' + h('r_read') + '</button>' };
      return {
        title: esc(a.data.name), body: '<form id="f-margin" data-form="margin" novalidate class="stack"><p>' + h('r_margin') + '</p>' + a.data.items.map(function (p, i) {
          return '<div class="pick">' + pic(p) + '<div><b>' + esc(p.name) + '</b><span id="r-s' + i + '">' + h('r_you', { a: money(p.cost), b: money(p.cost + a.margin[i]) }) + '</span></div><div class="with" style="width:128px"><input id="r-m' + i + '" data-margin="' + i + '" inputmode="numeric" aria-label="' + h('r_margin') + '" value="' + a.margin[i] + '"><span>' + h('da') + '</span></div></div>';
        }).join('') + '</form>', foot: '<button class="btn w" form="f-margin">' + h('r_add') + '</button>'
      };
    },
    open: function () {
      return { title: h('new_title'), body: '<p>' + h('new_text') + '</p><form id="f-open" class="stack" data-form="open" novalidate>' + shopFields({ name: '', phone: '', wilaya: 0 }) + '</form>', foot: '<button class="btn w" form="f-open">' + h('w_start') + '</button>' };
    },
    wipe: function () { return { title: h('c_wipe'), body: '<p>' + h('c_wipe_q') + '</p>', foot: '<button class="btn bad w" data-do="wipe">' + h('c_wipe_yes') + '</button><button class="btn s w" data-do="close">' + h('cancel') + '</button>' }; },
    sent: function (a) {
      return { title: h('k_send'), body: '<div class="f"><label for="z-text">' + h('g_msg') + '</label><textarea id="z-text" style="min-height:260px" readonly>' + esc(a.text) + '</textarea></div>', foot: '<a class="btn w" target="_blank" rel="noopener" href="' + esc(wa(a.to, a.text)) + '">' + ICON('chat') + h('g_wa') + '</a><button class="btn s w" data-do="copy" data-from="z-text">' + h('copy') + '</button>' };
    }
  };
  function gain(price, cost) { var g = price - cost; return '<div class="live' + (g < 0 ? ' l' : '') + '" id="g-gain"><span>' + h(g < 0 ? 'g_loss' : 'g_gain') + '</span><span>' + hm(Math.abs(g)) + '</span></div>'; }
  function selling() { return S.products.filter(function (p) { return C.left(p, S.orders) !== 0; }); }
  function wa(p, text) { return 'https://wa.me/' + C.waNumber(p) + '?text=' + encodeURIComponent(text); }

  // ---------- messages to customers: Algerian Arabic or French ----------
  function message(o, k, l, sup) {
    var m = function (n) { return C.group(n, ' ') + ' ' + tin(l, 'da'); };
    var items = o.items.filter(function (i) { return !sup || (find(S.products, i.pid) || {}).sup && find(S.products, i.pid).sup.phone === sup.phone; });
    var list = items.map(function (i) { return '- ' + i.name + ' × ' + i.qty; }).join('\n'), w = wilaya(o.wilaya, l) || '…', ship = tin(l, 'o_' + o.ship), shop = S.shop.name;
    var ar = {
      confirm: ['السلام عليكم ' + o.name + '، معاك ' + shop + '.', 'وصلتنا الطلبية تاعك:', list, 'التوصيل لـ ' + w + ' (' + ship + '): ' + m(o.fee), 'المجموع: ' + m(C.total(o)) + '، تخلّص كي توصلك.', 'جاوبنا بـ «نعم» باش نبعثوها.'],
      shipped: ['السلام عليكم ' + o.name + '، معاك ' + shop + '.', 'الكولية تاعك خرجت لـ ' + w + '.', 'حضّر ' + m(C.total(o)) + ' كاش، وخلّي تيليفونك مفتوح باش يعيّطلك الموزّع.'],
      thanks: ['شكراً ' + o.name + ' على ثقتك في ' + shop + '.', 'إذا عجبتك السلعة، ابعثلنا تصويرة ولا قول لصحابك. وإذا كان كاش مشكل، جاوبنا هنا.'],
      supplier: ['السلام عليكم ' + (sup ? sup.name : '') + '، عندي طلبية:', list, 'الزبون: ' + o.name, 'التيليفون: ' + o.phone, 'الولاية: ' + w + (o.address ? '، ' + o.address : ''), 'التوصيل: ' + ship, 'الموزّع يقبض من الزبون: ' + m(C.total(o)), 'معاك ' + shop + '، ' + S.shop.phone]
    }, fr = {
      confirm: ['Bonjour ' + o.name + ', ici ' + shop + '.', 'Nous avons bien reçu votre commande :', list, 'Livraison à ' + w + ' (' + ship.toLowerCase() + ') : ' + m(o.fee), 'Total à payer à la livraison : ' + m(C.total(o)), 'Répondez « OUI » pour que nous l’expédiions.'],
      shipped: ['Bonjour ' + o.name + ', ici ' + shop + '.', 'Votre colis est parti pour ' + w + '.', 'Préparez ' + m(C.total(o)) + ' en espèces et gardez votre téléphone allumé : le livreur va vous appeler.'],
      thanks: ['Merci ' + o.name + ' pour votre confiance, de la part de ' + shop + '.', 'Si le produit vous plaît, envoyez-nous une photo ou parlez-en autour de vous. En cas de problème, répondez ici.'],
      supplier: ['Bonjour ' + (sup ? sup.name : '') + ', j’ai une commande :', list, 'Client : ' + o.name, 'Téléphone : ' + o.phone, 'Wilaya : ' + w + (o.address ? ', ' + o.address : ''), 'Livraison : ' + ship.toLowerCase(), 'À encaisser auprès du client : ' + m(C.total(o)), 'De la part de ' + shop + ', ' + S.shop.phone]
    };
    return (l === 'fr' ? fr : ar)[k].filter(Boolean).join('\n');
  }
  function caption(p) {
    return [p.name, money(p.price), t('a_deliv') + '. ' + t('a_cod') + '.', t('a_order') + ' ' + S.shop.phone, S.shop.name].join('\n');
  }
  function orderText(st, o) {
    var sum = 0, lines = o.items.map(function (i) { sum += i.price * i.qty; return '- ' + i.name + ' × ' + i.qty + ': ' + money(i.price * i.qty); });
    return [t('q_order') + ' · ' + st.shop.name].concat(lines, [t('o_ship') + ' (' + t('o_' + o.ship) + '): ' + money(o.fee), t('o_total') + ': ' + money(sum + o.fee), '', o.name, o.phone, [wilaya(o.wilaya), o.address].filter(Boolean).join(', '), '', C.orderCode(o)]).join('\n');
  }

  // ---------- drawing ----------
  function render(keepScroll) {
    var v = $('view'), y = v.scrollTop, bare = route === 'welcome' || route === 'store';
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    v.innerHTML = pages[route](); v.scrollTop = keepScroll ? y : 0;
    $('tabs').hidden = bare;
    $('tabs').innerHTML = bare ? '' : [['home', 't_home', 'home'], ['orders', 't_orders', 'orders'], ['products', 't_products', 'products'], ['money', 't_money', 'money'], ['settings', 't_shop', 'gear']].map(function (x) {
      return '<button data-do="tab" data-v="' + x[0] + '"' + (route === x[0] ? ' aria-current="page"' : '') + '>' + ICON(x[2]) + h(x[1]) + '</button>';
    }).join('');
    $('guide').innerHTML = '<div class="motif"></div><h1>' + h('d_title') + '</h1><p>' + h('d_text') + '</p><h2>' + h('d_try') + '</h2><ol>' + [['products', 'd_1', 'see-store'], ['check', 'd_2', 'g-confirm'], ['image', 'd_3', 'poster'], ['hand', 'd_4', 'open-resell'], ['money', 'd_5', 'g-money']].map(function (x) {
      return '<li><button data-do="' + x[2] + '">' + ICON(x[0]) + h(x[1]) + '</button></li>';
    }).join('') + '</ol><div class="motif"></div>';
    renderSheet();
  }
  function renderSheet(animate) {
    var el = $('sheet'), s = sheets[sheets.length - 1], old = el.querySelector('.body'), y = old && !animate ? old.scrollTop : 0;
    var d = s && views[s.n](s.a || {});
    if (s && !d) { sheets.pop(); return renderSheet(); }
    el.hidden = $('shade').hidden = !d;
    $('view').inert = $('tabs').inert = !!d;
    if (!d) { el.innerHTML = ''; if (opener && opener.isConnected) opener.focus({ preventScroll: true }); opener = null; return; }
    el.innerHTML = '<header>' + (sheets.length > 1 ? '<button class="ib" data-do="close" aria-label="' + h('close') + '"' + (lang === 'ar' ? ' style="transform:scaleX(-1)"' : '') + '>' + ICON('back') + '</button>' : '') + '<h2 id="sheet-t">' + d.title + '</h2><button class="ib" data-do="close-all" aria-label="' + h('close') + '">' + ICON('x') + '</button></header><div class="body">' + d.body + '</div>' + (d.foot ? '<footer>' + d.foot + '</footer>' : '');
    el.querySelector('.body').scrollTop = y;
    el.classList.toggle('in', !!animate);
    if (animate) el.focus({ preventScroll: true });
    if (d.after) d.after();
  }
  function open(n, a) { if (!sheets.length) opener = document.activeElement; sheets.push({ n: n, a: a || {} }); renderSheet(true); }
  function swap(n, a) { sheets.pop(); open(n, a); }
  function close(all) { if (all) sheets = []; else sheets.pop(); render(true); }
  function go(r) { sheets = []; opener = null; route = r; render(); $('view').focus({ preventScroll: true }); }
  function toast(k, undo) {
    clearTimeout(toastTimer);
    $('toast').innerHTML = '<div><span>' + h(k) + '</span>' + (undo ? '<button data-do="undo">' + h('undo') + '</button>' : '') + '</div>';
    toastTimer = setTimeout(function () { $('toast').innerHTML = ''; undoState = null; }, undo ? 7000 : 3500);
  }
  function change(fn, k, undo) { undoState = undo ? JSON.stringify(S) : null; fn(); save(); toast(k, undo); }

  // ---------- poster ----------
  function canShare() { try { return hosted && !!navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] }); } catch (e) { return false; } }
  var drawing = 0;
  function drawPoster(p) {
    var mine = ++drawing, c = document.createElement('canvas');
    return Poster.draw(c, {
      name: p.name, price: money(p.price).replace(/\u202F/g, '\u00A0'), src: p.photo || ART.uri(p.art, p.color), shop: S.shop.name, phone: C.showPhone(S.shop.phone),
      lines: [t('a_deliv'), t('a_cod')], order: t('a_order'), rtl: lang === 'ar', look: ui.look, story: ui.story
    }).then(function () {
      var out = $('a-canvas'); if (mine !== drawing || !out) return;
      out.width = c.width; out.height = c.height; out.getContext('2d').drawImage(c, 0, 0);
    }).catch(function () { toast('g_photo_bad'); });
  }
  async function saveFile(name, blob) {
    if (window.claude && window.claude.use) {
      var d = await window.claude.use('downloads'); if (!d) throw new Error('no downloads');
      return d.save({ filename: name, data: blob });
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }
  function readPhoto(file) {
    return createImageBitmap(file).then(function (b) {
      var s = Math.min(b.width, b.height), n = Math.min(900, s), c = document.createElement('canvas'); c.width = c.height = n;
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, n, n);
      return c.toDataURL('image/jpeg', .8);
    });
  }

  // ---------- working copies ----------
  function newForm(o) { return Object.assign({ id: '', name: '', phone: '', wilaya: 0, address: '', ship: 'home', fee: S.shop.feeHome, note: '', cart: {}, prices: {} }, o); }
  function keepOrder() { if (!$('o-name')) return; form.name = val('o-name'); form.phone = val('o-phone'); form.wilaya = +val('o-wilaya'); form.address = val('o-address'); form.fee = C.toInt(val('o-fee')); form.note = val('o-note'); }
  function keepProduct() { if (!$('g-name')) return; form.name = val('g-name'); form.price = C.toInt(val('g-price')); form.cost = C.toInt(val('g-cost')); form.left = val('g-stock') === '' ? null : C.toInt(val('g-stock')); if ($('g-rprice')) form.rprice = C.toInt(val('g-rprice')); }
  function keepStore() { if (!$('k-name')) return; store.name = val('k-name'); store.phone = val('k-phone'); store.wilaya = +val('k-wilaya'); store.address = val('k-address'); }
  function editOrder(o) {
    var f = newForm({ id: o.id, name: o.name, phone: o.phone, wilaya: o.wilaya, address: o.address, ship: o.ship, fee: o.fee, note: o.note });
    o.items.forEach(function (i) { f.cart[i.pid] = i.qty; f.prices[i.pid] = i.price; });
    return f;
  }
  function openStore(shop, products, own) { store = { shop: shop, products: products, own: own, cart: {}, name: '', phone: '', wilaya: 0, address: '', ship: 'home' }; go('store'); }
  function loadResell(text) {
    var d = C.readResell(text); if (!d) return false;
    swap('resell', { data: d, margin: d.items.map(function (p) { return Math.max(100, p.price > p.cost ? p.price - p.cost : Math.round(p.cost * .25 / 50) * 50); }) });
    return true;
  }
  function need() { if (!S) { S = sampleShop(lang, Date.now()); save(); } if (route === 'store' || route === 'welcome') route = 'home'; }

  // ---------- actions ----------
  var act = {
    tab: function (d) { ui.q = ''; go(d.v); },
    lang: function (d) {
      lang = d.v; put('lang', lang); ui.msgLang = null;
      if (S && S.sample) {   // the sample speaks the chosen language too; anything typed by hand stays as it is
        var s = sampleShop(lang, Date.now()), name = {}; s.products.forEach(function (p) { name[p.id] = p.name; });
        S.shop.name = s.shop.name; S.products.forEach(function (p) { if (name[p.id]) p.name = name[p.id]; });
        S.orders.forEach(function (o) { var x = find(s.orders, o.id); if (x) o.name = x.name; o.items.forEach(function (i) { if (name[i.pid]) i.name = name[i.pid]; }); });
        save();
        if (store && store.own) { store.shop = S.shop; store.products = selling(); }
      }
      render(true);
    },
    sample: function () { S = sampleShop(lang, Date.now()); save(); go('home'); },
    'open-new': function () { open('open'); },
    'open-paste': function () { need(); open('paste'); },
    'open-link': function () { open('link'); },
    'open-mine': function () { open('mine'); },
    'open-resell': function () { need(); sheets = []; render(true); open('resell'); },
    'open-wipe': function () { open('wipe'); },
    'open-return': function (d) { open('return', { id: d.id }); },
    close: function () { close(); }, 'close-all': function () { close(true); },
    undo: function () { if (undoState) { S = JSON.parse(undoState); undoState = null; save(); $('toast').innerHTML = ''; render(true); } },
    filter: function (d) { ui.filter = d.v; ui.q = ''; if (route === 'orders') render(true); else go('orders'); },
    range: function (d) { ui.range = +d.v; render(true); },
    order: function (d) { open('order', { id: d.id }); },
    'new-order': function () { form = newForm(); open('orderForm'); },
    'edit-order': function (d) { form = editOrder(find(S.orders, d.id)); open('orderForm'); },
    next: function (d) {
      var o = find(S.orders, d.id), to = C.NEXT[o.status];
      change(function () { o.status = to; if (to === 'paid') o.closedAt = Date.now(); }, 'n_' + to, true); render(true);
    },
    'cancel-order': function (d) { change(function () { var o = find(S.orders, d.id); o.status = 'cancelled'; o.closedAt = Date.now(); }, 's_cancelled', true); close(); },
    reopen: function (d) { change(function () { var o = find(S.orders, d.id); o.status = 'new'; o.closedAt = 0; o.returnCost = 0; }, 's_new', true); render(true); },
    'del-order': function (d) { change(function () { S.orders = S.orders.filter(function (o) { return o.id !== d.id; }); }, 'o_deleted', true); close(true); },
    ship: function (d) {
      if (d.ns === 'k') { keepStore(); store.ship = d.v; return render(true); }
      keepOrder(); form.ship = d.v; form.fee = d.v === 'desk' ? S.shop.feeDesk : S.shop.feeHome; renderSheet();
    },
    pick: function (d) { keepOrder(); form.cart[d.id] = Math.max(0, Math.min(99, (form.cart[d.id] || 0) + +d.n)); renderSheet(); },
    cart: function (d) { keepStore(); store.cart[d.id] = Math.max(0, Math.min(99, (store.cart[d.id] || 0) + +d.n)); render(true); },
    msg: function (d) { open('msg', { id: d.id, k: d.v }); },
    'msg-lang': function (d) { ui.msgLang = d.v; renderSheet(); },
    'try-paste': function () { $('p-text').value = t('p_example'); $('p-text').focus(); },
    'try-resell': function () { loadResell(sampleSupplier(lang)); },
    'new-product': function () { form = { id: '', name: '', price: 0, cost: 0, left: null, rprice: 0, photo: null, art: '', color: S.products.length % 4, sup: null }; open('productForm'); },
    product: function (d) { var p = find(S.products, d.id); form = Object.assign({}, p, { left: C.left(p, S.orders) }); open('productForm'); },
    'del-product': function (d) { change(function () { S.products = S.products.filter(function (p) { return p.id !== d.id; }); }, 'g_deleted', true); close(true); },
    poster: function (d) { need(); var p = d.id || (S.products[0] || {}).id; if (!p) return toast('a_first'); if (!d.id) { sheets = []; render(true); } open('poster', { id: p }); },
    look: function (d) { ui.look = +d.v; keepCaption(); }, story: function (d) { ui.story = d.v === '1'; keepCaption(); },
    'save-poster': async function (d) {
      var p = find(S.products, d.id), c = document.createElement('canvas'); await drawPoster(p);
      var src = $('a-canvas'); if (!src) return; c = src;
      c.toBlob(async function (b) {
        var name = 'nbi3-poster.png';
        try {
          if (canShare()) await navigator.share({ files: [new File([b], name, { type: 'image/png' })], text: val('a-text') });
          else { await saveFile(name, b); toast('a_saved'); }
        } catch (e) { if (!e || e.name !== 'AbortError') toast('a_fail'); }
      }, 'image/png');
    },
    copy: async function (d) {
      var e = $(d.from), text = e.value == null ? e.textContent : e.value;
      try { await navigator.clipboard.writeText(text); toast('copied'); } catch (x) {
        try { if (e.select) e.select(); else getSelection().selectAllChildren(e); if (!document.execCommand('copy')) throw x; toast('copied'); } catch (y) { toast('copy_fail'); }
      }
    },
    'see-store': function () { need(); if (!S.products.length) return toast('a_first'); openStore(S.shop, selling(), true); },
    'store-exit': function () { store = null; go('home'); },
    'g-confirm': function () { need(); sheets = []; var o = S.orders.filter(function (x) { return x.status === 'new'; })[0]; ui.filter = 'all'; route = 'orders'; render(); if (o) open('order', { id: o.id }); },
    'g-money': function () { need(); go('money'); },
    export: async function () {
      try { await saveFile('nbi3-' + new Date().toLocaleDateString('en-CA') + '.json', new Blob([JSON.stringify(S)], { type: 'application/json' })); toast('saved'); } catch (e) { toast('a_fail'); }
    },
    import: function () { $('c-file').click(); },
    wipe: function () { S = null; put('state', null); go('welcome'); }
  };
  function keepCaption() { var v = $('a-text').value; renderSheet(); $('a-text').value = v; }

  // ---------- forms ----------
  var submit = {
    open: function () {
      if (!check([['c-name', val('c-name'), 'e_name'], ['c-phone', C.validPhone(val('c-phone')), 'e_phone'], ['c-wilaya', +val('c-wilaya'), 'e_wilaya']])) return;
      S = { v: 1, sample: false, shop: { name: val('c-name'), phone: C.normPhone(val('c-phone')), wilaya: +val('c-wilaya'), feeHome: 600, feeDesk: 400, returnCost: 300, goal: 20000 }, products: [], orders: [] };
      save(); go('products'); act['new-product']();
    },
    shop: function () {
      if (!check([['c-name', val('c-name'), 'e_name'], ['c-phone', C.validPhone(val('c-phone')), 'e_phone'], ['c-wilaya', +val('c-wilaya'), 'e_wilaya']])) return;
      Object.assign(S.shop, { name: val('c-name'), phone: C.normPhone(val('c-phone')), wilaya: +val('c-wilaya'), feeHome: C.toInt(val('c-home')), feeDesk: C.toInt(val('c-desk')), returnCost: C.toInt(val('c-ret')), goal: C.toInt(val('c-goal')) });
      save(); toast('saved'); render(true);
    },
    paste: function () {
      var text = val('p-text'); if (!check([['p-text', text, 'p_empty']])) return;
      if (/N3R\./.test(text) && loadResell(text)) return;
      var o = C.readOrder(text, S.products, S.shop);
      if (o) { form = newForm(o); form.cart = {}; o.items.forEach(function (i) { form.cart[i.pid] = i.qty; }); form.hint = 'p_found'; }
      else { var c = C.readChat(text, WILAYAS); form = newForm({ phone: c.phone, wilaya: c.wilaya, note: text.slice(0, 300), hint: c.phone || c.wilaya ? 'p_found' : 'p_none' }); }
      swap('orderForm');
    },
    order: function () {
      keepOrder();
      var old = form.id && find(S.orders, form.id);
      var items = S.products.filter(function (p) { return form.cart[p.id]; }).map(function (p) {
        var was = old && old.items.filter(function (i) { return i.pid === p.id; })[0];
        return { pid: p.id, name: p.name, price: was ? was.price : p.price, cost: was ? was.cost : p.cost, qty: form.cart[p.id] };
      });
      if (old) items = items.concat(old.items.filter(function (i) { return !find(S.products, i.pid); }));   // products deleted since then stay on the order
      if (!check([['o-name', form.name, 'e_name'], ['o-phone', C.validPhone(form.phone), 'e_phone'], ['o-wilaya', form.wilaya, 'e_wilaya'], ['o-items', items.length, 'e_items']])) return;
      var data = { name: form.name, phone: C.normPhone(form.phone), wilaya: form.wilaya, address: form.address, ship: form.ship, fee: form.fee, note: form.note, items: items };
      if (old) Object.assign(old, data); else S.orders.push(old = Object.assign({ id: uid(), status: 'new', at: Date.now(), closedAt: 0, returnCost: 0 }, data));
      save(); toast('saved'); ui.filter = 'all'; sheets = []; route = 'orders'; render(); open('order', { id: old.id });
    },
    return: function (f) {
      var c = C.toInt(val('b-cost'));
      change(function () { var o = find(S.orders, f.dataset.id); o.status = 'returned'; o.returnCost = c; o.closedAt = Date.now(); }, 's_returned', true); close();
    },
    product: function () {
      keepProduct();
      if (!check([['g-name', form.name, 'e_name'], ['g-price', form.price, 'e_price']])) return;
      var p = { id: form.id || uid(), name: form.name, price: form.price, cost: form.cost, rprice: form.rprice, stock: form.left == null ? null : form.left + (form.id ? C.taken(S.orders, form.id) : 0), photo: form.photo, art: form.art, color: form.color, sup: form.sup };
      var old = form.id && find(S.products, form.id), fresh = !old;
      if (old) Object.assign(old, p); else S.products.unshift(p);
      save(); toast('saved'); sheets = []; route = 'products'; render(!fresh); if (fresh) open('poster', { id: p.id });
    },
    resell: function () { if (!check([['r-code', C.readResell(val('r-code')), 'r_bad']])) return; loadResell(val('r-code')); },
    margin: function () {
      var a = sheets[sheets.length - 1].a;
      change(function () {
        a.data.items.forEach(function (p, i) {
          var id = ('r' + a.data.phone.slice(-6) + p.id).slice(0, 24), old = find(S.products, id);
          var row = { id: id, name: p.name, price: p.cost + a.margin[i], cost: p.cost, rprice: 0, stock: null, photo: null, art: p.art, color: p.color, sup: { name: a.data.name, phone: a.data.phone } };
          if (old) Object.assign(old, row, { photo: old.photo }); else S.products.unshift(row);
        });
      }, 'r_added', true); go('products');
    },
    store: function () {
      keepStore();
      if (!check([['k-name', store.name, 'e_name'], ['k-phone', C.validPhone(store.phone), 'e_phone'], ['k-wilaya', store.wilaya, 'e_wilaya']])) return;
      var o = { name: store.name, phone: C.normPhone(store.phone), wilaya: store.wilaya, address: store.address, ship: store.ship, fee: store.ship === 'desk' ? store.shop.feeDesk : store.shop.feeHome, items: store.products.filter(function (p) { return store.cart[p.id]; }).map(function (p) { return { pid: p.id, name: p.name, price: p.price, qty: store.cart[p.id] }; }) };
      var text = orderText(store, o);
      if (store.own) {   // seller trying their own shop: the message takes the same road back in, without WhatsApp
        var back = C.readOrder(text, S.products, S.shop); delete back.missing;
        var row = Object.assign({ id: uid(), status: 'new', note: '', at: Date.now(), closedAt: 0, returnCost: 0 }, back);
        S.orders.push(row); save(); store = null; ui.filter = 'all'; route = 'orders'; sheets = []; render(); toast('k_demo'); open('order', { id: row.id }); return;
      }
      open('sent', { to: store.shop.phone, text: text });
    }
  };

  // ---------- events ----------
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-do]');
    if (b && act[b.dataset.do]) { e.preventDefault(); act[b.dataset.do](b.dataset, b); return; }
    var w = e.target.closest('[data-wa]');   // the message may have been edited since the link was made
    if (w) w.href = wa(w.dataset.wa, $(w.dataset.from).value);
    if (e.target.id === 'shade') close(true);
  });
  document.addEventListener('submit', function (e) { e.preventDefault(); var f = e.target.dataset.form; if (submit[f]) submit[f](e.target); });
  document.addEventListener('input', function (e) {
    var id = e.target.id;
    if (id === 'q') { ui.q = e.target.value; var p = e.target.selectionStart; render(true); $('q').focus(); try { $('q').setSelectionRange(p, p); } catch (x) { /* not supported */ } }
    if (id === 'g-price' || id === 'g-cost') $('g-gain').outerHTML = gain(C.toInt(val('g-price')), C.toInt(val('g-cost')));
    if (id === 'o-fee') { var g = 0; S.products.forEach(function (x) { g += (form.cart[x.id] || 0) * (form.prices[x.id] == null ? x.price : form.prices[x.id]); }); $('o-total').innerHTML = hm(g + C.toInt(e.target.value)); }
    if (e.target.dataset.margin) { var a = sheets[sheets.length - 1].a, i = +e.target.dataset.margin; a.margin[i] = C.toInt(e.target.value); $('r-s' + i).textContent = t('r_you', { a: money(a.data.items[i].cost), b: money(a.data.items[i].cost + a.margin[i]) }); }
  });
  document.addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (e.target.id === 'a-pick') { sheets[sheets.length - 1].a.id = e.target.value; renderSheet(); $('a-pick').focus(); }
    if (e.target.id === 'g-photo' && f) { keepProduct(); readPhoto(f).then(function (u) { form.photo = u; renderSheet(); }).catch(function () { toast('g_photo_bad'); }); }
    if (e.target.id === 'c-file' && f) f.text().then(function (x) { var d = clean(JSON.parse(x)); if (!d) throw 0; S = d; save(); go('home'); toast('c_import_ok'); }).catch(function () { toast('c_import_bad'); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sheets.length) { e.preventDefault(); close(); }
    if (e.key === 'Tab' && sheets.length) {   // keep the keyboard inside the open sheet
      var f = [].filter.call($('sheet').querySelectorAll('button,a[href],input,select,textarea'), function (x) { return x.offsetParent && !x.disabled; }), a = document.activeElement;
      if (!f.length) return;
      if (e.shiftKey && (a === f[0] || a === $('sheet'))) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  function fromHash() {
    var x = decodeURIComponent(location.hash.slice(1)), s = C.readShop(x);
    if (s) { openStore(s, s.products, false); return true; }
    if (/^N3S\./.test(x)) { setTimeout(function () { toast('k_bad'); }, 300); return false; }
    if (/^N3R\./.test(x) && S) { go('products'); open('resell'); loadResell(x); return true; }
    return false;
  }
  addEventListener('hashchange', function () { try { fromHash(); } catch (e) { /* not one of ours */ } });

  // ---------- start ----------
  async function start(kept) {
    await openDb();
    var pref = (navigator.languages || [navigator.language || 'ar']).map(function (l) { return l.slice(0, 2); }).filter(function (l) { return LANGS.indexOf(l) >= 0; })[0];
    lang = LANGS.indexOf(await get('lang')) >= 0 ? await get('lang') : pref || 'ar';
    S = clean(await get('state'));
    if (!S && preview) S = sampleShop(lang, Date.now());   // a preview opens on a working shop
    route = S ? 'home' : 'welcome';
    var linked = false; try { linked = fromHash(); } catch (e) { /* not one of ours */ }
    if (!linked) {
      if (S && kept && pages[kept.route] && ['store', 'welcome'].indexOf(kept.route) < 0) { route = kept.route; form = kept.form || null; Object.assign(ui, kept.ui); sheets = (kept.sheets || []).filter(function (s) { return views[s.n] && (form || !/Form$/.test(s.n)); }); }
      render();
    }
    if (hosted && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () { /* still works online */ });
    if (hosted && navigator.storage && navigator.storage.persist && S && !S.sample) navigator.storage.persist();
  }
  var hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(function () {
    var top = sheets.length && sheets[sheets.length - 1].n;
    if (top === 'orderForm') keepOrder(); if (top === 'productForm') keepProduct();
    return JSON.parse(JSON.stringify({ route: route, sheets: sheets, form: form, ui: ui }));
  });
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
