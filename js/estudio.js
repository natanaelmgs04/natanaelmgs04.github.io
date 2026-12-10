/* Estúdio: abertura com a foto, mergulho em 3D no notebook e os projetos na tela.
   A página não rola: roda do mouse, toque, teclado e cliques movem a cena. */
(function () {
  'use strict';
  var D = document, root = D.documentElement;
  function $(s, c) { return (c || D).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || D).querySelectorAll(s)); }
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(.2,.8,.2,1)', IO = 'cubic-bezier(.65,0,.35,1)', ACC = 'cubic-bezier(.5,0,.75,0)';
  var FW = 1440, FH = 966;
  var LAP = { x: 1035, y: 500, w: 280 };            // o notebook na foto, em unidades do quadro
  function isMob() { return innerWidth <= 820; }
  function k(ms) { return RM ? 0 : ms; }
  function anim(el, kf, o) {
    if (!el) return null;
    o = Object.assign({ duration: 600, easing: EASE, fill: 'both' }, o || {});
    o.duration = k(o.duration); o.delay = k(o.delay || 0);
    return el.animate(kf, o);
  }
  function fin(a) { return a ? a.finished.catch(function () {}) : Promise.resolve(); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, k(ms)); }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ioEase(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  var stage = $('#stage'), frame = $('#frame'), plate = $('#plate'), cut = $('#cut'), badge = $('#badge'),
    script = $('#script'), wm = $('.frame .wm'), canvas = $('#gl'), screen = $('#screen'),
    slots = $$('.slot', screen), flash = $('.flash', screen), hit = $('#screenHit'),
    ticket = $('#ticket'), tTitle = $('#tTitle'), tRows = $('#tRows'), desc = $('#desc'),
    dKey = $('#dKey'), dText = $('#dText'), dLinks = $('#dLinks'), dNum = $('#dNum'),
    prevB = $('#prev'), nextB = $('#next'), mBadge = $('#mBadge'), veil = $('#veil');

  var CASES = [
    { title: 'MATCH.IA', rows: ['TCC · FIAP SCHOOL', 'PLATAFORMA WEB + IA', '2026'], key: '// match.ia', kind: 'iframe',
      text: '— a plataforma que encontra o arquiteto certo para cada cliente e explica o porquê. Na tela, o filme do próprio site: é só dar o play.',
      links: [['abrir o site ↗', 'https://matchia-oe46.onrender.com'], ['github ↗', 'https://github.com/natanaelmgs04/TCC---MatchAI']] },
    { title: 'CHOSENZEN', rows: ['ESTÚDIO VÍVIDO', 'JOGO · GODOT 4', '2026'], key: '// chosen zen', kind: 'video',
      text: '— um simulador de uma vida inteira, dos 14 anos à velhice. Cada escolha volta lá na frente. Na tela, o trailer.', links: [] },
    { title: 'ACHEBOOK', rows: ['FEITO PARA O MEU AVÔ', 'BIBLIOTECA + IA', '2026'], key: '// achebook', kind: 'video',
      text: '— os livros de papel e os digitais do meu avô numa busca só: diz na hora se ele tem o livro, e a IA ajuda quando o título some da memória. Na tela, o trailer.',
      links: [['github ↗', 'https://github.com/natanaelmgs04/acheBook']] },
    { title: 'GEO MOSAICO', rows: ['FUTURE FEST · FIAP', 'GUIA DE VIAGEM + IA', '2025'], key: '// geo mosaico', kind: 'slides',
      text: '— um guia de viagens com IA: você pergunta sobre um país e recebe um roteiro com datas, orçamento e interesses.',
      links: [['github ↗', 'https://github.com/natanaelmgs04/GeoMosaico']] },
    { title: 'ATLANTICOSEG', rows: ['CLIENTE REAL · NO AR', 'SITE DE SEGUROS', '2025'], key: '// atlanticoseg', kind: 'video',
      text: '— o site de uma corretora com mais de 25 anos, contado como um filme. Na tela: “Lá fora, tempestade.”',
      links: [['abrir o site ↗', 'https://atlanticoseg.com.br/'], ['github ↗', 'https://github.com/natanaelmgs04/AtlanticoSeg']] },
    { title: 'LABORATÓRIO', rows: ['16 REPOSITÓRIOS', 'ONDE APRENDI FAZENDO', '2025–2026'], key: '// laboratório', kind: 'lab',
      text: '— todos os outros repositórios do meu GitHub: atividades da escola, apps em Ionic, games em Godot e os primeiros servidores. Clique num deles para abrir.',
      links: [['github ↗', 'https://github.com/natanaelmgs04']] }
  ];
  var mode = 'hero', busy = false, cur = 0, sway = null, heroP = null, panelOpen = null, slideTimer = 0;

  /* ================= enquadramento ================= */
  function heroPose() {
    var W = innerWidth, H = innerHeight, s;
    if (isMob()) { s = Math.min(W / 700, 0.7 * H / FH); return { s: s, x: W / 2 - 770 * s, y: H - FH * s }; }
    s = Math.max(W / FW, H / FH);
    return { s: s, x: (W - FW * s) / 2, y: 0 };
  }
  function zoomPose(p, z) {   // aproxima mantendo o notebook da foto parado no mesmo ponto da tela
    var lx = p.x + LAP.x * p.s, ly = p.y + LAP.y * p.s, s = p.s * z;
    return { s: s, x: lx - LAP.x * s, y: ly - LAP.y * s };
  }
  function place(p) { frame.style.transform = 'translate3d(' + p.x + 'px,' + p.y + 'px,0) scale(' + p.s + ')'; }
  function fitHero(p) {
    if (isMob()) {
      frame.classList.add('m-fade');
      if (mBadge.firstChild) root.style.setProperty('--mbs', (mBadge.offsetWidth / 238).toFixed(4));
      return;
    }
    frame.classList.remove('m-fade');
    var W = innerWidth, H = innerHeight;
    var vl = Math.max(0, -p.x / p.s), vr = Math.min(FW, (W - p.x) / p.s), pad = 18 / p.s;
    wm.style.left = (vl + .6 * pad) + 'px';
    wm.style.width = (vr - vl - 1.2 * pad) + 'px';
    var vb = Math.min(FH, (H - p.y) / p.s);
    badge.style.left = Math.min(vl + pad + 34 - 172, 40) + 'px';
    badge.style.top = Math.min(-165, vb - 56 / p.s - 935) + 'px';
    script.style.left = (vr - pad - 46 - script.offsetWidth) + 'px';
  }
  function caseRect() {
    var W = innerWidth, H = innerHeight, w, h, cy;
    if (isMob()) {
      var uiB = 62 + ticket.offsetHeight + 16 + Math.max(60, desc.offsetHeight) + 14, bot = 70;
      var avail = H - uiB - bot;
      w = Math.max(160, Math.min(W - 28, avail / 1.3 * 1.6)); h = w / 1.6;
      cy = H - bot - .2 * h - h / 2;
    } else {
      var u = Math.min(W / 1440, H / 900), top = 66 * u, av = H - top - 28 * u;
      // a tela não passa por baixo do texto da esquerda (o bilhete pode cobrir a quina, como um adesivo)
      var room = W - 2 * (28 + 200 + 14) * u;
      h = Math.min(av / 1.28, .62 * W / 1.6, room / 1.06 / 1.6); w = h * 1.6;
      cy = top + (av - 1.28 * h) / 2 + .07 * h + h / 2;
    }
    return { cx: W / 2, cy: cy, w: w, h: h };
  }
  function putScreen(r) {
    screen.style.left = (r.cx - r.w / 2) + 'px'; screen.style.top = (r.cy - r.h / 2) + 'px';
    screen.style.width = r.w + 'px'; screen.style.height = r.h + 'px';
    hit.style.cssText = screen.style.cssText;
    root.style.setProperty('--bz', Math.round(r.w * .03) + 'px');
  }

  /* ================= 3D: o notebook ================= */
  var G = null;
  function makeGL() {
    var T = window.THREE;
    if (!T || !T.RoomEnvironment) return null;
    var r;
    try { r = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
    if (!r.getContext()) return null;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
    var FOV = 12, TAN = Math.tan(FOV * Math.PI / 360);
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, .1, 400);
    var pm = new T.PMREMGenerator(r);
    scene.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture;
    var key = new T.DirectionalLight(0xfff1e2, 1.5); key.position.set(-4, 6, 8); scene.add(key);
    var rim = new T.DirectionalLight(0xff9a50, 1.4); rim.position.set(6, 2, -6); scene.add(rim);
    var fill = new T.DirectionalLight(0xffc89a, .5); fill.position.set(0, -6, 4); scene.add(fill);
    var aniso = Math.min(8, r.capabilities.getMaxAnisotropy());

    function slab(w, h, rad, depth, bevel) {
      var s = new T.Shape(), x = -w / 2, y = -h / 2;
      s.moveTo(x + rad, y); s.lineTo(x + w - rad, y); s.quadraticCurveTo(x + w, y, x + w, y + rad);
      s.lineTo(x + w, y + h - rad); s.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      s.lineTo(x + rad, y + h); s.quadraticCurveTo(x, y + h, x, y + h - rad);
      s.lineTo(x, y + rad); s.quadraticCurveTo(x, y, x + rad, y);
      var g = new T.ExtrudeGeometry(s, { depth: depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 14 });
      g.translate(0, 0, -depth / 2); return g;
    }
    function keyboard() {
      var c = D.createElement('canvas'); c.width = 1024; c.height = 400;
      var x = c.getContext('2d'); x.fillStyle = '#1a1b1e'; x.fillRect(0, 0, 1024, 400);
      var y = 10, kh = 58, gap = 8;
      function kk(px, py, w, h) {
        x.fillStyle = '#0c0d0f'; x.beginPath(); var q = 7;
        x.moveTo(px + q, py); x.arcTo(px + w, py, px + w, py + h, q); x.arcTo(px + w, py + h, px, py + h, q); x.arcTo(px, py + h, px, py, q); x.arcTo(px, py, px + w, py, q); x.fill();
        x.fillStyle = 'rgba(255,255,255,.07)'; x.fillRect(px + 6, py + 3, w - 12, 2);
      }
      [14, 14, 14, 13, 12].forEach(function (n) { var kw = (1024 - 20 - gap * (n - 1)) / n; for (var i = 0; i < n; i++) kk(10 + i * (kw + gap), y, kw, kh); y += kh + gap; });
      kk(10, y, 1004, kh);
      var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = aniso; return t;
    }
    var ALU = new T.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: .34 });
    var g = new T.Group();
    var base = new T.Mesh(slab(3.2, 2.2, .13, .07, .015), ALU); base.rotation.x = -Math.PI / 2; g.add(base);
    var kb = new T.Mesh(new T.PlaneGeometry(2.86, 1.12), new T.MeshStandardMaterial({ map: keyboard(), roughness: .7, metalness: .1 }));
    kb.rotation.x = -Math.PI / 2; kb.position.set(0, .0512, -.36); g.add(kb);
    var pad = new T.Mesh(new T.PlaneGeometry(1.15, .7), new T.MeshStandardMaterial({ color: 0xb8bbbf, metalness: 1, roughness: .22 }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(0, .0512, .64); g.add(pad);
    var lid = new T.Group(); lid.position.set(0, .052, -1.08); g.add(lid);
    var shell = new T.Mesh(slab(3.2, 2.12, .13, .035, .012), ALU); shell.position.set(0, 1.06, -.03); lid.add(shell);
    var bezel = new T.Mesh(new T.PlaneGeometry(3.1, 2.02), new T.MeshStandardMaterial({ color: 0x050506, metalness: .3, roughness: .12 }));
    bezel.position.set(0, 1.06, .001); lid.add(bezel);
    var glass = new T.Mesh(new T.PlaneGeometry(2.98, 1.8625), new T.MeshStandardMaterial({ color: 0x020203, metalness: .2, roughness: .08, emissive: 0x050507 }));
    glass.position.set(0, 1.075, .003); lid.add(glass);
    // a origem do grupo fica no centro da tela com a tampa em pé
    g.position.set(0, -1.127, 1.08);
    var rig = new T.Group(); rig.add(g); scene.add(rig);

    var W = 1, H = 1;
    function size() {
      W = innerWidth; H = innerHeight;
      r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    }
    size();
    var qA = new T.Quaternion(), qB = new T.Quaternion(), eu = new T.Euler();
    function quat(rot, out) { eu.set(rot[0], rot[1], rot[2], 'ZYX'); return out.setFromEuler(eu); }
    function apply(p) {   // p: {px, py, pw, rot:[x,y,z], lid}
      var d = 2.98 * H / (p.pw * 2 * TAN), wpp = 2 * d * TAN / H;
      rig.position.set((p.px - W / 2) * wpp, (H / 2 - p.py) * wpp, -d);
      if (p.q) rig.quaternion.copy(p.q); else quat(p.rot, rig.quaternion);
      lid.rotation.x = p.lid || 0;
    }
    return {
      size: size, apply: apply,
      render: function () { r.render(scene, cam); },
      lerp: function (a, b, e, arc) {
        quat(a.rot, qA); quat(b.rot, qB);
        return {
          px: a.px + (b.px - a.px) * e,
          py: a.py + (b.py - a.py) * e - Math.sin(Math.PI * e) * (arc || 0),
          pw: a.pw * Math.pow(b.pw / a.pw, e),
          q: qA.clone().slerp(qB, e),
          lid: a.lid + (b.lid - a.lid) * e
        };
      }
    };
  }
  function ensureGL() {
    if (G === null) { G = makeGL() || false; if (!G) root.classList.add('no-gl'); }
    return G;
  }
  // pose do notebook 3D por cima do notebook da foto (costas da tampa para a câmera)
  var HERO_ROT = [0.05, Math.PI + 0.8, 0.08], HERO_LID = -0.1;
  function heroLap(p) {
    p = p || heroP;
    return { px: p.x + LAP.x * p.s, py: p.y + LAP.y * p.s, pw: LAP.w * p.s, rot: HERO_ROT, lid: HERO_LID };
  }
  function caseLap() { var r = caseRect(); return { px: r.cx, py: r.cy, pw: r.w, rot: [0, 0, 0], lid: 0 }; }
  function fly(a, b, dur, arc, onT) {
    return new Promise(function (res) {
      if (!G || RM) { if (G) { G.apply(b); G.render(); } onT && onT(1, 1); return res(); }
      var t0 = performance.now();
      (function f(now) {
        var t = clamp((now - t0) / dur, 0, 1), e = ioEase(t);
        G.apply(G.lerp(a, b, e, arc)); G.render(); onT && onT(e, t);
        if (t < 1) requestAnimationFrame(f); else res();
      })(t0);
    });
  }

  /* ================= casos ================= */
  function fillCase(i) {
    var c = CASES[i];
    tTitle.textContent = c.title; tTitle.style.fontSize = '';
    var cw = tTitle.clientWidth, sw = tTitle.scrollWidth;
    if (sw > cw && cw > 0) tTitle.style.fontSize = (parseFloat(getComputedStyle(tTitle).fontSize) * cw / sw * .98) + 'px';
    tRows.innerHTML = c.rows.map(function (r) { return '<span>' + r + '</span>'; }).join('');
    dKey.textContent = c.key; dText.textContent = c.text;
    dLinks.innerHTML = c.links.map(function (l) { return '<a href="' + l[1] + '" target="_blank" rel="noopener">' + l[0] + '</a>'; }).join('') +
      (c.kind === 'video' ? '<button type="button" data-sound>ligar o som</button>' : '');
    dNum.textContent = ('0' + (i + 1)).slice(-2) + ' / ' + ('0' + CASES.length).slice(-2);
    prevB.classList.toggle('dim', i === 0);
    if (window.__rail) window.__rail();
    prevB.querySelector('.t').innerHTML = i === 0 ? 'meu <br>estúdio' : 'projeto <br>anterior';
    hit.classList.toggle('on', c.kind === 'video' || c.kind === 'slides');
    root.style.setProperty('--th', ticket.offsetHeight + 'px');
  }
  function caseIn(first) {
    anim(ticket, [{ opacity: 0, transform: tf('translateY(-60px) rotate(-6deg)') }, { opacity: 1, transform: tf('translateY(6px) rotate(1.2deg)'), offset: .7 }, { opacity: 1, transform: tf('none') }],
      { duration: 800, delay: first ? 150 : 0 });
    [].forEach.call(desc.children, function (el, j) {
      anim(el, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: (first ? 250 : 80) + j * 70 });
    });
  }
  function caseOut() {
    var a = anim(ticket, [{ opacity: 1, transform: tf('none') }, { opacity: 0, transform: tf('translateY(-40px) rotate(4deg)') }], { duration: 380, easing: ACC });
    [].forEach.call(desc.children, function (el, j) {
      anim(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 300, delay: j * 40, easing: ACC });
    });
    return fin(a);
  }
  function tf(s) { return isMob() ? 'translateX(-50%) ' + (s === 'none' ? '' : s) : s; }

  function stopAll() {
    slots.forEach(function (s) { var v = $('video', s); if (v) { v.pause(); v.muted = true; } });
    clearInterval(slideTimer);
    var fr = $('iframe', slots[0]);
    if (fr && fr.getAttribute('src')) fr.setAttribute('src', 'about:blank');
  }
  function playOnly(i) {
    stopAll();
    var s = slots[i], v = $('video', s), fr = $('iframe', s), sl = $('.slides', s);
    if (v) { v.preload = 'auto'; try { v.currentTime = 0; } catch (e) {} var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    if (fr) fr.setAttribute('src', fr.dataset.src);
    if (CASES[i].kind === 'lab') syncLab();
    if (sl) {
      var imgs = $$('img', sl), n = 0;
      imgs.forEach(function (im) { if (!im.src) im.src = im.dataset.src; im.classList.remove('on'); });
      imgs[0].classList.add('on');
      slideTimer = setInterval(function () { imgs[n].classList.remove('on'); n = (n + 1) % imgs.length; imgs[n].classList.add('on'); }, 3600);
    }
  }
  function preload(i) {
    var s = slots[i % slots.length], v = $('video', s);
    if (v && v.preload === 'none') v.preload = 'metadata';
    $$('.slides img', s).slice(0, 2).forEach(function (im) { if (!im.src) im.src = im.dataset.src; });
  }
  function showSlot(i, from) {
    slots.forEach(function (s, j) { s.classList.toggle('on', j === i || j === from); });
  }

  /* ================= estúdio → notebook ================= */
  function heroOut() {
    if (sway) { sway.cancel(); sway = null; }
    var o = { duration: 380, easing: ACC, fill: 'forwards' };
    anim(wm, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-40px)', opacity: 0 }], o);
    anim(script, [{ opacity: 1 }, { opacity: 0 }], o);
    anim(badge, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-110%) rotate(-6deg)', opacity: 0 }], o);
    $$('.m-only').forEach(function (el) { anim(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }); });
  }
  function heroIn() {
    var o = { duration: 700, fill: 'forwards' };
    anim(wm, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], o);
    anim(script, [{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], { duration: 700, delay: 250, fill: 'forwards', easing: 'cubic-bezier(.5,0,.3,1)' });
    $$('.m-only').forEach(function (el) { anim(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, fill: 'forwards' }); });
    var b = anim(badge, [{ transform: 'translateY(-110%) rotate(6deg)', opacity: 0 }, { transform: 'translateY(0) rotate(-2deg)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 1100, fill: 'forwards' });
    fin(b).then(startSway);
  }
  function startSway() {
    if (RM || mode !== 'hero' || isMob()) return;
    if (sway) sway.cancel();
    sway = badge.animate([{ transform: 'rotate(-1.1deg)' }, { transform: 'rotate(1.1deg)' }], { duration: 3200, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
  }

  function toCase(target) {
    if (busy || mode === 'case') return;
    busy = true; D.body.classList.add('busy');
    cur = target || 0; fillCase(cur);
    var g = ensureGL();
    heroOut();
    stage.classList.add('m-case');
    var p0 = heroPose(), p1 = zoomPose(p0, 2.3);
    wait(240).then(function () {
      frame.style.setProperty('--glide', '1.5s');
      frame.classList.add('glide'); place(p1);
      var fa = anim(frame, [{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(16px)' }], { duration: 1150, delay: 120, easing: IO, fill: 'forwards' });
      if (g) {
        canvas.style.opacity = 0;
        var from = heroLap(p0), to = caseLap();
        return Promise.all([fin(fa), fly(from, to, 1650, innerHeight * .06, function (e, t) { canvas.style.opacity = clamp(t / .14, 0, 1); })]);
      }
      return fin(fa);
    }).then(arriveCase);
  }
  function arriveCase() {
    mode = 'case'; D.body.classList.add('is-case'); D.body.classList.remove('busy');
    putScreen(caseRect());
    screen.classList.add('on'); screen.style.opacity = 1;
    anim(flash, [{ opacity: 0 }, { opacity: .55 }, { opacity: 0 }], { duration: 600, easing: 'ease-out', fill: 'none' });
    showSlot(cur);
    anim(slots[cur], [{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], { duration: 700, fill: 'forwards' });
    playOnly(cur); caseIn(true); preload(cur + 1);
    setNav();
    wait(700).then(function () { busy = false; frame.classList.remove('glide'); });
  }
  function swapTo(n) {
    if (busy || mode !== 'case') return;
    n = (n + CASES.length) % CASES.length;
    if (n === cur) return;
    busy = true;
    var from = cur;
    var a = anim(slots[from], [{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' });
    Promise.all([caseOut(), fin(a)]).then(function () {
      stopAll();
      cur = n; fillCase(n);
      if (isMob()) putScreen(caseRect());
      if (G && isMob()) { G.apply(caseLap()); G.render(); }
      showSlot(n);
      anim(flash, [{ opacity: 0 }, { opacity: .35 }, { opacity: 0 }], { duration: 420, easing: 'ease-out', fill: 'none' });
      anim(slots[n], [{ opacity: 0, transform: 'scale(1.04)' }, { opacity: 1, transform: 'none' }], { duration: 500, fill: 'forwards' });
      playOnly(n); caseIn(false); preload(n + 1);
      return wait(520);
    }).then(function () { busy = false; });
  }
  function toHero() {
    if (busy || mode !== 'case') return;
    busy = true;
    var sa = anim(screen, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    Promise.all([caseOut(), fin(sa)]).then(function () {
      stopAll(); screen.classList.remove('on'); sa.cancel(); screen.style.opacity = 0;
      mode = 'hero'; D.body.classList.remove('is-case'); stage.classList.remove('m-case'); setNav();
      var p0 = heroPose(); heroP = p0;
      frame.classList.remove('glide'); place(zoomPose(p0, 2.3));
      frame.getAnimations().forEach(function (a) { a.cancel(); });
      frame.style.opacity = 0;
      void frame.offsetWidth;
      frame.style.setProperty('--glide', '1.3s'); frame.classList.add('glide'); place(p0); fitHero(p0);
      var fa = anim(frame, [{ opacity: 0, filter: 'blur(16px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: 1100, delay: 250, easing: IO, fill: 'forwards' });
      fin(fa).then(function () { frame.getAnimations().forEach(function (a) { a.cancel(); }); frame.style.opacity = ''; });
      wait(420).then(heroIn);
      var fl = G ? fly(caseLap(), heroLap(p0), 1400, innerHeight * .05, function (e, t) { canvas.style.opacity = 1 - clamp((t - .78) / .2, 0, 1); }) : Promise.resolve();
      return Promise.all([fl, wait(1300)]);
    }).then(function () { canvas.style.opacity = 0; frame.classList.remove('glide'); busy = false; });
  }
  function setNav() {
    $$('.tags.l .tag').forEach(function (b) { b.setAttribute('aria-current', String(b.dataset.go === mode)); });
    if (window.__rail) window.__rail();
  }
  function next() { if (mode === 'hero') toCase(0); else swapTo(cur + 1); }
  function prev() { if (mode !== 'case') return; if (cur === 0) toHero(); else swapTo(cur - 1); }

  /* ================= painéis ================= */
  function openPanel(id) {
    var p = D.getElementById(id); if (!p) return;
    if (panelOpen) closePanel(true);
    panelOpen = p; p.classList.add('on'); p.setAttribute('aria-hidden', 'false'); veil.classList.add('on');
    p.scrollTop = 0; setTimeout(function () { $('.x', p).focus({ preventScroll: true }); }, 50);
  }
  function closePanel(silent) {
    if (!panelOpen) return;
    panelOpen.classList.remove('on'); panelOpen.setAttribute('aria-hidden', 'true'); veil.classList.remove('on');
    panelOpen = null;
  }

  /* ================= laboratório: confere o GitHub e acrescenta repositórios novos ================= */
  // ficam de fora: os projetos com caso próprio, o perfil, o repositório vazio, o fork de outra pessoa e o OPBRSP (dados bancários)
  var LAB_SKIP = ['achebook', 'natanaelmgs04.github.io', 'tcc---matchai', 'chozen-zen', 'geomosaico', 'atlanticoseg',
    'natanaelmgs04', 'meu-perfil', 'larissakich', 'opbrsp'];
  var labDone = false;
  function syncLab() {
    if (labDone || !window.fetch) return; labDone = true;
    var list = $('#labList'); if (!list) return;
    var have = $$('a', list).map(function (a) { return a.href.split('/').pop().toLowerCase(); });
    fetch('https://api.github.com/users/natanaelmgs04/repos?per_page=100&sort=created').then(function (r) { return r.ok ? r.json() : []; }).then(function (repos) {
      var added = 0;
      repos.forEach(function (r) {
        var n = r.name.toLowerCase();
        if (r.private || LAB_SKIP.indexOf(n) >= 0 || have.indexOf(n) >= 0) return;
        var li = D.createElement('li'), a = D.createElement('a'), b = D.createElement('b'), sp = D.createElement('span');
        li.className = 'new'; a.href = r.html_url; a.target = '_blank'; a.rel = 'noopener';
        b.textContent = r.name + '/';
        sp.textContent = [String(r.created_at).slice(0, 4), r.description || 'repositório novo', r.language].filter(Boolean).join(' · ');
        a.appendChild(b); a.appendChild(sp); li.appendChild(a); list.insertBefore(li, list.firstChild); added++;
      });
      if (!added) return;
      var total = have.length + added;
      $('#labCount').textContent = '(' + total + ' repositórios)';
      CASES[CASES.length - 1].rows[0] = total + ' REPOSITÓRIOS';
      if (mode === 'case' && cur === CASES.length - 1) fillCase(cur);
    }).catch(function () {});
  }

  /* ================= entradas ================= */
  var lock = 0;
  addEventListener('wheel', function (e) {
    if (panelOpen || e.target.closest('.panel')) return;
    if (e.target.closest('.lab')) { var l = e.target.closest('.lab'); if (l.scrollHeight > l.clientHeight + 4) return; }
    e.preventDefault();
    var now = Date.now(); if (now < lock || Math.abs(e.deltaY) < 18) return;
    lock = now + 900;
    if (e.deltaY > 0) next(); else prev();
  }, { passive: false });
  var t0 = null;
  addEventListener('touchstart', function (e) { t0 = panelOpen ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY }; }, { passive: true });
  addEventListener('touchmove', function (e) { if (!panelOpen && !e.target.closest('.lab')) e.preventDefault(); }, { passive: false });
  addEventListener('touchend', function (e) {
    if (!t0) return;
    var dx = e.changedTouches[0].clientX - t0.x, dy = e.changedTouches[0].clientY - t0.y; t0 = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 40) return;
    if (mode === 'hero') { if (dy < -40 && Math.abs(dy) > Math.abs(dx)) toCase(0); return; }
    if (Math.abs(dy) > Math.abs(dx)) { if (dy < 0) next(); else prev(); } else { if (dx < 0) next(); else prev(); }
  });
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (panelOpen) closePanel(); else if (mode === 'case') toHero(); return; }
    if (panelOpen || e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target.tagName || '').toLowerCase();
    if (e.key === ' ' && (tag === 'button' || tag === 'a')) return;
    if (['ArrowDown', 'PageDown', ' ', 'ArrowRight'].indexOf(e.key) >= 0) { e.preventDefault(); next(); }
    else if (['ArrowUp', 'PageUp', 'ArrowLeft'].indexOf(e.key) >= 0) { e.preventDefault(); prev(); }
  });
  D.addEventListener('click', function (e) {
    var el = e.target.closest('[data-go],[data-panel],[data-close],[data-copy],[data-sound]');
    if (!el) return;
    if (el.hasAttribute('data-panel')) { e.preventDefault(); openPanel(el.dataset.panel); return; }
    if (el.hasAttribute('data-close')) closePanel();
    if (el.dataset.go === 'case') { if (mode === 'hero') toCase(0); }
    else if (el.dataset.go === 'hero') toHero();
    if (el.hasAttribute('data-copy')) {
      var txt = el.dataset.copy, old = el.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { el.textContent = 'copiado ✓'; }, function () { el.textContent = 'não deu'; })
        .then(function () { setTimeout(function () { el.textContent = old; }, 1600); });
    }
    if (el.hasAttribute('data-sound')) {
      var v = $('video', slots[cur]); if (!v) return;
      v.muted = !v.muted; el.textContent = v.muted ? 'ligar o som' : 'desligar o som';
      if (!v.muted && v.paused) v.play().catch(function () {});
    }
  });
  veil.addEventListener('click', function () { closePanel(); });
  nextB.addEventListener('click', next);
  prevB.addEventListener('click', prev);
  hit.addEventListener('click', next);

  /* profundidade: as camadas da foto andam em velocidades diferentes com o mouse */
  var par = { x: 0, y: 0, tx: 0, ty: 0, run: false };
  var layers = [[plate, .35], [wm, .9], [cut, 1.5], [badge, 2.1], [script, 2.4]];
  if (matchMedia('(pointer: fine)').matches && !RM) {
    addEventListener('pointermove', function (e) {
      par.tx = e.clientX / innerWidth - .5; par.ty = e.clientY / innerHeight - .5;
      if (!par.run && mode === 'hero') { par.run = true; requestAnimationFrame(parLoop); }
    });
  }
  function parLoop() {
    par.x += (par.tx - par.x) * .08; par.y += (par.ty - par.y) * .08;
    layers.forEach(function (l) { l[0].style.translate = (-par.x * 14 * l[1]).toFixed(2) + 'px ' + (-par.y * 8 * l[1]).toFixed(2) + 'px'; });
    if (mode === 'hero' && (Math.abs(par.tx - par.x) > .001 || Math.abs(par.ty - par.y) > .001)) requestAnimationFrame(parLoop);
    else par.run = false;
  }

  /* balanço do crachá ao passar o mouse */
  $('.hit', badge).addEventListener('pointerenter', function () {
    if (mode !== 'hero' || RM) return;
    badge.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(0)' }],
      { duration: 1400, easing: 'ease-out', composite: 'add' });
  });

  /* ================= trilho de progresso: estúdio + projetos ================= */
  var rail = D.createElement('nav');
  rail.className = 'rail'; rail.setAttribute('aria-label', 'Onde você está');
  rail.innerHTML = '<span class="fill"></span>' + ['meu estúdio'].concat(CASES.map(function (c) { return c.title.toLowerCase(); }))
    .map(function (t, k) { return '<button type="button" data-k="' + k + '" aria-label="' + t + '"><span>' + t + '</span><i></i></button>'; }).join('');
  $('#ui').appendChild(rail);
  var railB = $$('button', rail);
  window.__rail = function () { updRail(); };
  function updRail() {
    var k = mode === 'hero' ? 0 : cur + 1;
    railB.forEach(function (b, j) { b.classList.toggle('on', j === k); b.classList.toggle('past', j < k); b.setAttribute('aria-current', String(j === k)); });
    rail.style.setProperty('--p', (k / (railB.length - 1)).toFixed(3));
  }
  updRail();
  rail.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || busy) return;
    var k = +b.dataset.k;
    if (k === 0) toHero(); else if (mode === 'hero') toCase(k - 1); else swapTo(k - 1);
  });

  /* barra de leitura dos painéis */
  $$('.panel').forEach(function (p) {
    var bar = D.createElement('i'); bar.className = 'readbar'; bar.setAttribute('aria-hidden', 'true');
    p.insertBefore(bar, p.firstChild);
    p.addEventListener('scroll', function () {
      var m = p.scrollHeight - p.clientHeight;
      bar.style.setProperty('--rp', m > 0 ? (p.scrollTop / m).toFixed(3) : 0);
    }, { passive: true });
  });

  /* ================= cursor próprio ================= */
  if (matchMedia('(pointer: fine)').matches && matchMedia('(hover: hover)').matches) {
    var cd = D.createElement('div'), cr = D.createElement('div'), curTxt = D.createElement('b');
    cd.className = 'cur-dot'; cr.className = 'cur-ring'; cr.appendChild(curTxt);
    D.body.appendChild(cd); D.body.appendChild(cr); root.classList.add('has-cur');
    var cx = innerWidth / 2, cy = innerHeight / 2, rx = cx, ry = cy, cRun = false;
    var LABELS = [['#next, .screen-hit', 'próximo'], ['#prev', 'voltar'], ['.rail button', ''], ['.badge .hit', 'oi!']];
    function curLoop() {
      rx += (cx - rx) * (RM ? 1 : .2); ry += (cy - ry) * (RM ? 1 : .2);
      cr.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      if (Math.abs(cx - rx) > .1 || Math.abs(cy - ry) > .1) requestAnimationFrame(curLoop); else cRun = false;
    }
    addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      cx = e.clientX; cy = e.clientY;
      cd.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      root.classList.add('cur-on');
      if (!cRun) { cRun = true; requestAnimationFrame(curLoop); }
    }, { passive: true });
    D.addEventListener('pointerover', function (e) {
      var t = e.target;
      if (t.tagName === 'IFRAME') { root.classList.remove('cur-on'); return; }
      var lab = '', link = false;
      for (var i = 0; i < LABELS.length; i++) if (t.closest(LABELS[i][0])) { lab = LABELS[i][1]; link = true; break; }
      if (!link && t.closest('a, button, [role="button"]')) { link = true; lab = t.closest('a[target="_blank"]') ? 'abrir' : ''; }
      curTxt.textContent = lab;
      cr.classList.toggle('link', link && !lab); cr.classList.toggle('label', !!lab); cd.classList.toggle('link', link);
    });
    D.documentElement.addEventListener('mouseleave', function () { root.classList.remove('cur-on'); });
    addEventListener('pointerdown', function () { cr.classList.add('down'); });
    addEventListener('pointerup', function () { cr.classList.remove('down'); });
  }

  /* ================= tamanho da janela ================= */
  function layout() {
    if (mode === 'hero') { heroP = heroPose(); frame.classList.remove('glide'); place(heroP); fitHero(heroP); }
    else {
      fillCase(cur); putScreen(caseRect());
      if (G) { G.size(); G.apply(caseLap()); G.render(); }
    }
    if (G && mode === 'hero') G.size();
  }
  var rz = 0;
  addEventListener('resize', function () { cancelAnimationFrame(rz); rz = requestAnimationFrame(layout); });

  /* ================= abertura ================= */
  { var cl = badge.cloneNode(true); cl.removeAttribute('id'); cl.classList.remove('pre'); mBadge.appendChild(cl); }
  heroP = heroPose(); place(heroP); fitHero(heroP); setNav();

  function entrance() {
    if (root.dataset.in) return; root.dataset.in = '1';
    fitHero(heroP);
    if (RM) { $$('.pre').forEach(function (el) { el.style.opacity = 1; }); return; }
    $$('.tags .tag').forEach(function (t, i) {
      t.closest('.tags').style.opacity = 1;
      anim(t, [{ opacity: 0, transform: 'translateY(-40px) rotate(-4deg)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 120 + i * 80, easing: 'cubic-bezier(.3,1.5,.5,1)' })
        .finished.then(function (a) { a.cancel(); }).catch(function () {});
    });
    anim(wm, [{ opacity: 0, transform: 'translateY(60px)', clipPath: 'inset(100% 0 0 0)' }, { opacity: 1, transform: 'none', clipPath: 'inset(0 0 0 0)' }], { duration: 1100, delay: 260 });
    anim(script, [{ opacity: 0, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], { duration: 900, delay: 1050, easing: 'cubic-bezier(.5,0,.3,1)' });
    var b = anim(badge, [{ opacity: 0, transform: 'translateY(-120%) rotate(8deg)' }, { opacity: 1, transform: 'translateY(0) rotate(-3deg)', offset: .6 }, { opacity: 1, transform: 'rotate(1.6deg)', offset: .8 }, { opacity: 1, transform: 'rotate(0)' }], { duration: 1500, delay: 700 });
    fin(b).then(startSway);
    $$('.m-only').forEach(function (el, i) { anim(el, [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 900, delay: 300 + i * 220 }); });
    anim($('.hint'), [{ opacity: 0 }, { opacity: .85 }], { duration: 600, delay: 1800 });
    setTimeout(function () { ensureGL(); if (G) { G.apply(heroLap()); G.render(); } }, 900);
  }
  var ready = Promise.all([
    D.fonts && D.fonts.ready ? D.fonts.ready : Promise.resolve(),
    new Promise(function (r) { if (plate.complete) r(); else { plate.addEventListener('load', r); plate.addEventListener('error', r); } })
  ]);
  Promise.race([ready, new Promise(function (r) { setTimeout(r, 2500); })]).then(function () { requestAnimationFrame(entrance); });
  setTimeout(entrance, 4000);

  // atalho para testes: #projetos abre direto nos projetos
  if (/projetos|portfolio/.test(location.hash)) setTimeout(function () { toCase(0); }, 1200);
  window.__estudio = { toCase: toCase, toHero: toHero, swapTo: swapTo, G: function () { return G; }, heroLap: heroLap, set: function (rot, lid, lap) { HERO_ROT = rot; HERO_LID = lid; if (lap) LAP = lap; } };
})();
