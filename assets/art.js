/* art.js — procedural SVG card art for Reset Tarot.
   Every card face is drawn in code: 22 major emblems + suit pips for 56 minors.
   Stroke/fill use `currentColor`; CSS sets the colour per suit (.major / .wands / ...). */
(function () {
  'use strict';

  var SUIT_GLYPH = {
    wands: '<g>' +
      '<line x1="0" y1="-18" x2="0" y2="17" stroke-width="2.6"/>' +
      '<path d="M0 -7 C -9 -12 -11 -1 -1 -2 Z" fill="currentColor" stroke="none"/>' +
      '<path d="M0 7 C 9 2 11 13 1 12 Z" fill="currentColor" stroke="none"/>' +
      '<circle cx="0" cy="-19" r="2.8" fill="currentColor" stroke="none"/>' +
      '</g>',
    cups: '<g>' +
      '<path d="M-12 -13 H12 C12 1 6 8 0 8 C-6 8 -12 1 -12 -13 Z"/>' +
      '<line x1="0" y1="8" x2="0" y2="15"/>' +
      '<path d="M-8 16 H8"/>' +
      '</g>',
    swords: '<g>' +
      '<path d="M0 -19 L-3.4 -13 L0 -10.5 L3.4 -13 Z" fill="currentColor" stroke="none"/>' +
      '<line x1="0" y1="-13" x2="0" y2="10"/>' +
      '<line x1="-9" y1="10" x2="9" y2="10"/>' +
      '<line x1="0" y1="10" x2="0" y2="18"/>' +
      '</g>',
    pentacles: '<g>' +
      '<circle cx="0" cy="0" r="13.5"/>' +
      '<path d="M0 -9.2 L2.8 -2.8 L9.6 -2.8 L4.2 1.2 L6.2 7.8 L0 3.8 L-6.2 7.8 L-4.2 1.2 L-9.6 -2.8 L-2.8 -2.8 Z" fill="currentColor" stroke="none"/>' +
      '</g>'
  };

  var PIP = {
    1: [[100, 118]],
    2: [[100, 88], [100, 152]],
    3: [[100, 76], [100, 120], [100, 162]],
    4: [[72, 88], [128, 88], [72, 152], [128, 152]],
    5: [[72, 80], [128, 80], [100, 120], [72, 160], [128, 160]],
    6: [[72, 72], [128, 72], [72, 120], [128, 120], [72, 168], [128, 168]],
    7: [[72, 68], [128, 68], [100, 95], [72, 122], [128, 122], [72, 170], [128, 170]],
    8: [[72, 66], [128, 66], [72, 102], [128, 102], [72, 138], [128, 138], [72, 174], [128, 174]],
    9: [[64, 76], [100, 76], [136, 76], [64, 122], [100, 122], [136, 122], [64, 168], [100, 168], [136, 168]],
    10: [[64, 70], [100, 70], [136, 70], [58, 122], [86, 122], [114, 122], [142, 122], [64, 176], [100, 176], [136, 176]]
  };
  var PIP_SCALE = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 0.94, 6: 0.88, 7: 0.84, 8: 0.8, 9: 0.76, 10: 0.7 };

  function starPath(cx, cy, n, ro, ri) {
    var pts = [];
    for (var i = 0; i < n * 2; i++) {
      var r = i % 2 === 0 ? ro : ri;
      var a = -Math.PI / 2 + (Math.PI * i) / n;
      pts.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1));
    }
    return 'M' + pts.join(' L') + ' Z';
  }

  function diamond(cx, cy, s) {
    return 'M' + cx + ' ' + (cy - s) + ' L' + (cx + s * 0.65) + ' ' + cy + ' L' + cx + ' ' + (cy + s) +
      ' L' + (cx - s * 0.65) + ' ' + cy + ' Z';
  }

  /* ---- Major Arcana emblems (ids 0..21), drawn in a 200 x 240 box ---- */
  var MAJOR = {
    0: '<circle cx="100" cy="96" r="25"/><g>' + (function () {
      var s = '';
      for (var i = 0; i < 12; i++) {
        var a = (Math.PI * i) / 6, c = Math.cos(a), n = Math.sin(a);
        s += '<line x1="' + (100 + c * 34).toFixed(1) + '" y1="' + (96 + n * 34).toFixed(1) +
          '" x2="' + (100 + c * 46).toFixed(1) + '" y2="' + (96 + n * 46).toFixed(1) + '"/>';
      }
      return s;
    })() + '</g>' +
      '<path d="M56 206 C 78 186, 92 188, 92 168 C 92 152, 112 150, 122 138 C 132 126, 136 104, 140 84" stroke-dasharray="1 7" stroke-linecap="round"/>' +
      '<path d="' + starPath(148, 62, 4, 9, 2.4) + '" fill="currentColor" stroke="none"/>',
    1: '<path d="M100 116 C 80 88, 46 94, 56 120 C 66 144, 94 134, 100 116 C 106 98, 132 88, 144 112 C 156 136, 120 144, 100 116" />' +
      '<line x1="100" y1="36" x2="100" y2="72"/><line x1="100" y1="160" x2="100" y2="200"/>' +
      '<circle cx="100" cy="30" r="5" fill="currentColor" stroke="none"/>' +
      '<path d="' + diamond(46, 168, 8) + '" fill="currentColor" stroke="none"/>' +
      '<path d="' + diamond(154, 168, 8) + '" fill="currentColor" stroke="none"/>' +
      '<circle cx="46" cy="62" r="5"/><circle cx="154" cy="62" r="5"/>',
    2: '<rect x="42" y="64" width="18" height="136" rx="3"/><rect x="140" y="64" width="18" height="136" rx="3"/>' +
      '<path d="M106 88 A34 34 0 1 0 106 164 A26 26 0 1 1 106 88 Z" fill="currentColor" stroke="none"/>' +
      '<path d="' + starPath(100, 44, 4, 7, 2) + '" fill="currentColor" stroke="none"/>',
    3: '<path d="M68 88 L76 60 L92 78 L100 50 L108 78 L124 60 L132 88 Z"/>' +
      '<circle cx="100" cy="142" r="22"/><line x1="100" y1="164" x2="100" y2="194"/><line x1="84" y1="178" x2="116" y2="178"/>' +
      '<path d="M56 206 C 62 188, 70 186, 76 206 M144 206 C 138 188, 130 186, 124 206"/>',
    4: '<rect x="68" y="100" width="64" height="72" rx="2"/><rect x="82" y="116" width="36" height="40" rx="1"/>' +
      '<path d="M64 96 C 52 72, 76 58, 82 74 C 86 84, 74 88, 70 82 M136 96 C 148 72, 124 58, 118 74 C 114 84, 126 88, 130 82"/>' +
      '<line x1="100" y1="46" x2="100" y2="100"/><circle cx="100" cy="40" r="5" fill="currentColor" stroke="none"/>',
    5: '<line x1="100" y1="44" x2="100" y2="196"/><line x1="70" y1="78" x2="130" y2="78"/><line x1="80" y1="108" x2="120" y2="108"/>' +
      '<circle cx="100" cy="44" r="5" fill="currentColor" stroke="none"/>' +
      '<path d="M66 192 L134 192 M76 192 L88 168 M124 192 L112 168"/>',
    6: '<circle cx="82" cy="124" r="32"/><circle cx="118" cy="124" r="32"/>' +
      '<path d="' + starPath(100, 62, 4, 12, 3) + '" fill="currentColor" stroke="none"/>' +
      '<path d="M52 192 C 70 204, 130 204, 148 192"/>',
    7: '<path d="M60 98 A40 40 0 0 1 140 98"/><line x1="62" y1="98" x2="62" y2="186"/>' +
      '<line x1="138" y1="98" x2="138" y2="186"/><line x1="50" y1="186" x2="150" y2="186"/>' +
      '<circle cx="100" cy="146" r="26"/><circle cx="100" cy="146" r="6" fill="currentColor" stroke="none"/>' +
      '<path d="M100 120 V172 M78 132 L122 160 M122 132 L78 160"/>' +
      '<path d="M100 54 L100 40 M84 58 L76 46 M116 58 L124 46"/>',
    8: '<path d="M100 92 C 82 68, 50 76, 60 98 C 70 118, 94 108, 100 92 C 106 76, 130 68, 140 92 C 150 116, 118 122, 100 92"/>' +
      '<circle cx="100" cy="156" r="30"/>' +
      '<g>' + (function () {
        var s = '';
        for (var i = 0; i < 8; i++) {
          var a = (Math.PI * i) / 4, c = Math.cos(a), n = Math.sin(a);
          s += '<line x1="' + (100 + c * 38).toFixed(1) + '" y1="' + (156 + n * 38).toFixed(1) +
            '" x2="' + (100 + c * 48).toFixed(1) + '" y2="' + (156 + n * 48).toFixed(1) + '"/>';
        }
        return s;
      })() + '</g>',
    9: '<rect x="72" y="92" width="50" height="68" rx="8"/><rect x="82" y="104" width="30" height="44" rx="4"/>' +
      '<path d="' + starPath(97, 126, 6, 13, 4) + '" fill="currentColor" stroke="none"/>' +
      '<path d="M86 80 L97 66 L108 80"/>' +
      '<line x1="136" y1="50" x2="136" y2="200"/><circle cx="136" cy="44" r="5" fill="currentColor" stroke="none"/>',
    10: '<circle cx="100" cy="120" r="58"/><circle cx="100" cy="120" r="42"/><circle cx="100" cy="120" r="8" fill="currentColor" stroke="none"/>' +
      '<path d="M100 62 V178 M42 120 H158 M60 80 L140 160 M140 80 L60 160"/>' +
      '<circle cx="100" cy="62" r="6" fill="currentColor" stroke="none"/><circle cx="100" cy="178" r="6" fill="currentColor" stroke="none"/>' +
      '<circle cx="42" cy="120" r="6" fill="currentColor" stroke="none"/><circle cx="158" cy="120" r="6" fill="currentColor" stroke="none"/>',
    11: '<line x1="100" y1="48" x2="100" y2="184"/><line x1="54" y1="76" x2="146" y2="76"/>' +
      '<circle cx="100" cy="44" r="5" fill="currentColor" stroke="none"/>' +
      '<path d="M36 116 A18 18 0 0 0 72 116 Z"/><path d="M128 116 A18 18 0 0 0 164 116 Z"/>' +
      '<path d="M54 76 L44 106 M54 76 L64 106 M146 76 L136 106 M146 76 L156 106"/>' +
      '<path d="M80 188 H120 M100 184 V198"/>',
    12: '<line x1="62" y1="58" x2="138" y2="58"/><line x1="100" y1="58" x2="100" y2="108"/>' +
      '<path d="M100 108 L76 158 L124 158 Z"/><circle cx="100" cy="188" r="14"/>' +
      '<path d="' + starPath(100, 58, 4, 8, 2.5) + '" fill="currentColor" stroke="none"/>',
    13: '<line x1="58" y1="200" x2="146" y2="48"/>' +
      '<path d="M146 48 Q 110 34 82 60 Q 112 52 146 48" fill="currentColor" stroke="none"/>' +
      '<path d="M50 200 H150"/><circle cx="70" cy="92" r="4" fill="currentColor" stroke="none"/>' +
      '<path d="' + starPath(140, 170, 4, 9, 2.5) + '" fill="currentColor" stroke="none"/>' +
      '<path d="M88 148 C 96 140, 108 140, 114 146" stroke-dasharray="1 6" stroke-linecap="round"/>',
    14: '<path d="M58 92 L84 92 L78 126 L64 126 Z"/><path d="M116 92 L142 92 L136 126 L122 126 Z"/>' +
      '<line x1="71" y1="126" x2="71" y2="150"/><line x1="129" y1="126" x2="129" y2="150"/>' +
      '<path d="M76 100 C 96 116, 84 140, 100 150 C 116 140, 104 116, 124 100" stroke-dasharray="1 6" stroke-linecap="round"/>' +
      '<path d="M100 168 L122 202 H78 Z"/>',
    15: '<circle cx="100" cy="112" r="52"/>' +
      '<path d="M100 148 L120 62 L54 112 L146 112 L80 62 Z"/>' +
      '<path d="M76 190 C 76 176, 100 176, 100 190 C 100 204, 124 204, 124 190" stroke-dasharray="0"/>' +
      '<circle cx="100" cy="182" r="5" fill="currentColor" stroke="none"/>',
    16: '<rect x="82" y="92" width="36" height="94" rx="2"/><path d="M78 92 L78 78 L88 78 L88 86 L96 86 L96 78 L104 78 L104 86 L112 86 L112 78 L122 78 L122 92"/>' +
      '<rect x="94" y="118" width="12" height="16"/><rect x="94" y="152" width="12" height="16"/>' +
      '<path d="M156 44 L128 88 L144 90 L116 136" stroke-width="2.6"/>' +
      '<path d="M50 70 L62 54 L74 66 L86 54" />' +
      '<path d="M58 194 H142"/>',
    17: '<path d="' + starPath(100, 100, 8, 42, 14) + '"/>' +
      '<circle cx="100" cy="100" r="12" fill="currentColor" stroke="none"/>' +
      '<g><circle cx="54" cy="176" r="3.4" fill="currentColor" stroke="none"/><circle cx="70" cy="190" r="3.4" fill="currentColor" stroke="none"/>' +
      '<circle cx="90" cy="198" r="3.4" fill="currentColor" stroke="none"/><circle cx="110" cy="198" r="3.4" fill="currentColor" stroke="none"/>' +
      '<circle cx="130" cy="190" r="3.4" fill="currentColor" stroke="none"/><circle cx="146" cy="176" r="3.4" fill="currentColor" stroke="none"/>' +
      '<circle cx="100" cy="40" r="3.4" fill="currentColor" stroke="none"/></g>' +
      '<path d="M40 168 C 58 150, 80 150, 100 168 C 120 186, 142 186, 160 168"/>',
    18: '<path d="M118 68 A44 44 0 1 0 118 152 A34 34 0 1 1 118 68 Z" fill="currentColor" stroke="none"/>' +
      '<rect x="48" y="146" width="14" height="42"/><rect x="138" y="146" width="14" height="42"/>' +
      '<path d="M84 168 C 84 158, 96 158, 96 168 C 96 176, 84 176, 84 168 Z M104 182 C 104 174, 114 174, 114 182 C 114 190, 104 190, 104 182 Z"/>' +
      '<path d="M56 44 L64 32 L72 44" stroke-dasharray="1 5"/>',
    19: '<circle cx="100" cy="106" r="32"/><circle cx="100" cy="106" r="20" stroke-dasharray="1 5"/>' +
      '<g>' + (function () {
        var s = '';
        for (var i = 0; i < 12; i++) {
          var a = (Math.PI * i) / 6, c = Math.cos(a), n = Math.sin(a);
          s += '<line x1="' + (100 + c * 42).toFixed(1) + '" y1="' + (106 + n * 42).toFixed(1) +
            '" x2="' + (100 + c * (i % 2 ? 52 : 60)).toFixed(1) + '" y2="' + (106 + n * (i % 2 ? 52 : 60)).toFixed(1) + '"/>';
        }
        return s;
      })() + '</g>' +
      '<path d="M50 186 C 62 174, 76 174, 88 186 C 100 198, 114 198, 126 186 C 136 176, 146 176, 154 184"/>' +
      '<path d="M50 204 C 62 192, 76 192, 88 204 C 100 216, 114 216, 126 204 C 136 194, 146 194, 154 202"/>',
    20: '<path d="M72 158 L126 82 L146 96 L92 174 Z"/><circle cx="78" cy="164" r="7"/>' +
      '<path d="M132 78 L150 52 M140 88 L164 70 M118 66 L124 40"/>' +
      '<circle cx="66" cy="198" r="5"/><circle cx="100" cy="198" r="5"/><circle cx="134" cy="198" r="5"/>' +
      '<path d="M56 188 C 66 176, 80 178, 84 188 M108 178 C 116 168, 128 170, 132 178" stroke-dasharray="1 5"/>',
    21: '<ellipse cx="100" cy="120" rx="42" ry="58"/><ellipse cx="100" cy="120" rx="30" ry="46" stroke-dasharray="1 6"/>' +
      '<circle cx="100" cy="120" r="22"/><ellipse cx="100" cy="120" rx="22" ry="8"/><line x1="100" y1="98" x2="100" y2="142"/>' +
      '<path d="' + starPath(46, 54, 4, 8, 2.4) + '" fill="currentColor" stroke="none"/>' +
      '<path d="' + starPath(154, 54, 4, 8, 2.4) + '" fill="currentColor" stroke="none"/>' +
      '<path d="' + starPath(46, 190, 4, 8, 2.4) + '" fill="currentColor" stroke="none"/>' +
      '<path d="' + starPath(154, 190, 4, 8, 2.4) + '" fill="currentColor" stroke="none"/>'
  };

  function sparkle(id) {
    /* 5 deterministic dust dots so every card face has a slightly different sky */
    var s = '', x = id * 2654435761 % 4294967296;
    function rnd() { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }
    for (var i = 0; i < 5; i++) {
      var cx = 26 + rnd() * 148, cy = 30 + rnd() * 180, r = 1.1 + rnd() * 1.2;
      s += '<circle cx="' + cx.toFixed(0) + '" cy="' + cy.toFixed(0) + '" r="' + r.toFixed(1) + '" fill="currentColor" stroke="none" opacity=".55"/>';
    }
    return s;
  }

  function minorArt(card) {
    var glyph = SUIT_GLYPH[card.suit];
    if (card.rank === 1) {
      return '<circle cx="100" cy="118" r="56" stroke-dasharray="1 6"/><circle cx="100" cy="118" r="68" opacity=".4"/>' +
        '<g transform="translate(100,118) scale(3.1)">' + glyph + '</g>';
    }
    if (card.rank >= 11) {
      var n = { 11: 1, 12: 2, 13: 3, 14: 4 }[card.rank], mx = [], i;
      for (i = 0; i < n; i++) {
        var sx = n === 1 ? 100 : 100 - 20 * (n - 1) / 2 + 20 * i;
        mx.push('<path d="' + diamond(sx, 44, 6.5) + '" fill="currentColor" stroke="none"/>');
      }
      var sc = { 11: 1.95, 12: 2.15, 13: 2.3, 14: 2.45 }[card.rank];
      return mx.join('') +
        '<path d="M74 88 L80 64 L93 78 L100 58 L107 78 L120 64 L126 88 Z"/>' +
        '<g transform="translate(100,150) scale(' + sc + ')">' + glyph + '</g>' +
        '<path d="M62 200 H138"/>';
    }
    var pos = PIP[card.rank], sc2 = PIP_SCALE[card.rank], out = '';
    for (var j = 0; j < pos.length; j++) {
      out += '<g transform="translate(' + pos[j][0] + ',' + pos[j][1] + ') scale(' + sc2 + ')">' + glyph + '</g>';
    }
    return out;
  }

  function svgFor(card) {
    var inner = card.arcana === 'major' ? (MAJOR[card.id] || '') : minorArt(card);
    return '<svg class="art-svg" viewBox="0 0 200 240" role="img" aria-hidden="true" focusable="false">' +
      '<circle cx="100" cy="120" r="86" fill="none" opacity=".18"/>' +
      '<circle cx="100" cy="120" r="78" fill="none" opacity=".1" stroke-dasharray="1 5"/>' +
      sparkle(card.id + 7) +
      '<g class="art-main" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      inner + '</g></svg>';
  }

  function backSVG() {
    return '<svg viewBox="0 0 100 160" aria-hidden="true" focusable="false">' +
      '<rect x="3" y="3" width="94" height="154" rx="7" fill="none" stroke="currentColor" stroke-width="1" opacity=".7"/>' +
      '<rect x="8" y="8" width="84" height="144" rx="5" fill="none" stroke="currentColor" stroke-width=".6" opacity=".45" stroke-dasharray="2 3"/>' +
      '<circle cx="50" cy="80" r="24" fill="none" stroke="currentColor" stroke-width=".9" opacity=".8"/>' +
      '<circle cx="50" cy="80" r="30" fill="none" stroke="currentColor" stroke-width=".5" opacity=".4" stroke-dasharray="1 4"/>' +
      '<path d="M54 66 A15 15 0 1 0 54 94 A11.5 11.5 0 1 1 54 66 Z" fill="currentColor" opacity=".9"/>' +
      '<path d="' + starPath(50, 80 + 0, 4, 0, 0) + '"/>' +
      '<path d="' + starPath(28, 32, 4, 4, 1.2) + '" fill="currentColor" opacity=".7"/>' +
      '<path d="' + starPath(72, 32, 4, 4, 1.2) + '" fill="currentColor" opacity=".7"/>' +
      '<path d="' + starPath(28, 128, 4, 4, 1.2) + '" fill="currentColor" opacity=".7"/>' +
      '<path d="' + starPath(72, 128, 4, 4, 1.2) + '" fill="currentColor" opacity=".7"/>' +
      '<path d="' + starPath(50, 22, 4, 5, 1.5) + '" fill="currentColor" opacity=".7"/>' +
      '<path d="' + starPath(50, 138, 4, 5, 1.5) + '" fill="currentColor" opacity=".7"/>' +
      '</svg>';
  }

  window.TarotArt = { svgFor: svgFor, backSVG: backSVG };
})();
