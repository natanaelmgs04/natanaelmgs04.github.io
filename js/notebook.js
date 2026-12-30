/* O notebook 3D do estúdio (Three.js r147).
   A forma vem do artefato "Notebook do portfólio" no 3D Builds, exportada em notebook.bin;
   aqui ficam os materiais, a luz, a tela e o movimento.
   Medidas: 1 unidade = 10 cm. A tela tem 2.98 x 1.8625 e o centro dela é a origem do grupo,
   porque a tela em HTML é colocada exatamente por cima. */
(function () {
  'use strict';
  var D = document;
  var SW = 2.98, SH = 1.8625;              // tela
  var CY = 1.256, HY = .132, HZ = -1.05, DECK = .13;   // centro da tela, eixo da dobradiça e altura do tampo no modelo
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function cv(w, h) { var c = D.createElement('canvas'); c.width = w; c.height = h; return c; }

  window.makeNotebook = function (canvas) {
    var T = window.THREE;
    if (!T) return null;
    var r;
    try { r = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
    if (!r.getContext()) return null;
    var small = Math.min(innerWidth, innerHeight) < 600;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    var aniso = Math.min(16, r.capabilities.getMaxAnisotropy());
    var FOV = 12, TAN = Math.tan(FOV * Math.PI / 360);
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, 1, 100);

    /* ---------- luz: um estúdio com softboxes, nas cores do cenário ---------- */
    (function () {
      var s = new T.Scene();
      function card(w, h, x, y, z, R, G, B) {
        var m = new T.MeshBasicMaterial({ side: T.DoubleSide }); m.color.setRGB(R, G, B);
        var p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.lookAt(0, 0, 0); s.add(p);
      }
      var room = new T.MeshBasicMaterial({ side: T.BackSide }); room.color.setRGB(.13, .075, .05);
      s.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), room));
      card(9, 5, -1, 8, 3, 5.2, 5, 4.8);          // softbox de cima
      card(2.4, 9, -8, 2, 4, 6.5, 6.1, 5.7);      // faixa alta à esquerda
      card(1.6, 9, 8, 1.5, -3.5, 3.2, 1.7, .85);         // contraluz laranja à direita
      card(12, 1.1, 0, 3.4, 9, 2.6, 2.5, 2.4);    // faixa atrás da câmera: o brilho na quina da frente
      card(14, 5, 0, -1.5, 10, .5, .44, .4);      // rebatedor da frente
      card(16, 6, 0, 1, -11, .42, .26, .18);      // parede do fundo
      card(16, 16, 0, -8, 0, .42, .19, .09);      // chão
      var pm = new T.PMREMGenerator(r);
      scene.environment = pm.fromScene(s, .025).texture;
      pm.dispose();
    })();
    var lights = new T.Group(); scene.add(lights);
    var key = new T.DirectionalLight(0xfff3e6, 1.5); key.position.set(-3.2, 6, 5);
    key.castShadow = true; key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
    var sc = key.shadow.camera; sc.left = sc.bottom = -2.7; sc.right = sc.top = 2.7; sc.near = 1; sc.far = 16;
    key.shadow.bias = -.0006; key.shadow.normalBias = .006; key.shadow.radius = 5;
    lights.add(key); lights.add(key.target);
    var rim = new T.DirectionalLight(0xffb27a, .5); rim.position.set(6, 2.5, -5); lights.add(rim); lights.add(rim.target);

    /* ---------- materiais ---------- */
    function tex(c, srgb) { var t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = aniso; return t; }
    var grain = (function () {   // o jateado fino do alumínio
      var c = cv(256, 256), x = c.getContext('2d'), im = x.createImageData(256, 256), d = im.data, s = 7;
      for (var i = 0; i < d.length; i += 4) { s = (s * 16807) % 2147483647; var v = 215 + (s % 40); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      x.putImageData(im, 0, 0);
      var t = tex(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2.6, 2.6); return t;
    })();
    var ALU = new T.MeshStandardMaterial({ color: 0xc3c5c9, metalness: 1, roughness: .42, roughnessMap: grain, bumpMap: grain, bumpScale: .0004 });
    var DARK = new T.MeshStandardMaterial({ color: 0x08090a, metalness: 0, roughness: .75, envMapIntensity: .5 });
    var MAT = {                  // uma peça do 3D Builds, um material
      corpo: ALU, tampa: ALU, furos: DARK, bandeja: DARK, pes: DARK,
      teclas: new T.MeshPhysicalMaterial({ color: 0x0d0e10, metalness: 0, roughness: .62, envMapIntensity: .4, specularIntensity: .16 }),
      trackpad: new T.MeshPhysicalMaterial({ color: 0xb4b6ba, metalness: 1, roughness: .38, clearcoat: .15, clearcoatRoughness: .3 }),
      dobradica: new T.MeshStandardMaterial({ color: 0x55585d, metalness: 1, roughness: .45 }),
      vidro: new T.MeshPhysicalMaterial({ color: 0x010101, roughness: .3, specularIntensity: 0, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .3 })
    };
    function mesh(geo, m, parent, cast, recv) { var o = new T.Mesh(geo, m); o.castShadow = !!cast; o.receiveShadow = !!recv; parent.add(o); return o; }
    function decal(w, h, map, y, z, o) {
      var m = mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial(Object.assign({ map: map, transparent: true, depthWrite: false }, o || {})), g);
      m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); return m;
    }

    /* ---------- o modelo: as peças do artefato do 3D Builds ---------- */
    var g = new T.Group(), lid = new T.Group();
    lid.position.set(0, HY, HZ); g.add(lid);
    var MOVES = { tampa: 1, dobradica: 1, vidro: 1 };
    function build(buf) {
      var n = new DataView(buf).getUint32(0, true), at = 4 + n;
      JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))).forEach(function (p) {
        var q = new Uint16Array(buf, at + p.p, p.v * 3), m = new Int8Array(buf, at + p.m, p.v * 3);
        var P = new Float32Array(p.v * 3), N = new Float32Array(p.v * 3), U = new Float32Array(p.v * 2), i, k;
        for (i = 0; i < P.length; i++) { k = i % 3; P[i] = p.lo[k] + q[i] / 65535 * p.sc[k]; N[i] = m[i] / 127; }
        for (i = 0; i < p.v; i++) { U[i * 2] = P[i * 3] + P[i * 3 + 1] * .7; U[i * 2 + 1] = P[i * 3 + 2] + P[i * 3 + 1] * .7; }
        var geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('uv', new T.BufferAttribute(U, 2));
        geo.setIndex(new T.BufferAttribute(new (p.big ? Uint32Array : Uint16Array)(buf, at + p.x, p.i), 1));
        var top = MOVES[p.n], o = mesh(geo, MAT[p.n] || DARK, top ? lid : g, p.n !== 'furos', true);
        if (top) o.position.set(0, -HY, -HZ);
      });
    }

    // letras das teclas (também saem do modelo), num decalque
    var keysTex = new T.TextureLoader().load('img/teclas.webp'); keysTex.encoding = T.sRGBEncoding; keysTex.anisotropy = aniso;
    decal(2.5, 1.06, keysTex, .1272, -.4, { opacity: .85 });
    // sombra suave onde a tampa encontra o corpo
    (function () {
      var c = cv(8, 128), x = c.getContext('2d'), k = x.createLinearGradient(0, 0, 0, 128);
      k.addColorStop(0, 'rgba(0,0,0,.72)'); k.addColorStop(.25, 'rgba(0,0,0,.3)'); k.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = k; x.fillRect(0, 0, 8, 128);
      decal(3.1, .5, tex(c), DECK + .0022, -.8);
    })();

    // a marca nas costas da tampa, no mesmo lugar em que ela aparece na foto
    (function () {
      var c = cv(352, 508), x = c.getContext('2d'); x.fillStyle = '#17357E';
      x.fill(new Path2D('M0 104L341 414H248L104 222V414L0 508Z')); x.fillStyle = '#0A1428'; x.fill(new Path2D('M11 94H104L248 286V94L352 0V404Z'));
      var m = mesh(new T.PlaneGeometry(0.4573, 0.66), new T.MeshStandardMaterial({ map: tex(c, true), transparent: true, metalness: .35, roughness: .45, depthWrite: false }), lid);
      m.rotation.y = Math.PI; m.position.set(0, 1.2440, -0.05350);
    })();

    // câmera, imagem do projeto acesa na tela e o vidro por cima
    var lens = mesh(new T.CircleGeometry(.0125, 24), new T.MeshPhysicalMaterial({ color: 0x060c16, roughness: .2, envMapIntensity: .4 }), lid);
    lens.position.set(0, 2.222 - HY, .0004);
    var sCan = cv(1280, 800), sx = sCan.getContext('2d'); sx.fillStyle = '#000'; sx.fillRect(0, 0, 1280, 800);
    var sTex = tex(sCan, true);
    var lit = new T.MeshBasicMaterial({ map: sTex, toneMapped: false });
    var scr = mesh(new T.PlaneGeometry(SW, SH), lit, lid); scr.position.set(0, CY - HY, .0008);
    var glass = mesh(new T.PlaneGeometry(SW, SH), new T.MeshPhysicalMaterial({ color: 0x000000, roughness: .08, envMapIntensity: .13, transparent: true, blending: T.AdditiveBlending, depthWrite: false }), lid);
    glass.position.set(0, CY - HY, .002);

    // reflexo borrado da tela no alumínio e nas teclas
    var bCan = cv(32, 32), bx = bCan.getContext('2d'), bTex = tex(bCan, true); bTex.generateMipmaps = false; bTex.minFilter = T.LinearFilter;
    var refl = decal(SW, 2.06, bTex, DECK + .003, 0, { blending: T.AdditiveBlending, opacity: 0 });

    // sombra no chão
    var ground = (function () {
      var c = cv(512, 384), x = c.getContext('2d'); x.filter = 'blur(26px)'; x.fillStyle = 'rgba(12,3,0,.95)'; x.fillRect(74, 66, 364, 252);
      var m = decal(4.4, 3.3, tex(c), -.002, 0, { opacity: 0 }); m.renderOrder = -1; return m;
    })();

    g.position.set(0, -CY, -HZ);            // origem no centro da tela com a tampa em pé
    var rig = new T.Group(); rig.add(g); scene.add(rig);

    /* ---------- controle ---------- */
    var W = 1, H = 1, wake = 0, shown = false, token = 0, cache = {}, last = null;
    function size() { W = innerWidth; H = innerHeight; r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
    size();
    var qA = new T.Quaternion(), qB = new T.Quaternion(), eu = new T.Euler();
    function quat(rot, out) { eu.set(rot[0], rot[1], rot[2], 'ZYX'); return out.setFromEuler(eu); }
    function render() { shown = true; r.render(scene, cam); }
    function setWake(v) {
      wake = v; lit.color.setScalar(v); refl.material.opacity = .3 * v; ground.material.opacity = smooth(.75, 1, v);
    }
    setWake(0);
    function apply(p) {   // p: {px, py, pw, rot:[x,y,z] ou q, lid, wake}
      var d = SW * H / (p.pw * 2 * TAN), wpp = 2 * d * TAN / H;
      cam.near = Math.max(.5, d - 6); cam.far = d + 8; cam.updateProjectionMatrix();
      rig.position.set((p.px - W / 2) * wpp, (H / 2 - p.py) * wpp, -d); lights.position.copy(rig.position);
      if (p.q) rig.quaternion.copy(p.q); else quat(p.rot, rig.quaternion);
      lid.rotation.x = p.lid || 0;
      setWake(p.wake || 0);
    }
    function paint(im, bg) {
      sx.fillStyle = bg || '#000'; sx.fillRect(0, 0, 1280, 800);
      if (im) { var k = Math.min(1280 / im.naturalWidth, 800 / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; sx.drawImage(im, (1280 - w) / 2, (800 - h) / 2, w, h); }
      sTex.needsUpdate = true;
      // reflexo: a imagem de cabeça para baixo, sumindo em direção à frente
      bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, 32, 32);
      bx.save(); bx.translate(0, 32); bx.scale(1, -1); bx.imageSmoothingQuality = 'high'; bx.drawImage(sCan, 0, 0, 32, 32); bx.restore();
      bx.globalCompositeOperation = 'destination-in';
      var k2 = bx.createLinearGradient(0, 0, 0, 32); k2.addColorStop(0, 'rgba(0,0,0,1)'); k2.addColorStop(.55, 'rgba(0,0,0,.35)'); k2.addColorStop(1, 'rgba(0,0,0,0)');
      bx.fillStyle = k2; bx.fillRect(0, 0, 32, 32); bTex.needsUpdate = true;
      r.initTexture(sTex); r.initTexture(bTex);
    }
    var ready = fetch('js/notebook.bin').then(function (q) { if (!q.ok) throw new Error(q.status); return q.arrayBuffer(); })
      .then(function (b) { build(b); return true; }).catch(function () { return false; });
    return {
      ready: ready,       // true quando as peças chegaram
      size: size, apply: apply, render: render,
      // acende a tela com a imagem do projeto (ou só uma cor)
      screen: function (src, bg) {
        if (last === src + bg) return;
        last = src + bg; var my = ++token;
        if (!src) { paint(null, bg); if (shown && wake) render(); return; }
        var im = cache[src];
        function go() { if (my !== token) return; paint(im, bg); if (shown && wake) render(); }
        if (!im) { im = cache[src] = new Image(); im.src = src; }
        if (im.complete && im.naturalWidth) go(); else im.addEventListener('load', go, { once: true });
      },
      // a luz acompanha o mouse: o brilho corre pelo metal sem mexer o notebook
      light: function (x, y) { key.position.set(-3.2 + x * 9, 6 - y * 3, 5); rim.intensity = .5 + x * .5; },
      lerp: function (a, b, e, arc) {
        quat(a.rot, qA); quat(b.rot, qB);
        var wa = a.wake || 0, wb = b.wake || 0;
        return {
          px: a.px + (b.px - a.px) * e,
          py: a.py + (b.py - a.py) * e - Math.sin(Math.PI * e) * (arc || 0),
          pw: a.pw * Math.pow(b.pw / a.pw, e),
          q: qA.clone().slerp(qB, e),
          lid: a.lid + (b.lid - a.lid) * e,
          wake: wb > wa ? wa + (wb - wa) * smooth(.4, .92, e) : wa + (wb - wa) * smooth(.08, .6, e)
        };
      }
    };
  };
})();
