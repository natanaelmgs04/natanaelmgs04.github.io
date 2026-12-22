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
    { title: 'DRÁGEA', rows: ['PROJETO DA ESCOLA, REFEITO', 'SISTEMA DE FARMÁCIA', '2026'], key: '// drágea', kind: 'video',
      text: '— remédios, pacientes, vendas e estoque de uma farmácia no mesmo lugar, com uma abertura em 3D que se conta no scroll. Na tela, o filme.',
      links: [['github ↗', 'https://github.com/natanaelmgs04/Farmacia/tree/claude/vigilant-bohr-169l3a']] },
    { title: 'GEO MOSAICO', rows: ['FUTURE FEST · FIAP', 'GUIA DE VIAGEM + IA', '2025'], key: '// geo mosaico', kind: 'slides',
      text: '— um guia de viagens com IA: você pergunta sobre um país e recebe um roteiro com datas, orçamento e interesses.',
      links: [['github ↗', 'https://github.com/natanaelmgs04/GeoMosaico']] },
    { title: 'ATLANTICOSEG', rows: ['CLIENTE REAL · NO AR', 'SITE DE SEGUROS', '2025'], key: '// atlanticoseg', kind: 'video',
      text: '— o site de uma corretora com mais de 25 anos, contado como um filme. Na tela: “Lá fora, tempestade.”',
      links: [['abrir o site ↗', 'https://atlanticoseg.com.br/'], ['github ↗', 'https://github.com/natanaelmgs04/AtlanticoSeg']] },
    { title: 'LABORATÓRIO', rows: ['15 REPOSITÓRIOS', 'ONDE APRENDI FAZENDO', '2025–2026'], key: '// laboratório', kind: 'lab',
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
    dLinks.innerHTML = (c.kind !== 'lab' ? '<button type="button" class="more" data-panel="detalhes">ver detalhes</button>' : '') + c.links.map(function (l) { return '<a href="' + l[1] + '" target="_blank" rel="noopener">' + l[0] + '</a>'; }).join('') +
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
    if (id === 'detalhes') renderDetails(cur);
    if (id === 'sobre') countUp();
    panelOpen = p; p.classList.add('on'); p.setAttribute('aria-hidden', 'false'); veil.classList.add('on');
    p.scrollTop = 0; setTimeout(function () { $('.x', p).focus({ preventScroll: true }); }, 50);
  }
  function closePanel(silent) {
    if (!panelOpen) return;
    if (panelOpen.id === 'detalhes') { stopDetails(); closeLb(); }
    panelOpen.classList.remove('on'); panelOpen.setAttribute('aria-hidden', 'true'); veil.classList.remove('on');
    panelOpen = null;
  }

  /* ================= laboratório: confere o GitHub e acrescenta repositórios novos ================= */
  // ficam de fora: os projetos com caso próprio, o perfil, o repositório vazio, o fork de outra pessoa e o OPBRSP (dados bancários)
  var LAB_SKIP = ['achebook', 'natanaelmgs04.github.io', 'tcc---matchai', 'chozen-zen', 'geomosaico', 'atlanticoseg', 'farmacia',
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
  // a foto de fundo e o recorte andam juntos (o fundo também tem a pessoa: se separarem, aparece um contorno duplicado)
  var layers = [[plate, .5], [cut, .5], [wm, 1.2], [badge, 2.1], [script, 2.4]];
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

  /* ================= detalhes de cada projeto (o que a versão longa contava) ================= */
  var DETAILS = [
    { mark: 'match', eyebrow: '01 · TCC · FIAP School · 2026', name: ['match', '.IA'],
      lede: 'A plataforma que encontra o arquiteto certo para cada cliente, e explica o porquê.',
      body: 'O cliente descreve o projeto, os arquitetos mostram o que já construíram, e a IA calcula a compatibilidade entre os dois. Está no ar e vai para a banca do TCC.',
      reel: { src: 'video/match-ia-reel.mp4', poster: 'img/poster-match.webp', cap: 'Reel de lançamento · 0:30' },
      quote: { q: 'Seria perfeito ter uma IA que responda ao meu jeito de projetar.', by: 'Teresa, arquiteta entrevistada na pesquisa de campo. A frase virou o ponto de partida do produto.' },
      featH: 'O que eu fiz',
      feats: [['Match com categorias', 'O resultado separa arquitetos ocupados, de outra cidade ou fora do orçamento. O cliente nunca fica sem resposta.'],
        ['Gemini integrado', 'Cada compatibilidade vem com uma explicação gerada por IA, e um assistente ajuda a montar o briefing.'],
        ['Design system próprio', 'Modo escuro, contraste WCAG, navegação por teclado e conformidade com a LGPD.'],
        ['Do produto à vitrine', 'Pitch deck de 19 pranchas, campanha “Deu match”, app em Ionic e vídeo em Remotion.']],
      facts: [['Meu papel', 'Fundador · Produto & Tecnologia'], ['Equipe', '6 founders'], ['Front-end', 'HTML, CSS e JS puros'], ['Back-end', 'Node, Express, MongoDB']],
      shots: [['img/match-home.webp', 'Início do site'], ['img/pitch-0.webp', 'Pitch deck — capa'], ['img/pitch-2.webp', 'Pitch deck — o problema'], ['img/match-planos.webp', 'Planos']] },
    { mark: 'zen', eyebrow: '02 · Estúdio Vívido · Godot 4.7', name: ['Chosen', 'Zen'],
      lede: 'Um simulador de uma vida inteira. Cada escolha volta lá na frente.',
      body: 'Tudo começa com uma cola que não era sua embaixo da carteira. Essa acusação injusta atravessa a escola, o primeiro emprego, a vida adulta e a velhice.',
      big: { n: '14 anos', k: 'Fase 1 · Família', t: 'Uma noite em casa. Contar ou esconder o que aconteceu na escola.' },
      featH: 'O que tem dentro',
      feats: [['Cinco fases, uma história', 'O Lucas te recebe no café conforme o que você fez na escola. Na vida adulta, seu filho passa pelo que você passou.'],
        ['Finais de verdade', 'Uma escolha fatal na Juventude, morte por velhice com epitáfio, salvamento e capítulos no menu.'],
        ['Mapas vivos', 'Portas que abrem, chuva nas janelas, vapor da panela, o gato Mingau, e a mesma casa 58 anos depois.'],
        ['Cutscenes de cinema', 'Retratos com expressões, impact frame, câmera lenta e trilha por momento.']],
      facts: [['Gênero', 'Life sim narrativo'], ['Plataformas', 'Navegador e Windows'], ['Modelo', 'R$ 19,90, compra única'], ['Arte e som', 'Pixel art e trilha geradas por código']],
      shots: [['img/cz-f3.webp', 'Fase 1 · Família'], ['img/cz-menu.webp', 'Menu inicial — v0.4'], ['img/cz-linha.webp', 'Linha da vida'], ['img/cz-57anos.webp', 'A mesma casa, décadas depois']] },
    { mark: 'livros', eyebrow: '03 · Para o meu avô · 2026', name: ['ache', 'Book'],
      lede: 'Uma estante só para os livros de papel e os digitais do meu avô Jessé, que é apaixonado por livros.',
      body: 'Os livros de papel vêm da planilha dele e os digitais, de uma pasta. O que mudar lá aparece na estante sozinho.',
      quote: { q: 'Sim, você tem O Peregrino.', by: 'Ele digita o título e a resposta vem assim, em uma frase.' },
      featH: 'O que tem dentro',
      feats: [['Busca que responde', 'Título e ISBN dizem se ele tem o livro. Autor, assunto e editora mostram todos os livros dele.'],
        ['Descrever com IA', 'Quando ele não lembra o nome: “aquele livro antigo de um monge sobre seguir Jesus”.'],
        ['Estante em arco', 'Lombadas em perspectiva, o livro do meio de capa e a ficha que cresce a partir dela.'],
        ['Planilha e pasta vivas', 'Adicionar um livro grava a linha na planilha ou copia o arquivo para a pasta.'],
        ['Feito para instalar em casa', 'Um zip, dois cliques, e roda no computador dele sem internet.']],
      facts: [],
      shots: [['img/ache-estante.webp', 'A estante'], ['img/ache-autor.webp', 'Busca por autor'], ['img/ache-ficha.webp', 'Ficha do livro'], ['img/ache-fontes.webp', 'Planilha e pasta']] },
    { mark: 'cura', eyebrow: '04 · FIAP School, refeito · 2026', name: ['drá', 'gea'],
      lede: 'A farmácia inteira numa cápsula só: remédios, pacientes, vendas e estoque no mesmo lugar.',
      body: 'Começou como uma atividade da escola, com cadastro e consulta. Voltei nela e refiz tudo: a marca, o site, o sistema e um filme com narração.',
      quote: { q: 'O que vence primeiro sai primeiro.', by: 'A regra do estoque: cada venda baixa sozinha do lote que está mais perto de vencer.' },
      featH: 'O que tem dentro',
      feats: [['Uma cápsula em 3D', 'Ela abre, espalha os grânulos e vira a caixa, a ficha e o frasco conforme a página rola.'],
        ['Estoque com validade', 'Lotes com data e quantidade, e avisos do que venceu, do que vence em 30 dias e do que está acabando.'],
        ['Busca no balcão', 'Nome, código, lote, documento ou data, tudo no mesmo campo.'],
        ['O filme', '43 segundos com narração em português e legendas, do primeiro cadastro à busca.']],
      facts: [['3D e scroll', 'Three.js, GSAP e Lenis'], ['Front-end', 'HTML, CSS e JS puros'], ['Back-end', 'Node e Express 5'], ['Dados', 'MongoDB']],
      shots: [['img/drg-abertura.webp', 'A abertura em 3D'], ['img/drg-remedios.webp', 'Medicamentos'], ['img/drg-estoque.webp', 'Estoque com validade'], ['img/drg-venda.webp', 'O cupom da venda']] },
    { mark: 'geo', eyebrow: '05 · Future Fest · FIAP School · 2025', name: ['Geo', 'Mosaico'],
      lede: 'Um guia de viagens com IA para descobrir o mundo com mais consciência.',
      body: 'Uma empresa B-Corp de geografia e turismo. Você pergunta sobre um país e recebe um guia; se for assinante, a IA monta um roteiro com datas, orçamento e interesses.',
      featH: 'O que tem dentro',
      feats: [['Chatbot com Gemini 2.5 Pro', 'Responde dúvidas de geografia e turismo e gera guias de viagem.'],
        ['Roteiro sob medida', 'A partir de destino, datas, número de pessoas, orçamento e interesses.'],
        ['Contas de verdade', 'Cadastro e login com senha criptografada, sessões e páginas protegidas.'],
        ['Ranking de cidades', 'Notas dos usuários salvas no MongoDB, e planos de R$ 5 a R$ 20.']],
      facts: [['Meu papel', 'Co-fundador & Estrategista'], ['Equipe', 'Julya Vitória e Gabriel Milanez'], ['Back-end', 'Node, Express 5, MongoDB'], ['IA', 'Google Gemini 2.5 Pro']],
      shots: [['img/geo-hero.webp', 'Início'], ['img/geo-personalizar.webp', 'Roteiro personalizado'], ['img/geo-tours.webp', 'Destinos e tours']] },
    { mark: 'seg', eyebrow: '06 · Cliente real · No ar', name: ['Atlantico', 'Seg'],
      lede: 'O site de uma corretora de seguros com mais de 25 anos de mercado, contado como um filme.',
      body: 'Conforme o visitante rola a página, um carro atravessa a cena e cada cobertura do seguro auto aparece no momento certo.',
      quote: { q: 'Proteção do tamanho do Atlântico.', by: 'O slogan da corretora, que guia o site inteiro.' },
      featH: 'O que tem dentro',
      feats: [['Seguro auto em cenas', 'Colisão e danos, roubo e furto, assistência 24h, carro reserva e guincho, e cobertura para terceiros.'],
        ['Um filme de 80 segundos', '“Lá fora, tempestade.” A proteção explicada em vídeo, com opção de assistir com som.'],
        ['Todos os ramos', 'Residencial, vida, empresarial, planos de saúde, consórcios e outros seguros.'],
        ['Cotação sem atrito', 'Botão “Cotar agora” sempre à mão e WhatsApp fixo na tela.']],
      facts: [],
      shots: [['img/atl-home.webp', 'Início'], ['img/atl-tempestade.webp', 'O filme — tempestade'], ['img/atl-guincho.webp', 'Carro reserva e guincho'], ['img/atl-ramos.webp', 'Todos os ramos']] }
  ];
  var detBody = $('#detBody'), lb = $('#lb'), lbImg = $('img', lb), lbCap = $('figcaption', lb), lbShots = [], lbAt = 0, detFor = -1;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function renderDetails(i) {
    var d = DETAILS[i], c = CASES[i]; if (!d) return;
    if (detFor !== i) {
      detFor = i;
      var h = '<span class="mark" aria-hidden="true">' + d.mark + '</span>' +
        '<span class="eyebrow">' + esc(d.eyebrow) + '</span>' +
        '<h2>' + esc(d.name[0]) + '<em>' + esc(d.name[1]) + '</em></h2>' +
        '<p class="lede">' + esc(d.lede) + '</p><p>' + esc(d.body) + '</p>' +
        '<div class="links">' + c.links.map(function (l) { return '<a href="' + l[1] + '" target="_blank" rel="noopener">' + esc(l[0]) + '</a>'; }).join('') + '</div>';
      if (d.quote) h += '<blockquote class="tile hero-card"><q>' + esc(d.quote.q) + '</q><cite>' + esc(d.quote.by) + '</cite></blockquote>';
      if (d.big) h += '<div class="tile hero-card big"><b>' + esc(d.big.n) + '</b><div><small>' + esc(d.big.k) + '</small><span>' + esc(d.big.t) + '</span></div></div>';
      h += '<h3>' + esc(d.featH) + '</h3><div class="bento' + (d.reel ? ' has-reel' : '') + (d.feats.length % 2 ? ' odd' : '') + '">';
      if (d.reel) h += '<figure class="tile reel"><video src="' + d.reel.src + '" poster="' + d.reel.poster + '" controls playsinline preload="none"></video><figcaption>' + esc(d.reel.cap) + '</figcaption></figure>';
      h += d.feats.map(function (f, k) { return '<div class="tile feat"><i>' + ('0' + (k + 1)).slice(-2) + '</i><strong>' + esc(f[0]) + '</strong><span>' + esc(f[1]) + '</span></div>'; }).join('');
      h += '</div>';
      if (d.facts.length) h += '<dl class="facts">' + d.facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>';
      h += '<h3>Mais telas <span>clique para ampliar</span></h3><div class="stack" style="--n:' + d.shots.length + '">' +
        d.shots.map(function (s, k) { return '<button type="button" style="--i:' + k + '" data-shot="' + k + '" aria-label="Ampliar: ' + esc(s[1]) + '"><img src="' + s[0] + '" alt="" loading="lazy"><small>' + esc(s[1]) + '</small></button>'; }).join('') + '</div>';
      h += '<div class="det-nav">' + (i > 0 ? '<button type="button" class="btn" data-det="' + (i - 1) + '">← ' + esc(DETAILS[i - 1].name.join('')) + '</button>' : '<span></span>') +
        (i < DETAILS.length - 1 ? '<button type="button" class="btn dark" data-det="' + (i + 1) + '">' + esc(DETAILS[i + 1].name.join('')) + ' →</button>' : '') + '</div>';
      detBody.innerHTML = h;
      lbShots = d.shots;
      var rv = $('video', detBody);
      if (rv) rv.addEventListener('play', function () { var v = $('video', slots[cur]); if (v) v.pause(); });
    }
    if (!RM) $$('.eyebrow, h2, .lede, .tile, .facts > div, .stack button', detBody).forEach(function (el, k) {
      el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 120 + Math.min(k, 14) * 45, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    });
  }
  function stopDetails() { $$('video', detBody).forEach(function (v) { v.pause(); }); }
  function openLb(k) {
    lbAt = (k + lbShots.length) % lbShots.length;
    lbImg.src = lbShots[lbAt][0]; lbCap.textContent = lbShots[lbAt][1] + '  ·  ' + (lbAt + 1) + ' / ' + lbShots.length;
    if (!lb.classList.contains('on')) { lb.classList.add('on'); lb.setAttribute('aria-hidden', 'false'); setTimeout(function () { $('.lb-x', lb).focus({ preventScroll: true }); }, 30); }
  }
  function closeLb() { if (!lb.classList.contains('on')) return false; lb.classList.remove('on'); lb.setAttribute('aria-hidden', 'true'); return true; }
  D.addEventListener('click', function (e) {
    var s = e.target.closest('[data-shot]'); if (s) { openLb(+s.dataset.shot); return; }
    var n = e.target.closest('[data-det]');
    if (n) { var j = +n.dataset.det; stopDetails(); renderDetails(j); $('#detalhes').scrollTop = 0; if (j !== cur && !busy && mode === 'case') swapTo(j); return; }
    var b = e.target.closest('[data-lb]');
    if (b) { if (b.dataset.lb === 'x') closeLb(); else openLb(lbAt + (+b.dataset.lb)); return; }
    if (e.target === lb || e.target.tagName === 'FIGURE' && e.target.parentNode === lb) closeLb();
  });
  addEventListener('keydown', function (e) {
    if (!lb.classList.contains('on')) return;
    if (e.key === 'Escape') { closeLb(); e.stopImmediatePropagation(); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { openLb(lbAt + 1); e.stopImmediatePropagation(); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { openLb(lbAt - 1); e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  // brilho que segue o mouse nos cartões
  D.addEventListener('pointermove', function (e) {
    var c = e.target.closest && e.target.closest('.tile'); if (!c) return;
    var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* ================= sobre mim: números e "como eu trabalho" ================= */
  var counted = false;
  function countUp() {
    var nums = $$('#sobre .stats b[data-to]');
    function run() {
      nums.forEach(function (b, k) {
        var to = +b.dataset.to, from = +(b.dataset.from || 0), t0 = 0, dur = 1400 + k * 150;
        if (RM) { b.textContent = to; return; }
        b.textContent = from;
        setTimeout(function () {
          requestAnimationFrame(function f(now) {
            if (!t0) t0 = now; var t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 4);
            b.textContent = Math.round(from + (to - from) * e);
            if (t < 1) requestAnimationFrame(f);
          });
        }, 350);
      });
    }
    if (!counted && window.fetch) {
      counted = true;
      fetch('https://api.github.com/users/natanaelmgs04').then(function (r) { return r.ok ? r.json() : null; })
        .then(function (u) { if (u && u.public_repos) $('#repoCount').dataset.to = u.public_repos; }).catch(function () {}).then(run);
    } else run();
  }
  var proc = $('#sobre .proc');
  if (proc) {
    var sob = $('#sobre');
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) en.target.classList.add('in'); }); }, { root: sob, threshold: .6 });
    $$('li', proc).forEach(function (li) { io.observe(li); });
    sob.addEventListener('scroll', function () {
      var r = proc.getBoundingClientRect(), vh = innerHeight * .65;
      proc.style.setProperty('--pp', Math.max(0, Math.min(1, (vh - r.top) / r.height)).toFixed(3));
    }, { passive: true });
  }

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

  /* ================= cursor próprio ================= */
  if (matchMedia('(pointer: fine)').matches && matchMedia('(hover: hover)').matches) {
    var cd = D.createElement('div'), cr = D.createElement('div'), curTxt = D.createElement('b');
    cd.className = 'cur-dot'; cr.className = 'cur-ring'; cr.appendChild(curTxt);
    D.body.appendChild(cd); D.body.appendChild(cr); root.classList.add('has-cur');
    var cx = innerWidth / 2, cy = innerHeight / 2, rx = cx, ry = cy, cRun = false;
    var LABELS = [['.stack button', 'ampliar'], ['.more', 'ver'], ['#next, .screen-hit', 'próximo'], ['#prev', 'voltar'], ['.rail button', ''], ['.badge .hit', 'oi!']];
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
