// Draws a product poster on a canvas, ready for Instagram, Facebook, TikTok or a WhatsApp status.
var Poster = (function () {
  var LOOK = [
    { field: '#1738B8', ink: '#FFFFFF', tag: '#FFC531', tagInk: '#141A3A' },
    { field: '#FFC531', ink: '#141A3A', tag: '#1738B8', tagInk: '#FFFFFF' },
    { field: '#D63A22', ink: '#FFFFFF', tag: '#FFC531', tagInk: '#141A3A' },
    { field: '#F3E9D8', ink: '#141A3A', tag: '#D63A22', tagInk: '#FFFFFF' }
  ];
  function image(src) {
    return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; });
  }
  function wrap(c, text, width, max) {
    var out = [], line = '';
    text.split(/\s+/).forEach(function (w) {
      var t = line ? line + ' ' + w : w;
      if (line && c.measureText(t).width > width) { out.push(line); line = w; } else line = t;
    });
    out.push(line);
    if (out.length > max) { out = out.slice(0, max); out[max - 1] += '…'; }
    return out;
  }
  // Shrinks the type until the words fit the width, so long names never run off the poster.
  function fit(c, text, face, size, width) {
    do { c.font = size + 'px ' + face; } while (c.measureText(text).width > width && (size -= 2) > 20);
    return size;
  }
  function motif(c, y, w) {
    var u = 90, h = 36, tri = function (x, a, b, dy, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x - a, y + dy + b); c.lineTo(x, y + dy); c.lineTo(x + a, y + dy + b); c.closePath(); c.fill(); };
    var dia = function (x, cy, a, b, col) { c.fillStyle = col; c.beginPath(); c.moveTo(x, cy - b); c.lineTo(x + a, cy); c.lineTo(x, cy + b); c.lineTo(x - a, cy); c.closePath(); c.fill(); };
    c.fillStyle = '#0F2787'; c.fillRect(0, y, w, h);
    for (var x = u / 4; x < w + u; x += u / 2) { tri(x, 22.5, h, 0, '#FFC531'); dia(x, y + 24, 8, 10, '#D63A22'); dia(x + u / 4, y + 9, 6, 8, '#FFFFFF'); }
  }
  // o: {name, price, src, shop, phone, lines:[…], order, rtl, look, story}
  async function draw(canvas, o) {
    var W = 1080, H = o.story ? 1920 : 1350, L = LOOK[o.look % 4], c = canvas.getContext('2d');
    var disp = 'Lalezar, Readex, Tahoma', text = 'Readex, Tahoma';
    try { await Promise.all([document.fonts.load('60px Lalezar', 'نبيع A1'), document.fonts.load('600 40px Readex', 'نبيع A1')]); } catch (e) { /* system font instead */ }
    var pic = await image(o.src);
    canvas.width = W; canvas.height = H;
    c.direction = o.rtl ? 'rtl' : 'ltr';
    var M = 72, X = o.rtl ? W - M : M;
    c.fillStyle = L.field; c.fillRect(0, 0, W, H);

    // The words decide how much height the photo can have, so nothing ever overlaps.
    c.textAlign = 'start'; c.textBaseline = 'alphabetic';
    var room = W - 2 * M, big = o.story, size = big ? 112 : 96;
    c.font = size + 'px ' + disp;
    var lines = wrap(c, o.name, room, 2);
    if (lines.length > 1) size = big ? 96 : 80;
    lines.forEach(function (l) { size = Math.min(size, fit(c, l, disp, size, room)); });
    var tagH = big ? 160 : 124, info = big ? o.lines : [o.lines.join('  ·  ')], fs = big ? 46 : 38, foot = big ? 300 : 178;
    info.forEach(function (l) { c.font = '500 ' + fs + 'px ' + text; fs = Math.min(fs, Math.floor(fs * Math.min(1, room / c.measureText(l).width))); });
    var gap = big ? 44 : 26, need = gap * 1.2 + lines.length * size * 1.04 + gap + tagH + gap + info.length * fs * 1.5 + foot;
    var ph = Math.round(H - 36 - need);

    var k = Math.max(W / pic.width, ph / pic.height), iw = pic.width * k, ih = pic.height * k;
    c.save(); c.beginPath(); c.rect(0, 0, W, ph); c.clip();
    c.drawImage(pic, (W - iw) / 2, (ph - ih) / 2, iw, ih); c.restore();
    motif(c, ph, W);

    c.fillStyle = L.ink; c.font = size + 'px ' + disp;
    var y = ph + 36 + gap * 1.2;
    lines.forEach(function (l) { c.fillText(l, X, y + size * .8); y += size * 1.04; });
    y += gap;
    var ps = fit(c, o.price, disp, big ? 116 : 92, room - 80), tw = c.measureText(o.price).width + 72;
    c.fillStyle = L.tag; c.fillRect(o.rtl ? X - tw : X, y, tw, tagH);
    c.fillStyle = L.tagInk; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(o.price, o.rtl ? X - tw / 2 : X + tw / 2, y + tagH / 2 + ps * .04);
    c.textAlign = 'start'; c.textBaseline = 'alphabetic'; c.fillStyle = L.ink; y += tagH + gap;
    c.font = '500 ' + fs + 'px ' + text;
    info.forEach(function (l) { c.fillText(l, X, y + fs); y += fs * 1.5; });

    // foot: who sells it, how to order, and the small mark that brings the next seller
    var fy = H - (big ? 130 : 56);
    fit(c, o.shop, disp, big ? 68 : 60, 560); c.fillText(o.shop, X, fy - 56);
    c.font = '500 36px ' + text; c.fillText(o.order + ' \u2066' + o.phone + '\u2069', X, fy);
    c.textAlign = 'end'; c.font = '50px ' + disp; c.fillText('نبيع Nbi3', o.rtl ? M : W - M, fy - 56);
  }
  return { draw: draw, looks: LOOK };
})();
