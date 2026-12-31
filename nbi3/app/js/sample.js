// The sample shop. Names are invented and the numbers use the 0500 prefix, which is not one the mobile operators use.
function sampleShop(lang, now) {
  var L = function (ar, fr, en) { return { ar: ar, fr: fr, en: en }[lang]; };
  var H = 36e5, D = 24 * H;
  var products = [
    { id: 'p1', name: L('علبة مقروط بالعسل', 'Boîte de makrout au miel', 'Box of honey makrout'), price: 1800, cost: 1050, rprice: 1400, stock: null, art: 'makrout', color: 0 },
    { id: 'p2', name: L('زلافة فخار قبائلية', 'Bol en poterie kabyle', 'Kabyle pottery bowl'), price: 2400, cost: 1300, rprice: 1900, stock: 14, art: 'bowl', color: 1 },
    { id: 'p3', name: L('مناقش فضة ومرجان', 'Boucles argent et corail', 'Silver and coral earrings'), price: 4500, cost: 2900, rprice: 0, stock: 9, art: 'earrings', color: 3 },
    { id: 'p4', name: L('قفة حلفاء باليد', 'Couffin tressé main', 'Hand-woven basket bag'), price: 3200, cost: 1900, rprice: 2600, stock: 11, art: 'bag', color: 0 },
    { id: 'p5', name: L('زيت زيتون 1 لتر', 'Huile d’olive 1 L', 'Olive oil, 1 litre'), price: 1500, cost: 1100, rprice: 0, stock: 24, art: 'oil', color: 1 },
    { id: 'p6', name: L('جبة قبائلية', 'Robe kabyle', 'Kabyle dress'), price: 8500, cost: 5800, rprice: 7200, stock: null, art: 'dress', color: 2 }
  ].map(function (p) { p.photo = null; p.sup = null; return p; });
  var who = [
    L('أمينة', 'Amina', 'Amina'), L('سمير', 'Samir', 'Samir'), L('ياسمين', 'Yasmine', 'Yasmine'), L('كريم', 'Karim', 'Karim'),
    L('نوال', 'Nawel', 'Nawel'), L('رشيد', 'Rachid', 'Rachid'), L('ليليا', 'Lilia', 'Lilia'), L('حكيم', 'Hakim', 'Hakim')
  ];
  // [status, customer, wilaya, [[product, qty]…], hours since ordered, hours since closed, ship]
  var rows = [
    ['new', 0, 31, [[0, 2]], 1, 0, 'home'],
    ['new', 3, 25, [[1, 1], [4, 2]], 5, 0, 'desk'],
    ['confirmed', 2, 16, [[3, 1]], 20, 0, 'home'],
    ['shipped', 4, 19, [[5, 1]], 52, 0, 'home'],
    ['shipped', 1, 23, [[0, 3]], 60, 0, 'desk'],
    ['paid', 5, 16, [[2, 1]], 110, 30, 'home'],
    ['paid', 6, 9, [[0, 2], [1, 1]], 150, 70, 'home'],
    ['paid', 7, 15, [[3, 2]], 230, 140, 'desk'],
    ['returned', 3, 47, [[2, 1]], 330, 200, 'home'],
    ['paid', 0, 31, [[5, 1]], 360, 250, 'home'],
    ['paid', 2, 16, [[0, 4]], 470, 380, 'home'],
    ['paid', 4, 6, [[1, 2]], 560, 470, 'desk'],
    ['paid', 1, 23, [[4, 3], [0, 1]], 680, 590, 'home'],
    ['paid', 5, 16, [[3, 1]], 830, 740, 'home'],
    ['returned', 6, 30, [[1, 1]], 960, 800, 'home'],
    ['paid', 7, 15, [[5, 1]], 1010, 930, 'home'],
    ['paid', 2, 16, [[0, 3]], 1180, 1090, 'desk'],
    ['paid', 0, 31, [[1, 1]], 1330, 1240, 'home']
  ];
  var orders = rows.map(function (r, i) {
    return {
      id: 's' + i, status: r[0], name: who[r[1]], phone: '050000001' + r[1], wilaya: r[2], address: '', ship: r[6],
      fee: r[6] === 'desk' ? 400 : 600, note: '', at: now - r[4] * H, closedAt: r[0] === 'paid' || r[0] === 'returned' ? now - r[5] * H : 0,
      returnCost: r[0] === 'returned' ? 300 : 0,
      items: r[3].map(function (x) { var p = products[x[0]]; return { pid: p.id, name: p.name, price: p.price, cost: p.cost, qty: x[1] }; })
    };
  });
  return {
    v: 1, sample: true,
    shop: { name: L('دار لينة', 'Dar Lina', 'Dar Lina'), phone: '0500000001', wilaya: 16, feeHome: 600, feeDesk: 400, returnCost: 300, goal: 25000 },
    products: products, orders: orders
  };
}
function sampleSupplier(lang) {
  var L = function (ar, fr, en) { return { ar: ar, fr: fr, en: en }[lang]; };
  return Core.resellCode({ name: L('ورشة تجريبية', 'Atelier Exemple', 'Sample Workshop'), phone: '0500000009' }, [
    { id: 'q1', name: L('صابون طبيعي', 'Savon naturel', 'Natural soap'), rprice: 350, price: 600, art: 'soap', color: 1 },
    { id: 'q2', name: L('فنار نحاس', 'Lanterne en cuivre', 'Copper lantern'), rprice: 2800, price: 4000, art: 'lamp', color: 0 },
    { id: 'q3', name: L('قفة حلفاء كبيرة', 'Grand couffin', 'Large basket bag'), rprice: 2100, price: 3000, art: 'bag', color: 2 }
  ]);
}
