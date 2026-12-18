/* ПрАТ «Девон» — 3D-розріз осадових порід у першому екрані (three.js).
   Шари осідають знизу вгору, при прокручуванні блок розкладається на пласти.
   Якщо WebGL недоступний — показуємо SVG-креслення. */
(function () {
  "use strict";

  var host = document.querySelector("[data-hero3d]");
  if (!host) return;
  var stage = host.querySelector(".hero-stage");
  var canvas = host.querySelector(".hero-canvas");
  var fallback = host.querySelector(".hero-fallback");
  var labels = Array.prototype.slice.call(host.querySelectorAll(".hl"));
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var G = window.gsap || null;
  var ST = window.ScrollTrigger || null;
  var THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js";

  var fellBack = false;
  function showFallback() {
    if (fellBack || host.classList.contains("is-3d")) return;
    fellBack = true;
    fallback.classList.add("is-shown");
    var svg = fallback.querySelector("svg");
    var ui = window.DEVON_UI;
    if (svg && ui && ui.drawIll) ui.drawIll(svg, 0.5).play();
    else if (svg) svg.classList.add("is-drawn");
  }

  function webglOK() {
    try {
      var c = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
    } catch (e) { return false; }
  }
  if (!webglOK()) { showFallback(); return; }

  var guard = setTimeout(showFallback, 6000);
  import(THREE_URL).then(function (THREE) {
    clearTimeout(guard);
    if (fellBack) return;
    try { init(THREE); } catch (e) { console.error(e); showFallback(); }
  }).catch(function (e) { console.error(e); showFallback(); });

  // ------------------------------------------------------------------
  // Текстури умовних геологічних позначень (безшовні плитки 256×256)
  // ------------------------------------------------------------------
  function patternCanvas(base, ink, kind) {
    var S = 256, c = document.createElement("canvas");
    c.width = c.height = S;
    var x = c.getContext("2d");
    x.fillStyle = base; x.fillRect(0, 0, S, S);
    x.strokeStyle = ink; x.fillStyle = ink; x.lineWidth = 3; x.lineCap = "round";
    var i, j, row;
    function line(a, b, c2, d) { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); }
    function dot(a, b, r) { x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.fill(); }
    function ring(a, b, r) { x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.stroke(); }
    switch (kind) {
      case "gravel":
        [[40, 50, 10], [150, 34, 7], [212, 112, 11], [92, 146, 8], [34, 214, 7], [172, 204, 9]].forEach(function (p) { ring(p[0], p[1], p[2]); });
        [[120, 90], [230, 232], [62, 104], [202, 42], [128, 236], [16, 150], [244, 170]].forEach(function (p) { dot(p[0], p[1], 3.2); });
        break;
      case "clay":
        for (row = 0, j = 16; j < S; j += 32, row++) for (i = row % 2 ? 32 : 0; i < S + 64; i += 64) line(i + 8, j, i + 46, j);
        break;
      case "brick":
        for (row = 0, j = 0; j < S; j += 32, row++) {
          line(0, j, S, j);
          for (i = row % 2 ? 32 : 0; i <= S; i += 64) line(i, j, i, j + 32);
        }
        break;
      case "sand":
        for (row = 0, j = 8; j < S; j += 16, row++) for (i = row % 2 ? 8 : 24; i < S; i += 32) dot(i, j, 2.8);
        break;
      case "dash":
        for (row = 0, j = 8; j < S; j += 16, row++) for (i = row % 2 ? 16 : 0; i < S + 32; i += 32) line(i + 6, j, i + 20, j);
        break;
      case "cross":
        for (row = 0, j = 16; j < S; j += 32, row++) for (i = row % 2 ? 0 : 32; i <= S; i += 64) { line(i - 8, j, i + 8, j); line(i, j - 8, i, j + 8); }
        break;
      case "gas":
        for (row = 0, j = 16; j < S; j += 32, row++) for (i = row % 2 ? 0 : 32; i <= S; i += 64) { dot(i, j, 4.2); }
        for (row = 0, j = 0; j < S; j += 32, row++) for (i = row % 2 ? 32 : 0; i <= S; i += 64) { ring(i, j, 6); }
        break;
      case "diag":
        for (i = -S; i < 2 * S; i += 32) line(i, 0, i + S, S);
        break;
    }
    return c;
  }

  // ------------------------------------------------------------------
  function init(THREE) {
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping || THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    var maxAniso = renderer.capabilities.getMaxAnisotropy();

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(21, 1, 0.1, 100);
    var target = new THREE.Vector3(0, 0, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c9ee, 2.1));
    var key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(4, 9, 7);
    scene.add(key);
    var rim = new THREE.DirectionalLight(0xdce6ff, 0.9);
    rim.position.set(-7, 4, -3);
    scene.add(rim);

    // ---------- пласти ----------
    var LAYERS = [
      { h: 0.34, c: "#FFFFFF", p: "#9BB0D8", k: "gravel", cut: false },
      { h: 0.56, c: "#EEF2FA", p: "#8EA4CF", k: "clay", cut: true },
      { h: 0.62, c: "#E1E8F7", p: "#8199C7", k: "brick", cut: true },
      { h: 0.54, c: "#D1DCF3", p: "#6F88BF", k: "sand", cut: true },
      { h: 0.58, c: "#BDCDEE", p: "#5D78B3", k: "dash", cut: true },
      { h: 0.44, c: "#A6BBE6", p: "#4C68A7", k: "cross", cut: true },
      { h: 0.48, c: "#3A6BDC", p: "#E3EBFD", k: "gas", cut: true, key: true },
      { h: 0.46, c: "#22304B", p: "#3E527D", k: "diag", cut: false },
    ];
    var H = 1.6;                    // половина сторони блока
    var TILE = 0.72;                // розмір плитки текстури у світових одиницях
    var WELL = new THREE.Vector3(0.78, 0, 0.78);
    var total = LAYERS.reduce(function (s, l) { return s + l.h; }, 0);

    function fullShape() {
      var s = new THREE.Shape();
      s.moveTo(-H, H); s.lineTo(H, H); s.lineTo(H, -H); s.lineTo(-H, -H); s.closePath();
      return s;
    }
    function cutShape() { // без переднього квадранта (x>0, z>0 у світі)
      var s = new THREE.Shape();
      s.moveTo(-H, H); s.lineTo(H, H); s.lineTo(H, 0); s.lineTo(0, 0); s.lineTo(0, -H); s.lineTo(-H, -H); s.closePath();
      return s;
    }

    var edgeMat = new THREE.LineBasicMaterial({ color: 0x0f1b2d, transparent: true, opacity: 0.42 });
    var edgeMatLight = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 });
    var steelMat = new THREE.MeshStandardMaterial({ color: 0xf2f5fb, roughness: 0.32, metalness: 0.35 });
    var whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05 });

    var block = new THREE.Group();
    scene.add(block);
    var layerGroups = [];
    var y = total / 2;

    LAYERS.forEach(function (L, i) {
      var geo = new THREE.ExtrudeGeometry(L.cut ? cutShape() : fullShape(), { depth: L.h, bevelEnabled: false, curveSegments: 1 });
      geo.rotateX(-Math.PI / 2);
      var tex = new THREE.CanvasTexture(patternCanvas(L.c, L.p, L.k));
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1 / TILE, 1 / TILE);
      tex.anisotropy = maxAniso;
      var capMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(L.c), roughness: 0.85, metalness: 0 });
      var sideMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0 });
      if (L.key) { capMat.emissive = new THREE.Color("#1d4fcf"); capMat.emissiveIntensity = 0.18; sideMat.emissive = new THREE.Color("#1d4fcf"); sideMat.emissiveIntensity = 0.12; }
      var mesh = new THREE.Mesh(geo, [capMat, sideMat]);
      var edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), i >= 6 ? edgeMatLight : edgeMat);

      var g = new THREE.Group();
      g.add(mesh, edges);
      y -= L.h;
      g.userData = { base: y, h: L.h, i: i };
      g.position.y = y;

      // свердловина: відрізок труби в кожному пласті з вирізом
      if (L.cut) {
        var len = L.key ? L.h * 0.62 : L.h;
        var pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, len, 28, 1, true), steelMat);
        pipe.position.set(WELL.x, L.h - len / 2, WELL.z);
        g.add(pipe);
        var cas = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, len, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, transparent: true, opacity: 0.22, depthWrite: false }));
        cas.position.copy(pipe.position);
        if (i < 5) g.add(cas);
        if (L.key) {
          for (var r = 0; r < 3; r++) {
            var ring = new THREE.Mesh(new THREE.TorusGeometry(0.1 + r * 0.06, 0.006, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 - r * 0.25 }));
            ring.rotation.x = Math.PI / 2;
            ring.position.set(WELL.x, L.h - len + 0.02, WELL.z);
            ring.userData.pulse = r;
            g.add(ring);
          }
        }
      }
      block.add(g);
      layerGroups.push(g);
    });

    // ---------- фонтанна арматура на поверхні ----------
    var head = new THREE.Group();
    function cyl(r, h, yy, mat) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 32), mat || whiteMat);
      m.position.y = yy + h / 2;
      var e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), edgeMat);
      e.position.copy(m.position);
      head.add(m, e);
      return yy + h;
    }
    var hy = 0;
    hy = cyl(0.17, 0.035, hy);
    hy = cyl(0.085, 0.12, hy);
    hy = cyl(0.13, 0.03, hy);
    hy = cyl(0.075, 0.12, hy);
    var armY = hy - 0.06;
    hy = cyl(0.12, 0.028, hy);
    hy = cyl(0.07, 0.1, hy);
    hy = cyl(0.045, 0.06, hy);
    var arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 20), whiteMat);
    arm.rotation.z = Math.PI / 2;
    arm.rotation.y = Math.PI / 4;
    arm.position.y = armY;
    var armEdges = new THREE.LineSegments(new THREE.EdgesGeometry(arm.geometry, 30), edgeMat);
    armEdges.rotation.copy(arm.rotation);
    armEdges.position.copy(arm.position);
    head.add(arm, armEdges);
    var gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 32), new THREE.MeshStandardMaterial({ color: 0x3a6bdc, roughness: 0.4 }));
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(0, hy + 0.08, 0);
    head.add(gauge);
    head.position.set(WELL.x, layerGroups[0].userData.h, WELL.z);
    layerGroups[0].add(head);

    // ---------- м'яка тінь ----------
    var sc = document.createElement("canvas");
    sc.width = sc.height = 256;
    var sx = sc.getContext("2d");
    var grad = sx.createRadialGradient(128, 128, 10, 128, 128, 128);
    // маска прозорості: світле — тінь, чорне — порожньо (без кольорових артефактів по краях)
    grad.addColorStop(0, "rgb(64,64,64)");
    grad.addColorStop(0.45, "rgb(30,30,30)");
    grad.addColorStop(0.85, "rgb(4,4,4)");
    grad.addColorStop(1, "rgb(0,0,0)");
    sx.fillStyle = "#000"; sx.fillRect(0, 0, 256, 256);
    sx.fillStyle = grad; sx.fillRect(0, 0, 256, 256);
    var shadowTex = new THREE.CanvasTexture(sc);
    var shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 5.6), new THREE.MeshBasicMaterial({ color: 0x0f1b2d, alphaMap: shadowTex, transparent: true, depthWrite: false, toneMapped: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -total / 2 - 0.02;
    scene.add(shadow);

    // ---------- камера і розмір ----------
    var W = 1, Hh = 1;
    var right = new THREE.Vector3(0.7071, 0, -0.7071);
    function frame() {
      var aspect = W / Hh;
      camera.aspect = aspect;
      var narrow = aspect < 0.9 || window.innerWidth < 640;
      var dist = narrow ? 21 : 17.5;
      var dir = new THREE.Vector3(1, 0.74, 1).normalize();
      // зсуваємо блок ліворуч, щоб праворуч лишилося місце для підписів
      target.set(0, -0.15, 0).addScaledVector(right, narrow ? 1.75 : 1.25);
      camera.position.copy(target).addScaledVector(dir, dist);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
    }
    function resize() {
      var r = stage.getBoundingClientRect();
      W = Math.max(1, r.width); Hh = Math.max(1, r.height);
      renderer.setSize(W, Hh, false);
      frame();
      needs = true;
    }

    // ---------- стан анімації ----------
    var state = { explode: 0, intro: reduce ? 1 : 0 };
    var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    var needs = true;
    var visible = true;
    var clock = new THREE.Clock();

    function layout() {
      var gap = state.explode * 0.42;
      var lift = (LAYERS.length - 1) * gap;
      layerGroups.forEach(function (g, i) {
        var up = (LAYERS.length - 1 - i) * gap;
        g.position.y = g.userData.base + up - lift / 2 + (g.userData.drop || 0);
      });
      shadow.position.y = -total / 2 - lift / 2 - 0.02;
    }

    var tmp = new THREE.Vector3();
    function placeLabels() {
      layerGroups.forEach(function (g, i) {
        var el = labels[i];
        if (!el) return;
        tmp.set(H, g.position.y + g.userData.h / 2, -H);
        block.localToWorld(tmp);
        tmp.project(camera);
        var px = (tmp.x * 0.5 + 0.5) * W + 6;
        var py = (-tmp.y * 0.5 + 0.5) * Hh;
        el.style.transform = "translate3d(" + px.toFixed(1) + "px," + py.toFixed(1) + "px,0) translateY(-50%)";
      });
    }

    function render() {
      var t = clock.getElapsedTime();
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      var sway = reduce ? 0 : Math.sin(t * 0.32) * 0.05;
      block.rotation.y = sway + mouse.x * 0.28 + state.explode * 0.35;
      block.rotation.x = mouse.y * 0.05;
      layerGroups[6].children.forEach(function (c) {
        if (c.userData.pulse == null || reduce) return;
        var k = ((t * 0.5 + c.userData.pulse / 3) % 1);
        c.scale.setScalar(1 + k * 2.4);
        c.material.opacity = 0.9 * (1 - k);
      });
      layout();
      renderer.render(scene, camera);
      placeLabels();
    }

    function loop() {
      if (visible && !document.hidden && !reduce) render();
      else if (needs) render();
      needs = false;
      requestAnimationFrame(loop);
    }

    // ---------- події ----------
    var ro = new ResizeObserver(resize);
    ro.observe(stage);
    resize();

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }, { rootMargin: "100px" }).observe(stage);
    }
    if (!reduce) {
      window.addEventListener("pointermove", function (e) {
        mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
      }, { passive: true });
    }

    // ---------- поява ----------
    host.classList.add("is-3d");
    render();

    if (G && !reduce) {
      layerGroups.forEach(function (g) { g.userData.drop = 7; });
      G.set(labels, { opacity: 0 });
      var tl = G.timeline({ delay: 0.35 });
      // нижні пласти лягають першими — як у природі
      for (var i = layerGroups.length - 1; i >= 0; i--) {
        tl.to(layerGroups[i].userData, { drop: 0, duration: 1.25, ease: "expo.out" }, (layerGroups.length - 1 - i) * 0.11);
      }
      tl.to(labels, { opacity: 1, duration: 0.6, stagger: 0.05, ease: "power1.out" }, ">-0.7");

      if (ST) {
        G.to(state, {
          explode: 1, ease: "none",
          scrollTrigger: { trigger: host.closest(".hero"), start: "top top", end: "bottom top", scrub: 0.8 },
        });
      }
    } else {
      labels.forEach(function (l) { l.style.opacity = 1; });
    }
    requestAnimationFrame(loop);
  }
})();
