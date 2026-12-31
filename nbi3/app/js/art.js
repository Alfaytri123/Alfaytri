// Flat product drawings, used for sample products and for products without a photo.
var FIELD = ['#1738B8', '#FFC531', '#D63A22', '#F3E9D8'];
var ART = (function () {
  var S = 'rgba(20,26,58,.18)';
  var d = {
    makrout: function () {
      var c = function (x, y) {
        return '<g transform="translate(' + x + ' ' + y + ')"><path d="M0 26 34 6 68 26 34 46Z" fill="#E9B067"/><path d="M0 26 34 46v18L0 44Z" fill="#C07F35"/><path d="M68 26 34 46v18l34-20Z" fill="#A66726"/><path d="M12 26 34 13l22 13-22 13Z" fill="none" stroke="#C98A3E" stroke-width="3"/><path d="M0 34 34 54v5L0 39ZM68 34 34 54v5l34-20Z" fill="#6B3417"/></g>';
      };
      return '<ellipse cx="160" cy="236" rx="118" ry="24" fill="' + S + '"/><path d="M42 172h216l-22 58q-3 8-12 8H76q-9 0-12-8Z" fill="#fff"/><path d="M150 172h108l-22 58q-3 8-12 8h-74Z" fill="#E6E2DA"/><path d="m60 200 14-12 14 12 14-12 14 12 14-12 14 12 14-12 14 12 14-12 14 12 14-12 14 12 12-12" fill="none" stroke="#1738B8" stroke-width="6"/><path d="M36 162h228v14H36Z" fill="#fff"/>'
        + c(60, 116) + c(172, 116) + c(116, 126) + c(88, 82) + c(144, 82) + c(116, 48);
    },
    bowl: function () {
      return '<ellipse cx="150" cy="240" rx="98" ry="20" fill="' + S + '"/><path d="M46 118h208c0 70-40 112-78 116v10h-52v-10c-38-4-78-46-78-116Z" fill="#D9683C"/><path d="M150 118h104c0 70-40 112-78 116v10h-26Z" fill="#B94F28"/><ellipse cx="150" cy="118" rx="104" ry="26" fill="#F0A070"/><ellipse cx="150" cy="122" rx="86" ry="18" fill="#7E2F16"/><path d="m58 160 18-16 18 24 18-22 19 26 19-26 19 26 19-26 18 22 18-24 18 16" fill="none" stroke="#FFF6E6" stroke-width="7" stroke-linejoin="round"/><path d="m92 190 12-13 12 13-12 13Zm46 10 12-13 12 13-12 13Zm46-10 12-13 12 13-12 13Z" fill="#FFF6E6"/>';
    },
    earrings: function () {
      var e = function (x) {
        return '<g transform="translate(' + x + ' 0)"><path d="M0 70c0-22 24-22 24-2" fill="none" stroke="#8E96A8" stroke-width="6" stroke-linecap="round"/><path d="m0 86 42 58-42 58-42-58Z" fill="#DCE1EA"/><path d="m0 86 42 58-42 58Z" fill="#B7BECC"/><path d="m0 104 28 40-28 40-28-40Z" fill="#1738B8"/><path d="m0 122 15 22-15 22-15-22Z" fill="#FFC531"/><circle cy="144" r="8" fill="#D63A22"/><circle cy="216" r="11" fill="#D63A22"/><circle cx="-25" cy="186" r="8" fill="#D63A22"/><circle cx="25" cy="186" r="8" fill="#B22D18"/></g>';
      };
      return '<ellipse cx="150" cy="248" rx="96" ry="14" fill="' + S + '"/>' + e(96) + e(204);
    },
    bag: function () {
      return '<ellipse cx="150" cy="246" rx="100" ry="18" fill="' + S + '"/><path d="M100 122c0-92 100-92 100 0" fill="none" stroke="#7A4A22" stroke-width="12" stroke-linecap="round"/><path d="M52 116h196l-16 116q-2 12-14 12H82q-12 0-14-12Z" fill="#E2B877"/><path d="M150 116h98l-16 116q-2 12-14 12h-68Z" fill="#CB9C58"/><path d="M58 150h184M63 184h174M67 214h166" stroke="#A97A3B" stroke-width="4"/><path d="m72 184 16-34 16 34 15-34 16 34 15-34 16 34 15-34 16 34 15-34 15 34Z" fill="#D63A22"/><path d="M48 108h204v14H48Z" fill="#7A4A22"/>';
    },
    oil: function () {
      return '<ellipse cx="150" cy="252" rx="70" ry="14" fill="' + S + '"/><path d="M134 40h32v42c0 16 32 24 32 58v96q0 12-12 12h-72q-12 0-12-12v-96c0-34 32-42 32-58Z" fill="#8FA13A"/><path d="M150 40h16v42c0 16 32 24 32 58v96q0 12-12 12h-36Z" fill="#6E7F24"/><path d="M130 30h40v20h-40Z" fill="#7A4A22"/><path d="M102 152h96v66h-96Z" fill="#FFF6E6"/><path d="M150 208c-26-6-28-30-8-44 6 16 22 20 8 44Z" fill="#56651A"/><circle cx="168" cy="182" r="11" fill="#2F3A0E"/><path d="M112 134q4-18 14-26" fill="none" stroke="#C9D67E" stroke-width="7" stroke-linecap="round"/>';
    },
    dress: function () {
      return '<ellipse cx="150" cy="256" rx="104" ry="13" fill="' + S + '"/><path d="m112 44-54 40 20 40 26-16-30 142h152l-30-142 26 16 20-40-54-40c-14 20-62 20-76 0Z" fill="#fff"/><path d="M150 59c14 0 30-5 38-15l54 40-20 40-26-16 30 142h-76Z" fill="#EDE6D8"/><path d="M112 44c14 20 62 20 76 0l-8 60h-60Z" fill="#FFC531"/><path d="m122 60 28 34 28-34M121 84l29 26 29-26" fill="none" stroke="#D63A22" stroke-width="6"/><path d="M99 132h102l3 15H96Z" fill="#1738B8"/><path d="m82 214 17-20 17 20 17-20 17 20 17-20 17 20 17-20 17 20 4 18H78Z" fill="#D63A22"/><path d="M75 236h150l2 14H73Z" fill="#1738B8"/>';
    },
    soap: function () {
      return '<ellipse cx="150" cy="232" rx="112" ry="20" fill="' + S + '"/><path d="M56 150 120 118l130 34v50l-66 32L56 198Z" fill="#9DB56B"/><path d="m56 150 128 34v50L56 198Z" fill="#C3D793"/><path d="m56 150 64-32 130 34-66 32Z" fill="#DCEBB4"/><path d="m92 94 56-28 104 28v42l-56 28-104-28Z" fill="#E7A98F"/><path d="m92 94 104 28v42L92 136Z" fill="#F4C7B2"/><path d="m92 94 56-28 104 28-56 28Z" fill="#FCE1D4"/><path d="m122 114 40 11v22l-40-11Z" fill="#D63A22"/>';
    },
    lamp: function () {
      return '<ellipse cx="150" cy="250" rx="74" ry="14" fill="' + S + '"/><path d="M150 20v34" stroke="#7A4A22" stroke-width="6"/><path d="M120 54h60l10 22h-80Z" fill="#A9702C"/><path d="M110 76h80l26 80-26 76h-80l-26-76Z" fill="#FFDF8A"/><path d="M150 76h40l26 80-26 76h-40Z" fill="#F7B93E"/><path d="M110 76 84 156l26 76M190 76l26 80-26 76M150 76v156M84 156h132" fill="none" stroke="#A9702C" stroke-width="7"/><path d="m117 118 16-18 16 18-16 18Zm34 0 16-18 16 18-16 18Zm-38 76 18-20 18 20-18 20Zm40 0 18-20 18 20-18 20Z" fill="#D63A22"/><path d="M106 232h88l8 14H98Z" fill="#A9702C"/>';
    },
    box: function () {
      return '<ellipse cx="150" cy="238" rx="110" ry="18" fill="' + S + '"/><path d="m48 114 102-44 102 44v84l-102 44L48 198Z" fill="#D9A566"/><path d="m150 158 102-44v84l-102 44Z" fill="#B98243"/><path d="m48 114 102-44 102 44-102 44Z" fill="#EDC28A"/><path d="m92 95 102 44v26l-20 9v-26L72 104Z" fill="#fff" opacity=".85"/>';
    }
  };
  function svg(key, color, attrs) {
    var k = d[key] ? key : 'box';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" ' + (attrs || 'aria-hidden="true"') + '><rect width="300" height="300" fill="' + FIELD[(color | 0) % 4] + '"/>' + d[k]() + '</svg>';
  }
  return { svg: svg, uri: function (k, c) { return 'data:image/svg+xml,' + encodeURIComponent(svg(k, c, 'width="900" height="900"')); }, has: function (k) { return !!d[k]; } };
})();
var ICON = (function () {
  var p = {
    home: '<path d="M4 10 6 4h12l2 6M4 10a2.7 2.7 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0A2.700 2.700 0 0 0 20 10M5.500 13v7h13v-7M10 20v-4.500h4V20"/>',
    orders: '<path d="m4 8 8-4 8 4v8l-8 4-8-4Zm0 0 8 4 8-4M12 12v8"/>',
    products: '<path d="M4 4h7l9 9-7 7-9-9Z"/><circle cx="8.500" cy="8.500" r="1.300"/>',
    money: '<path d="M3 7h18v10H3Z"/><circle cx="12" cy="12" r="2.500"/><path d="M6 10v4M18 10v4"/>',
    gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    paste: '<path d="M8 5H5v15h14V5h-3M9 3h6v4H9ZM9 12h6M9 16h4"/>',
    image: '<path d="M4 5h16v14H4Zm0 11 5-5 4 4 3-3 4 4"/><circle cx="15" cy="9" r="1.300"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3A4 4 0 0 0 13 5.300l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
    chat: '<path d="M4 5h16v11h-9l-4 4v-4H4Z"/>',
    call: '<path d="M6 3h3l2 5-2.500 1.500a10 10 0 0 0 5 5L15 12l5 2v3a3 3 0 0 1-3 3A14 14 0 0 1 4 6a3 3 0 0 1 2-3Z"/>',
    warn: '<path d="M12 4 2.500 20h19ZM12 10v4M12 17v.500"/>',
    check: '<path d="m5 13 4 4L19 7"/>',
    back: '<path d="m14 6-6 6 6 6"/>',
    hand: '<path d="M4 13h4l3 2h4a1.500 1.500 0 0 1 0 3h-4M15 16l4-2.500a1.500 1.500 0 0 1 1.500 2.500L14 20H8l-4-2M9 9l3-5 3 5-3 2Z"/>'
  };
  return function (n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (p[n] || '') + '</svg>'; };
})();
