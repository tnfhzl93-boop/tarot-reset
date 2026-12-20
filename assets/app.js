/* app.js — Reset Tarot: free 3-card reading, daily card, 2027 year card.
   100% client-side. No network calls, no cookies, nothing stored off this device. */
(function () {
  'use strict';

  window.__tarotErrors = window.__tarotErrors || [];
  window.addEventListener('error', function (e) {
    window.__tarotErrors.push(String(e.message || e.error || 'error'));
  });

  var CARDS = window.TAROT_CARDS || [];
  var ART = window.TarotArt;

  /* Edit these three lines after the Gumroad listing is published. */
  var CONFIG = {
    siteUrl: 'https://tnfhzl93-boop.github.io/tarot-reset/',
    guideUrl: 'https://ratecrafttools.gumroad.com/',   /* replace with .../l/2027-tarot-reset-guide when live */
    gaId: ''                                            /* paste a GA4 id here (or load gtag in index.html) to enable events */
  };

  var SUIT_HEX = { wands: '#b5582f', cups: '#3f7fa6', swords: '#6a7796', pentacles: '#9a7a2c' };
  var SUIT_NAME = { wands: 'Wands', cups: 'Cups', swords: 'Swords', pentacles: 'Pentacles' };
  var SUIT_THEME = {
    wands: 'Wands — action, energy, work and momentum',
    cups: 'Cups — feelings, love, friendship and intuition',
    swords: 'Swords — thought, words, decisions and truth',
    pentacles: 'Pentacles — money, body, home and the tangible'
  };

  var SPREADS = {
    ppa: {
      key: 'ppa', label: 'Past · Present · Advice', n: 3,
      slots: [
        { key: 'past', label: 'Past', hint: 'What shaped this' },
        { key: 'present', label: 'Present', hint: 'Where you stand now' },
        { key: 'advice', label: 'Advice', hint: 'What to do next' }
      ]
    },
    lwm: {
      key: 'lwm', label: 'Love · Work · Money', n: 3,
      slots: [
        { key: 'love', label: 'Love', hint: 'What your heart is doing' },
        { key: 'work', label: 'Work', hint: 'Where your effort goes' },
        { key: 'money', label: 'Money', hint: 'How you handle what you have' }
      ]
    },
    one: {
      key: 'one', label: 'One-card check-in', n: 1,
      slots: [
        { key: 'focus', label: 'Your card', hint: 'What to keep in view' }
      ]
    }
  };

  var YEAR_NUMBERS = {
    1: { card: 1, title: 'A year of starts', text: 'The Magician year asks you to pick one intention and actually begin. You already have the tools — focus is the whole test.' },
    2: { card: 2, title: 'A year of listening', text: 'The High Priestess year is quieter: study, intuition, patience. Answers arrive in stillness more than in noise.' },
    3: { card: 3, title: 'A year of growing things', text: 'The Empress year is about creativity, care and slow abundance — tend the thing you want to bloom.' },
    4: { card: 4, title: 'A year of building', text: 'The Emperor year rewards structure: boundaries, budgets, plans that outlast a mood.' },
    5: { card: 5, title: 'A year of learning the rules', text: 'The Hierophant year brings mentors, training and traditions — learn them properly before you rewrite them.' },
    6: { card: 6, title: 'A year of relationships and choices', text: 'The Lovers year puts connection and values front and centre. Choose what matches who you actually are.' },
    7: { card: 7, title: 'A year of direction', text: 'The Chariot year is for momentum and willpower — pick the destination and stop second-guessing it.' },
    8: { card: 8, title: 'A year of steady courage', text: 'The Strength year asks for patience and gentle nerve rather than force. Calm wins.' },
    9: { card: 9, title: 'A year of reflection', text: 'The Hermit year turns you inward: simplify, study, and trust the clarity you find in quiet.' },
    11: { card: 11, title: 'A master-number year', text: 'Justice is 2027\u2019s own card. A year of fair, honest choices — contracts read properly, truth told kindly, scales balanced.' },
    22: { card: 0, title: 'A master-number year', text: 'The Fool at 22: a once-in-a-cycle fresh start. A leap of faith, taken with a beginner\u2019s curiosity.' }
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function track(name, params) {
    try {
      if (window.gtag && CONFIG.gaId) window.gtag('event', name, params || {});
    } catch (e) { /* no-op */ }
  }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('is-show'); }, 2600);
  }

  /* ───────────────────────── state ───────────────────────── */
  var state = { spread: 'ppa', picks: [], picked: 0, question: '', busy: false, deckOrder: [] };

  /* ───────────────────────── card DOM ───────────────────────── */
  function dateLabel(ts) {
    var d = new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function cardFaceHTML(card, rev) {
    var major = card.arcana === 'major';
    var suitAttr = major ? 'major' : card.suit;
    var sub = major ? ('Major Arcana · ' + card.element) : (SUIT_NAME[card.suit] + ' · ' + card.element);
    return '<div class="tc-face front ' + (major ? 'major' : 'minor') + '" data-suit="' + suitAttr + '">' +
      '<div class="tc-frame">' +
      '<span class="tc-idx">' + esc(card.roman) + '</span>' +
      '<div class="tc-art">' + ART.svgFor(card) + '</div>' +
      '<div class="tc-name">' + esc(card.name) + '</div>' +
      '<div class="tc-sub">' + esc(sub) + '</div>' +
      '</div>' +
      (rev ? '<span class="tc-rev">Reversed</span>' : '') +
      '</div>';
  }

  function makeFlipCard(card, rev) {
    var el = document.createElement('div');
    el.className = 'flip-card' + (rev ? ' is-rev' : '');
    el.setAttribute('data-card', card.slug);
    el.innerHTML = '<div class="flip-inner">' +
      '<div class="tc-face back">' + ART.backSVG() + '</div>' +
      cardFaceHTML(card, rev) +
      '</div>';
    return el;
  }

  function keywordsHTML(card, rev) {
    var words = rev ? card.keywords.rev : card.keywords.up;
    return '<div class="kw-row">' + words.map(function (w) {
      return '<span class="kw' + (rev ? ' kw-rev' : '') + '">' + esc(w) + '</span>';
    }).join('') + '</div>';
  }

  function positionCopy(spreadKey, slot, card, rev) {
    /* returns { lead, body, note } — the card read in its position, in plain English */
    var lead = slot.hint;
    var body, note = '';
    if (spreadKey === 'lwm') {
      if (rev) {
        body = card.rev;
        note = 'If it were upright: ' + card[slot.key];
      } else {
        body = card[slot.key];
      }
    } else {
      body = rev ? card.rev : card.up;
      if (rev && spreadKey === 'one') note = 'If it were upright: ' + card.up;
    }
    return { lead: lead, body: body, note: note };
  }

  function slotTextHTML(spreadKey, slot, card, rev) {
    var copy = positionCopy(spreadKey, slot, card, rev);
    var orient = '<div class="st-orient' + (rev ? ' is-rev' : '') + '">' + (rev ? '↓ Reversed' : '↑ Upright') + '</div>';
    return '<h4 class="st-card">' + esc(card.name) + '</h4>' + orient + keywordsHTML(card, rev) +
      '<div class="st-body"><p class="st-lead">' + esc(copy.lead) + '</p><p>' + esc(copy.body) + '</p>' +
      (copy.note ? '<p class="st-note">' + esc(copy.note) + '</p>' : '') + '</div>' +
      '<div class="st-advice"><b>If you do one thing</b>' + esc(card.advice) + '</div>';
  }

  /* ───────────────────────── thread synthesis ───────────────────────── */
  function lowerFirst(s) { return s ? s.charAt(0).toLowerCase() + s.slice(1) : s; }
  function capFirst(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
  function kwOf(pick) { return (pick.rev ? pick.card.keywords.rev : pick.card.keywords.up)[0]; }

  function buildThread(spreadKey, picks) {
    var notes = [];
    var n = picks.length;
    var majors = picks.filter(function (p) { return p.card.arcana === 'major'; }).length;
    var revs = picks.filter(function (p) { return p.rev; }).length;

    if (spreadKey === 'ppa') {
      var line = capFirst(kwOf(picks[0])) + ' behind you, ' + lowerFirst(kwOf(picks[1])) + ' now — and ' + lowerFirst(kwOf(picks[2])) + ' as the way forward.';
      if (n >= 2) notes.push('Your story: from ' + kwOf(picks[0]) + ' toward ' + kwOf(picks[2]) + ', with ' + kwOf(picks[1]) + ' as the bridge.');
      return finishThread(line, notes, picks, majors, revs, n, spreadKey);
    }
    if (spreadKey === 'lwm') {
      var line2 = 'In love: ' + kwOf(picks[0]) + '. At work: ' + kwOf(picks[1]) + '. With money: ' + kwOf(picks[2]) + '.';
      return finishThread(line2, notes, picks, majors, revs, n, spreadKey);
    }
    var line3 = '\u201C' + picks[0].card.name + '\u201D \u2014 ' + kwOf(picks[0]) + '.';
    notes.push(picks[0].advice);
    return {
      line: line3,
      notes: notes,
      action: picks[0].card.advice
    };
  }

  function finishThread(line, notes, picks, majors, revs, n, spreadKey) {
    if (n > 1) {
      if (majors >= 2) notes.push('Big-card energy: ' + majors + ' of your ' + n + ' cards are Major Arcana — a season of structural change rather than small logistics.');
      else if (majors === 0) notes.push('All three cards are Minor Arcana — the answer sits close to home: habits, people and the choices of an ordinary week.');
      else notes.push('One Major Arcana card is in the spread — one larger theme is shaping the smaller day-to-day story.');

      var counts = {}, i;
      for (i = 0; i < picks.length; i++) {
        if (picks[i].card.suit) counts[picks[i].card.suit] = (counts[picks[i].card.suit] || 0) + 1;
      }
      var suits = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; });
      if (suits.length && counts[suits[0]] >= 2) notes.push('Two or more ' + SUIT_THEME[suits[0]] + ' cards — that is where this reading lives.');
      else if (suits.length >= 3) notes.push('Three different suits — the cards touch separate parts of life, so read them as three parallel notes rather than one cause-and-effect chain.');

      if (revs === 1) notes.push('One reversed card — one part of this is turned inward or running late.');
      else if (revs === 2) notes.push('Two reversed cards — the energy is moving, but part of it is blocked or still internal.');
      else if (revs === 3) notes.push('All three reversed — pause before pushing. Read these as inner work rather than outward events.');
    }
    var actionSource = spreadKey === 'ppa' ? picks[picks.length - 1].card : (picks.filter(function (p) { return !p.rev; })[0] || picks[0]).card;
    return { line: line, notes: notes, action: actionSource.advice };
  }

  function threadHTML(spreadKey, picks) {
    var th = buildThread(spreadKey, picks);
    var notesHtml = th.notes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var q = state.question ? '<p class="st-lead">You asked: \u201C' + esc(state.question) + '\u201D</p>' : '';
    return '<p class="eyebrow">The thread between your cards</p>' + q +
      '<h3>' + esc(SPREADS[spreadKey].label) + '</h3>' +
      '<p class="thread-line">' + esc(th.line) + '</p>' +
      (notesHtml ? '<ul class="thread-notes">' + notesHtml + '</ul>' : '') +
      '<p class="thread-action"><b>If you do one thing this week</b>' + esc(th.action) + '</p>';
  }

  /* ───────────────────────── deck + board ───────────────────────── */
  function buildSlots() {
    var sp = SPREADS[state.spread];
    var wrap = $('#slots');
    wrap.className = 'slots' + (sp.n === 1 ? ' is-one' : '');
    wrap.innerHTML = sp.slots.map(function (s, i) {
      return '<div class="slot" data-slot="' + i + '">' +
        '<div class="slot-label">' + (sp.n > 1 ? ('0' + (i + 1) + ' · ') : '') + esc(s.label) + '</div>' +
        '<div class="slot-hint">' + esc(s.hint) + '</div>' +
        '<div class="slot-card"></div>' +
        '<div class="slot-text"></div>' +
        '</div>';
    }).join('');
  }

  function buildDeck() {
    var deck = $('#deck');
    var order = [];
    for (var i = 0; i < 9; i++) order.push(i);
    state.deckOrder = shuffle(order);
    deck.innerHTML = state.deckOrder.map(function (_, i) {
      return '<button type="button" class="deck-card" data-i="' + i + '" aria-label="Draw card ' + (i + 1) + '">' +
        '<span class="deck-back">' + ART.backSVG() + '</span></button>';
    }).join('');
    deck.classList.remove('shuffling');
    $all('.deck-card', deck).forEach(function (b) {
      b.addEventListener('click', function () { onDeckClick(b); });
    });
  }

  function resetReading() {
    state.picks = [];
    state.picked = 0;
    state.busy = false;
    buildSlots();
    buildDeck();
    $('#thread').hidden = true;
    $('#thread').innerHTML = '';
    $('#result-tools').hidden = true;
    $('#deck-wrap').classList.remove('is-done', 'is-hidden');
    updateStatus();
    /* clear hash without scrolling */
    if (location.hash.indexOf('#r=') === 0) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* ignore */ }
    }
  }

  function updateStatus() {
    var sp = SPREADS[state.spread];
    var left = sp.n - state.picked;
    var el = $('#pick-status');
    if (left > 0) {
      el.textContent = state.picked === 0
        ? 'Shuffle, then tap ' + sp.n + ' card' + (sp.n > 1 ? 's' : '') + ' from the deck — ' + (sp.n > 1 ? 'they are read left to right.' : 'hold your question in mind.')
        : (left + ' more to pick — tap a card.');
    } else {
      el.textContent = 'Your cards are on the table.';
    }
    $('#deck-wrap').classList.toggle('is-done', left <= 0);
  }

  function onDeckClick(btn) {
    if (state.busy || btn.classList.contains('taken')) return;
    var sp = SPREADS[state.spread];
    if (state.picked >= sp.n) return;

    btn.classList.add('taken');
    btn.disabled = true;

    var idx = state.picked;
    var includeRev = $('#rev-toggle') ? $('#rev-toggle').checked : true;
    var card = CARDS[Math.floor(Math.random() * CARDS.length)];
    /* avoid repeating the same card inside one reading */
    var guard = 0;
    while (state.picks.some(function (p) { return p.card.id === card.id; }) && guard < 40) {
      card = CARDS[Math.floor(Math.random() * CARDS.length)];
      guard++;
    }
    var rev = includeRev && Math.random() < 0.3;

    state.picks.push({ card: card, rev: rev });
    state.picked = idx + 1;

    placeCard(idx, card, rev);
    updateStatus();

    if (state.picked === sp.n) {
      completeReading();
    }
  }

  function placeCard(idx, card, rev) {
    var slot = $all('.slot')[idx];
    if (!slot) return;
    slot.classList.add('is-live');
    var holder = $('.slot-card', slot);
    var fc = makeFlipCard(card, rev);
    holder.innerHTML = '';
    holder.appendChild(fc);
    /* next frame: flip */
    setTimeout(function () {
      fc.classList.add('is-flipped');
      slot.classList.add('is-shown');
    }, 60);
    var sp = SPREADS[state.spread];
    $('.slot-text', slot).innerHTML = slotTextHTML(sp.key, sp.slots[idx], card, rev);
  }

  function completeReading() {
    state.busy = true;
    setTimeout(function () {
      var th = $('#thread');
      th.innerHTML = threadHTML(state.spread, state.picks);
      th.hidden = false;
      $('#result-tools').hidden = false;
      state.busy = false;
      track('reading_complete', { spread: state.spread });
      try {
        th.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch (e) { /* ignore */ }
    }, 900);
  }

  function autoDeal() {
    var sp = SPREADS[state.spread];
    if (state.picked >= sp.n) return;
    var remaining = $all('.deck-card:not(.taken)');
    var need = sp.n - state.picked;
    var i = 0;
    function step() {
      if (i >= need || state.picked >= sp.n) return;
      var pool = $all('.deck-card:not(.taken)');
      if (!pool.length) return;
      var b = pool[Math.floor(Math.random() * pool.length)];
      onDeckClick(b);
      i++;
      if (state.picked < sp.n) setTimeout(step, 420);
    }
    step();
  }

  /* ───────────────────────── apply a reading (share link / journal) ───────────────────────── */
  function applyReading(spreadKey, picks, question, opts) {
    if (!SPREADS[spreadKey] || !picks || !picks.length) return;
    opts = opts || {};
    state.spread = spreadKey;
    state.question = question || '';
    if ($('#question')) $('#question').value = state.question;
    $all('.spread-opt').forEach(function (b) {
      var on = b.getAttribute('data-spread') === spreadKey;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    state.picks = [];
    state.picked = 0;
    buildSlots();
    buildDeck();
    $all('.deck-card').forEach(function (b) { b.classList.add('taken'); b.disabled = true; });
    $('#deck-wrap').classList.add('is-hidden');
    $('#thread').hidden = true;
    $('#result-tools').hidden = true;

    picks.forEach(function (p, i) {
      state.picks.push(p);
      state.picked = i + 1;
      placeCard(i, p.card, p.rev);
    });
    setTimeout(function () {
      var th = $('#thread');
      th.innerHTML = threadHTML(state.spread, state.picks);
      th.hidden = false;
      $('#result-tools').hidden = false;
      if (opts.scroll) {
        try { $('#reading-board').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { /* ignore */ }
      }
    }, 950);
  }

  function encodeShare(spreadKey, picks) {
    return '#r=' + spreadKey + '.' + picks.map(function (p) { return p.card.id + (p.rev ? 'r' : 'u'); }).join('.');
  }

  function parseHash() {
    var m = /^#r=(ppa|lwm|one)\.([0-9]{1,2}[ru](?:\.[0-9]{1,2}[ru])*)$/.exec(location.hash || '');
    if (!m) return null;
    var spreadKey = m[1];
    var parts = m[2].split('.');
    var picks = [];
    for (var i = 0; i < parts.length; i++) {
      var id = parseInt(parts[i].slice(0, -1), 10);
      var rev = parts[i].slice(-1) === 'r';
      if (isNaN(id) || id < 0 || id >= CARDS.length) return null;
      picks.push({ card: CARDS[id], rev: rev });
    }
    if (picks.length !== SPREADS[spreadKey].n) return null;
    return { spread: spreadKey, picks: picks };
  }

  /* ───────────────────────── reading as text ───────────────────────── */
  function readingAsText() {
    var sp = SPREADS[state.spread];
    var lines = ['\u2726 Reset Tarot \u2014 ' + sp.label];
    if (state.question) lines.push('Question: ' + state.question);
    lines.push('');
    state.picks.forEach(function (p, i) {
      var sl = sp.slots[i];
      var copy = positionCopy(sp.key, sl, p.card, p.rev);
      var kw = p.rev ? p.card.keywords.rev : p.card.keywords.up;
      lines.push((i + 1) + '. ' + sl.label + ' \u2014 ' + p.card.name + (p.rev ? ' (reversed)' : ' (upright)'));
      lines.push('   ' + kw.join(' \u00b7 '));
      lines.push('   ' + copy.body);
      if (copy.note) lines.push('   ' + copy.note);
      lines.push('   If you do one thing: ' + p.card.advice);
      lines.push('');
    });
    var th = buildThread(sp.key, state.picks);
    lines.push('THE THREAD');
    lines.push(th.line);
    th.notes.forEach(function (n) { lines.push('\u2726 ' + n); });
    lines.push('If you do one thing this week: ' + th.action);
    lines.push('');
    lines.push('Free reading: ' + CONFIG.siteUrl);
    return lines.join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ───────────────────────── share image (canvas + inline SVG cards) ───────────────────────── */
  function cardSVG(card, rev) {
    var major = card.arcana === 'major';
    var accent = major ? '#d9b45c' : SUIT_HEX[card.suit];
    var bg = major ? '#16332c' : '#fbf8f1';
    var nameCol = major ? '#f6f2ea' : '#1a2a27';
    var sub = (major ? 'Major Arcana' : SUIT_NAME[card.suit]) + ' \u00b7 ' + card.element;
    var art = ART.svgFor(card).replace('<svg class="art-svg"', '<svg x="14" y="42" width="172" height="206"');
    var frameCol = rev ? '#b5582f' : accent;
    var subTxt = rev ? ('REVERSED \u00b7 ' + sub) : sub;
    var subCol = rev ? '#b5582f' : accent;
    return '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="340" viewBox="0 0 200 340" style="color:' + accent + '">' +
      '<defs><linearGradient id="g' + card.id + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="' + (major ? '#245046' : bg) + '"/><stop offset="1" stop-color="' + (major ? '#0d1e1b' : bg) + '"/></linearGradient></defs>' +
      '<rect x="2" y="2" width="196" height="336" rx="14" fill="url(#g' + card.id + ')" stroke="' + frameCol + '" stroke-width="2"/>' +
      '<rect x="10" y="10" width="180" height="320" rx="9" fill="none" stroke="' + frameCol + '" stroke-width="1" opacity=".7"/>' +
      '<text x="100" y="34" text-anchor="middle" font-family="Georgia, \'Times New Roman\', serif" font-size="11" letter-spacing="2.4" fill="' + frameCol + '">' + esc(card.roman.toUpperCase()) + '</text>' +
      (rev ? '<g transform="rotate(180 100 145)">' + art + '</g>' : art) +
      '<text x="100" y="284" text-anchor="middle" font-family="Georgia, \'Times New Roman\', serif" font-size="18" font-weight="700" fill="' + nameCol + '">' + esc(card.name) + '</text>' +
      '<text x="100" y="304" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="7.6" letter-spacing="1.6" fill="' + subCol + '">' + esc(subTxt.toUpperCase()) + '</text>' +
      '</svg>';
  }

  function loadSVGImage(svg) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  function wrapCanvas(ctx, text, maxWidth) {
    var words = String(text).split(/\s+/), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var t = (cur ? cur + ' ' : '') + words[i];
      if (ctx.measureText(t).width <= maxWidth || !cur) cur = t;
      else { lines.push(cur); cur = words[i]; }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function tracked(ctx, text, x, y, spacing, align) {
    var chars = String(text).split('');
    var total = 0, i;
    for (i = 0; i < chars.length; i++) total += ctx.measureText(chars[i]).width + spacing;
    total -= spacing;
    var cx = align === 'center' ? x - total / 2 : x;
    for (i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], cx, y);
      cx += ctx.measureText(chars[i]).width + spacing;
    }
  }

  function buildShareCanvas(cb) {
    var sp = SPREADS[state.spread];
    var W = 1080, H = 1350;
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    var picks = state.picks.slice();

    /* background */
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a1514'); g.addColorStop(.55, '#122a25'); g.addColorStop(1, '#0a1514');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var rg = ctx.createRadialGradient(880, 120, 10, 880, 120, 620);
    rg.addColorStop(0, 'rgba(217,180,92,.20)'); rg.addColorStop(1, 'rgba(217,180,92,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    /* quiet stars */
    var seed = 1234567;
    function rnd() { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    for (var s = 0; s < 70; s++) {
      var sx = rnd() * W, sy = rnd() * H, sr = rnd() * 1.6 + .4;
      ctx.globalAlpha = rnd() * .5 + .2;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    /* header */
    ctx.fillStyle = '#d9b45c';
    ctx.font = '600 22px Inter, Arial, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    tracked(ctx, '\u263E  RESET TAROT', 70, 86, 5, 'left');

    ctx.fillStyle = '#f6f2ea';
    ctx.font = '600 58px Georgia, "Times New Roman", serif';
    ctx.fillText(sp.label, 70, 162);

    if (state.question) {
      ctx.fillStyle = '#a7b2aa';
      ctx.font = 'italic 26px Georgia, serif';
      var qLines = wrapCanvas(ctx, '\u201C' + state.question + '\u201D', 920).slice(0, 1);
      ctx.fillText(qLines[0], 70, 206);
    }

    var n = picks.length;
    var cw = n === 1 ? 300 : 280, ch = n === 1 ? 510 : 476;
    var gap = 30;
    var totalW = n * cw + (n - 1) * gap;
    var startX = (W - totalW) / 2;
    var cardY = 264;

    /* load card images */
    Promise.all(picks.map(function (p) { return loadSVGImage(cardSVG(p.card, p.rev)); })).then(function (imgs) {
      for (var i = 0; i < n; i++) {
        var x = startX + i * (cw + gap);
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 18;
        if (imgs[i]) ctx.drawImage(imgs[i], x, cardY, cw, ch);
        else {
          ctx.fillStyle = '#16332c'; ctx.fillRect(x, cardY, cw, ch);
          ctx.fillStyle = '#f6f2ea'; ctx.font = '600 24px Georgia, serif'; ctx.textAlign = 'center';
          ctx.fillText(picks[i].card.name, x + cw / 2, cardY + ch / 2);
        }
        ctx.restore();

        /* position + name + keywords under each card */
        var ty = cardY + ch + 46;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#d9b45c';
        ctx.font = '700 19px Inter, Arial, sans-serif';
        tracked(ctx, (sp.n > 1 ? ('0' + (i + 1) + ' \u00B7 ') : '') + sp.slots[i].label.toUpperCase(), x + cw / 2, ty, 3.5, 'center');

        ctx.fillStyle = '#f6f2ea';
        ctx.font = '600 31px Georgia, "Times New Roman", serif';
        var nameSize = 31;
        while (ctx.measureText(picks[i].card.name).width > cw && nameSize > 20) {
          nameSize -= 2; ctx.font = '600 ' + nameSize + 'px Georgia, "Times New Roman", serif';
        }
        ctx.fillText(picks[i].card.name, x + cw / 2, ty + 42);

        ctx.fillStyle = picks[i].rev ? '#efb79c' : '#a7b2aa';
        ctx.font = '500 20px Inter, Arial, sans-serif';
        tracked(ctx, picks[i].rev ? 'REVERSED' : 'UPRIGHT', x + cw / 2, ty + 74, 2.5, 'center');

        ctx.fillStyle = '#d6d0c2';
        ctx.font = '400 21px Inter, Arial, sans-serif';
        var kw = (picks[i].rev ? picks[i].card.keywords.rev : picks[i].card.keywords.up).join(' \u00B7 ');
        var kwLines = wrapCanvas(ctx, kw, cw + 4).slice(0, 2);
        for (var k = 0; k < kwLines.length; k++) ctx.fillText(kwLines[k], x + cw / 2, ty + 108 + k * 28);
      }

      /* thread line */
      var th = buildThread(sp.key, picks);
      var thY = cardY + ch + 46 + 42 + 74 + 108 + 56 + 28;
      if (thY > 1150) thY = 1150;
      ctx.strokeStyle = 'rgba(217,180,92,.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(120, thY - 40); ctx.lineTo(W - 120, thY - 40); ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#d9b45c';
      ctx.font = '700 18px Inter, Arial, sans-serif';
      tracked(ctx, 'THE THREAD', W / 2, thY, 4, 'center');

      ctx.fillStyle = '#f1e3bd';
      ctx.font = 'italic 600 34px Georgia, "Times New Roman", serif';
      var lineMax = Math.min(thY + 60, 1240);
      var tLines = wrapCanvas(ctx, th.line, 900).slice(0, 2);
      for (var l = 0; l < tLines.length; l++) ctx.fillText(tLines[l], W / 2, lineMax + l * 44);

      /* footer */
      ctx.fillStyle = '#7f8b84';
      ctx.font = '500 21px Inter, Arial, sans-serif';
      ctx.fillText('Free 3-card reading \u00B7 ' + CONFIG.siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''), W / 2, H - 44);

      cb(canvas);
    });
  }

  function downloadImage() {
    if (!state.picks.length) return;
    try {
      buildShareCanvas(function (canvas) {
        canvas.toBlob(function (blob) {
          if (!blob) { toast('Could not create the image'); return; }
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          var d = new Date();
          var stamp = d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2);
          a.href = url;
          a.download = 'reset-tarot-' + state.spread + '-' + stamp + '.png';
          document.body.appendChild(a);
          a.click();
          setTimeout(function () {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }, 800);
          toast('Image saved \u2014 reset-tarot-' + stamp + '.png');
          track('download_image', { spread: state.spread });
        }, 'image/png');
      });
    } catch (e) {
      window.__tarotErrors.push('image export: ' + e.message);
      toast('Image export is not supported in this browser');
    }
  }

  /* ───────────────────────── journal (localStorage) ───────────────────────── */
  var JKEY = 'tarot-reset:journal:v1';
  function loadJournal() {
    try {
      var raw = localStorage.getItem(JKEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function saveJournalList(list) {
    try { localStorage.setItem(JKEY, JSON.stringify(list.slice(0, 60))); } catch (e) { /* storage may be off */ }
    updateJournalCount(list);
  }
  function updateJournalCount(list) {
    var el = $('#journal-count');
    if (el) el.textContent = (list || loadJournal()).length;
  }
  function addJournalEntry() {
    if (!state.picks.length) return;
    var list = loadJournal();
    var entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      ts: Date.now(),
      spread: state.spread,
      q: state.question || '',
      picks: state.picks.map(function (p) { return { id: p.card.id, rev: !!p.rev }; })
    };
    list.unshift(entry);
    saveJournalList(list);
    renderJournal();
    toast('Saved to My readings \u2014 kept on this device only');
    track('save_journal', { spread: state.spread });
  }
  function renderJournal() {
    var list = loadJournal();
    var wrap = $('#journal-list');
    var empty = $('#journal-empty');
    if (!wrap) return;
    if (!list.length) {
      wrap.innerHTML = '';
      if (empty) empty.hidden = false;
      updateJournalCount(list);
      return;
    }
    if (empty) empty.hidden = true;
    wrap.innerHTML = list.map(function (e) {
      var sp = SPREADS[e.spread] || SPREADS.ppa;
      var names = e.picks.map(function (p) {
        var c = CARDS[p.id];
        return esc(c ? c.name : '?') + (p.rev ? ' (rev)' : '');
      }).join(' \u00b7 ');
      var d = new Date(e.ts);
      var ds = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' \u00b7 ' +
        ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
      return '<div class="j-item" data-id="' + e.id + '">' +
        '<div class="j-item-top"><span class="j-date">' + esc(ds) + '</span><span class="j-spread">' + esc(sp.label) + '</span></div>' +
        '<p class="j-cards">' + names + '</p>' +
        (e.q ? '<p class="j-q">\u201C' + esc(e.q) + '\u201D</p>' : '') +
        '<div class="j-actions"><button type="button" class="btn btn-ghost j-open">Open reading</button>' +
        '<button type="button" class="j-del">Delete</button></div>' +
        '</div>';
    }).join('');
    updateJournalCount(list);
  }
  function openDrawer() {
    renderJournal();
    $('#journal-drawer').classList.add('is-open');
    $('#journal-drawer').setAttribute('aria-hidden', 'false');
    $('#journal-backdrop').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeDrawer() {
    $('#journal-drawer').classList.remove('is-open');
    $('#journal-drawer').setAttribute('aria-hidden', 'true');
    $('#journal-backdrop').hidden = true;
    document.body.style.overflow = '';
  }

  /* ───────────────────────── card of the day ───────────────────────── */
  function dayKey(d) {
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function renderDaily() {
    var holder = $('#daily-card');
    if (!holder) return;
    var now = new Date();
    var key = dayKey(now);
    var card = CARDS[hashStr(key) % CARDS.length];
    $('#daily-date').textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

    var fc = makeFlipCard(card, false);
    holder.innerHTML = '';
    holder.appendChild(fc);
    setTimeout(function () { fc.classList.add('is-flipped'); }, 350);

    $('#daily-text').innerHTML =
      '<h4 class="st-card">' + esc(card.name) + '</h4>' +
      '<div class="st-orient">\u2191 Upright \u00b7 ' + esc(card.arcana === 'major' ? 'Major Arcana' : SUIT_NAME[card.suit]) + '</div>' +
      keywordsHTML(card, false) +
      '<p>' + esc(card.up) + '</p>' +
      '<div class="st-advice"><b>If you do one thing today</b>' + esc(card.advice) + '</div>' +
      '<p style="margin-top:10px;font-size:.85rem"><a href="meanings.html#' + esc(card.slug) + '">Read the full meaning of ' + esc(card.name) + ' \u2192</a></p>';
    track('daily_card_view', { card: card.slug });
  }

  /* ───────────────────────── 2027 year card ───────────────────────── */
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function reduceChain(total) {
    var chain = [total], n = total;
    while (n > 9 && n !== 11 && n !== 22) {
      var s = 0, t = n;
      while (t > 0) { s += t % 10; t = Math.floor(t / 10); }
      n = s;
      chain.push(n);
    }
    return { value: n, chain: chain };
  }
  function personalYear(month, day) {
    var total = month + day + 11; /* 2 + 0 + 2 + 7 = 11 */
    return reduceChain(total).value;
  }
  function initYearForm() {
    var mSel = $('#yb-month'), dSel = $('#yb-day');
    if (!mSel || !dSel) return;
    mSel.innerHTML = '<option value="">Month</option>' + MONTHS.map(function (m, i) { return '<option value="' + (i + 1) + '">' + m + '</option>'; }).join('');
    dSel.innerHTML = '<option value="">Day</option>';
    for (var i = 1; i <= 31; i++) dSel.innerHTML += '<option value="' + i + '">' + i + '</option>';
    $('#year-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var m = parseInt(mSel.value, 10), d = parseInt(dSel.value, 10);
      if (!m || !d) { toast('Pick your birth month and day first'); return; }
      var maxDay = new Date(2027, m, 0).getDate();
      if (d > maxDay) { toast('There is no ' + MONTHS[m - 1] + ' ' + d + ' \u2014 check the day'); return; }
      var total = m + d + 11;
      var red = reduceChain(total);
      var val = red.value;
      var info = YEAR_NUMBERS[val] || YEAR_NUMBERS[1];
      var card = CARDS[info.card];
      var chainTxt = MONTHS[m - 1] + ' (' + m + ') + ' + d + ' + 2027 digits (2+0+2+7 = 11) = ' + total +
        (red.chain.length > 1 ? ' \u2192 ' + red.chain.slice(1).join(' \u2192 ') : '') + ' \u2192 ' + val;
      var box = $('#year-result');
      box.hidden = false;
      box.innerHTML =
        '<div class="flip-card" id="yr-card"><div class="flip-inner">' +
        '<div class="tc-face back">' + ART.backSVG() + '</div>' + cardFaceHTML(card, false) + '</div></div>' +
        '<div class="yr-copy">' +
        '<div class="yr-num">' + val + '</div>' +
        '<h3 class="yr-title">' + esc(card.name) + ' \u2014 ' + esc(info.title) + '</h3>' +
        '<p class="yr-sub">Your personal year \u00b7 2027' + (val === 11 || val === 22 ? ' \u00b7 master number' : '') + '</p>' +
        '<div class="yr-text"><p>' + esc(info.text) + ' In practice, this card asks: ' + esc(card.advice) + '</p>' +
        '<p><a href="meanings.html#' + esc(card.slug) + '">Read ' + esc(card.name) + ' in full \u2192</a></p></div>' +
        '<p class="yr-formula">' + esc(chainTxt) + '</p>' +
        '</div>';
      var fc = $('#yr-card');
      setTimeout(function () { fc.classList.add('is-flipped'); }, 60);
      track('year_card', { number: val });
      try { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { /* ignore */ }
    });
  }

  /* ───────────────────────── wiring ───────────────────────── */
  function calibrateLinks() {
    $all('[data-guide-link]').forEach(function (a) { a.href = CONFIG.guideUrl; });
  }

  function init() {
    if (!CARDS.length || !ART) {
      window.__tarotErrors.push('cards or art failed to load');
      return;
    }
    calibrateLinks();

    /* spread picker */
    $all('.spread-opt').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-spread');
        if (!SPREADS[key] || key === state.spread) return;
        state.spread = key;
        $all('.spread-opt').forEach(function (x) {
          var on = x === b;
          x.classList.toggle('is-active', on);
          x.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        state.question = $('#question') ? $('#question').value.trim() : '';
        resetReading();
        track('spread_select', { spread: key });
      });
    });

    /* question */
    var qEl = $('#question');
    if (qEl) qEl.addEventListener('input', function () { state.question = qEl.value.trim(); });

    /* shuffle */
    $('#btn-shuffle').addEventListener('click', function () {
      if (state.picked > 0) resetReading();
      var deck = $('#deck');
      buildDeck();
      deck.classList.add('shuffling');
      setTimeout(function () { deck.classList.remove('shuffling'); }, 650);
      $('#pick-status').textContent = 'Shuffled. Tap ' + (SPREADS[state.spread].n === 1 ? 'a card' : SPREADS[state.spread].n + ' cards') + ' from the deck.';
      track('shuffle', { spread: state.spread });
    });

    /* auto deal */
    $('#btn-auto').addEventListener('click', function () {
      if (state.picked > 0 && state.picked < SPREADS[state.spread].n) { /* continue */ }
      if (state.picked >= SPREADS[state.spread].n) return;
      autoDeal();
      track('auto_deal', { spread: state.spread });
    });

    /* result tools */
    $('#btn-save').addEventListener('click', addJournalEntry);
    $('#btn-copy').addEventListener('click', function () {
      copyText(readingAsText()).then(function (ok) {
        toast(ok ? 'Reading copied to clipboard' : 'Could not copy \u2014 select the text instead');
        if (ok) track('copy_reading', { spread: state.spread });
      });
    });
    $('#btn-share').addEventListener('click', function () {
      if (!state.picks.length) return;
      var url = location.origin + location.pathname + encodeShare(state.spread, state.picks);
      try { history.replaceState(null, '', encodeShare(state.spread, state.picks)); } catch (e) { /* ignore */ }
      copyText(url).then(function (ok) {
        toast(ok ? 'Share link copied \u2014 it opens this exact reading' : url);
        if (ok) track('share_link', { spread: state.spread });
      });
    });
    $('#btn-image').addEventListener('click', downloadImage);
    $('#btn-restart').addEventListener('click', function () {
      resetReading();
      try { $('#reading-board').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { /* ignore */ }
    });

    /* daily cta */
    $('#btn-daily-reading').addEventListener('click', function () {
      try { $('#reading').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { /* ignore */ }
    });

    /* journal drawer */
    $('#journal-open').addEventListener('click', openDrawer);
    $('#journal-close').addEventListener('click', closeDrawer);
    $('#journal-backdrop').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });
    $('#journal-list').addEventListener('click', function (e) {
      var item = e.target.closest ? e.target.closest('.j-item') : null;
      if (!item) return;
      var id = item.getAttribute('data-id');
      var list = loadJournal();
      var entry = null;
      for (var i = 0; i < list.length; i++) if (list[i].id === id) entry = list[i];
      if (!entry) return;
      if (e.target.classList.contains('j-del')) {
        list = list.filter(function (x) { return x.id !== id; });
        saveJournalList(list);
        renderJournal();
        return;
      }
      if (e.target.classList.contains('j-open')) {
        var picks = entry.picks.map(function (p) { return { card: CARDS[p.id], rev: !!p.rev }; }).filter(function (p) { return !!p.card; });
        if (picks.length !== SPREADS[entry.spread].n) { toast('This saved reading is incomplete'); return; }
        closeDrawer();
        applyReading(entry.spread, picks, entry.q, { scroll: true });
      }
    });

    /* initial reading (capture a shared #r= link before resetReading clears the hash) */
    var parsed = parseHash();
    state.question = qEl ? qEl.value.trim() : '';
    resetReading();
    renderDaily();
    initYearForm();
    updateJournalCount();

    /* hash share link */
    if (parsed) applyReading(parsed.spread, parsed.picks, '', { scroll: false });
    window.addEventListener('hashchange', function () {
      var p = parseHash();
      if (p) applyReading(p.spread, p.picks, '', { scroll: true });
    });

    /* outbound CTA tracking (no-op until a GA4 id is set) */
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a') : null;
      if (!a) return;
      var href = a.href || '';
      if (a.hasAttribute('data-guide-link') || href.indexOf('gumroad.com') > -1) {
        track('guide_click', { href: href });
      }
    });

    /* ad slot: show the placeholder only if a unit is pasted inside */
    var adInner = document.querySelector('.ad-inner');
    if (adInner && adInner.children.length > 0) {
      document.getElementById('ad-slot-main').hidden = false;
    }

    document.documentElement.setAttribute('data-app', 'ready');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
