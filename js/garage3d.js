// 3D Garage v2: escena 3D del inicio y transiciones con el scroll (prototipo)
// Un repuesto real del taller pasa por escaneo (puntos), diseño (malla) e impresión (capas) mientras se baja.
import * as THREE from "three";
import { GLTFLoader } from "./vendor/three-addons/loaders/GLTFLoader.js";

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow = () => window.matchMedia("(max-width: 900px)").matches;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const YELLOW = new THREE.Color("#ddd06a");

gsap.registerPlugin(ScrollTrigger);

// Scroll suave (Lenis) sincronizado con GSAP
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new window.Lenis({ lerp: 0.11 });
  window.__lenis = lenis; // para probar desde la consola
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const target = document.querySelector(a.getAttribute("href"));
      if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: 0 }); }
    });
  });
}

// Título del inicio: cada línea sube al cargar
document.querySelectorAll(".g-line").forEach((l) => { l.innerHTML = `<span class="g-line-inner">${l.innerHTML}</span>`; });
if (!reduce) {
  gsap.from(".g-line-inner", { yPercent: 110, duration: 1.1, stagger: 0.09, ease: "power4.out", delay: 0.15 });
  gsap.from(".g-kicker, .g-hero-lead, .g-hero .hero-actions, .g-hero-meta", { opacity: 0, y: 18, duration: 0.9, stagger: 0.08, ease: "power3.out", delay: 0.5 });
}

// ---------- Escena 3D ----------
const canvas = document.querySelector("[data-g3d]");
const state = { p: 0, mouseX: 0, mouseY: 0 };

if (canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, narrow() ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xeeede8, 0x121211, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(YELLOW, 2.4); rim.position.set(-4, 2, -3); scene.add(rim);

  const pivot = new THREE.Group(); // posición en pantalla
  const spin = new THREE.Group();  // giro
  pivot.add(spin); scene.add(pivot);

  const uniforms = {
    uSweep: { value: 0 }, uPtsOpacity: { value: 1 }, uSize: { value: 4 }, uPixel: { value: 1 },
    uCut: { value: -10 }, uBand: { value: 0.05 }, uLayer: { value: 0.015 }, uGlow: { value: 1 },
  };

  let points, edges, solid, laser, bed, bounds;

  const resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    uniforms.uPixel.value = h * renderer.getPixelRatio() * 0.5;
  };
  resize();
  window.addEventListener("resize", resize);

  new GLTFLoader().load("assets/3d/tapa-ducati.glb", (gltf) => {
    // Geometría en coordenadas reales (el archivo viene comprimido)
    let src;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => { if (o.isMesh && !src) src = o; });
    const attr = src.geometry.attributes.position;
    const pos = new Float32Array(attr.count * 3);
    for (let i = 0; i < attr.count; i++) { pos[i * 3] = attr.getX(i); pos[i * 3 + 1] = attr.getY(i); pos[i * 3 + 2] = attr.getZ(i); }
    let geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    if (src.geometry.index) geo.setIndex(src.geometry.index.clone());
    geo.applyMatrix4(src.matrixWorld);
    geo.center();
    geo.computeBoundingBox();
    const size = new THREE.Vector3(); geo.boundingBox.getSize(size);
    const s = 2.2 / Math.max(size.x, size.y, size.z);
    geo.scale(s, s, s);
    geo.computeBoundingBox(); geo.computeVertexNormals();
    bounds = geo.boundingBox;
    uniforms.uBand.value = (bounds.max.y - bounds.min.y) * 0.035;
    uniforms.uLayer.value = (bounds.max.y - bounds.min.y) / 140;

    // 1. Puntos del escaneo
    const step = narrow() ? 3 : 2;
    const pp = [];
    for (let i = 0; i < attr.count; i += step) pp.push(geo.attributes.position.getX(i), geo.attributes.position.getY(i), geo.attributes.position.getZ(i));
    const pgeo = new THREE.BufferGeometry();
    pgeo.setAttribute("position", new THREE.Float32BufferAttribute(pp, 3));
    points = new THREE.Points(pgeo, new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      vertexShader: `
        uniform float uSweep, uSize, uPixel; varying float vGlow; varying float vHit;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          float d = uSweep - position.x;
          vHit = step(0.0, d);
          vGlow = 1.0 - smoothstep(0.0, 0.18, abs(d));
          gl_PointSize = uSize * (0.6 + vGlow) * uPixel / -mv.z * 0.01;
        }`,
      fragmentShader: `
        uniform float uPtsOpacity; varying float vGlow; varying float vHit;
        void main() {
          vec2 c = gl_PointCoord - 0.5; if (dot(c, c) > 0.25) discard;
          vec3 base = mix(vec3(0.55), vec3(0.93, 0.93, 0.91), vHit);
          vec3 col = mix(base, vec3(0.87, 0.82, 0.42), vGlow);
          gl_FragColor = vec4(col, uPtsOpacity * (0.28 + 0.62 * vHit + vGlow));
        }`,
    }));
    spin.add(points);

    // Línea láser del escáner
    const lh = (bounds.max.y - bounds.min.y) * 1.3, ld = (bounds.max.z - bounds.min.z) * 1.4;
    laser = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, ld), new THREE.MeshBasicMaterial({ color: YELLOW, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
    laser.position.y = bounds.max.y + 0.02;
    spin.add(laser);

    // Cama de impresión: aparece durante la impresión, debajo de la tapa
    const bedW = (bounds.max.x - bounds.min.x) * 1.5, bedD = (bounds.max.z - bounds.min.z) * 1.5;
    bed = new THREE.Group();
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(bedW, bedD), new THREE.MeshBasicMaterial({ color: 0x1d1d1b, transparent: true, opacity: 0, depthWrite: false }));
    plate.rotation.x = -Math.PI / 2;
    const grid = new THREE.GridHelper(Math.max(bedW, bedD), 24, 0xddd06a, 0x55554f);
    grid.material.transparent = true; grid.material.opacity = 0; grid.material.depthWrite = false;
    bed.add(plate, grid);
    bed.position.y = bounds.min.y - 0.005;
    bed.userData = { plate, grid };
    spin.add(bed);

    // 2. Malla del diseño
    edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), new THREE.LineBasicMaterial({ color: 0xeeede8, transparent: true, opacity: 0, depthWrite: false }));
    spin.add(edges);

    // 3. Sólido que se imprime capa por capa
    const mat = new THREE.MeshStandardMaterial({ color: 0x4a4a44, roughness: 0.45, metalness: 0.15, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uCut: uniforms.uCut, uBand: uniforms.uBand, uLayer: uniforms.uLayer, uGlow: uniforms.uGlow });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vY;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvY = position.y;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vY; uniform float uCut, uBand, uLayer, uGlow;")
        .replace("void main() {", "void main() {\n if (vY > uCut) discard;")
        .replace("#include <color_fragment>", "#include <color_fragment>\n float lay = fract(vY / uLayer); diffuseColor.rgb *= 0.82 + 0.18 * smoothstep(0.0, 0.35, lay);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n float band = 1.0 - smoothstep(0.0, uBand, uCut - vY); totalEmissiveRadiance += vec3(0.87, 0.82, 0.42) * band * 2.2 * uGlow;");
    };
    solid = new THREE.Mesh(geo, mat);
    solid.visible = false;
    spin.add(solid);


    canvas.classList.add("is-ready");
  });

  // Mouse: inclina un poco la escena
  window.addEventListener("pointermove", (e) => {
    state.mouseX = e.clientX / window.innerWidth - 0.5;
    state.mouseY = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  // Escena en cada cuadro
  const clock = new THREE.Clock();
  let visible = true;
  gsap.ticker.add(() => {
    if (!visible || !points) return;
    const t = clock.getElapsedTime();
    const p = state.p;
    const scanP = clamp01(p / 0.22), wireP = clamp01((p - 0.22) / 0.23), printP = clamp01((p - 0.45) / 0.35), finP = clamp01((p - 0.8) / 0.2);
    const minX = bounds.min.x - 0.1, maxX = bounds.max.x + 0.1;

    // Escaneo: en el inicio la línea recorre la tapa sola; en el proceso la mueve el scroll
    const loop = ((t * 0.22) % 1.3) - 0.15;
    const sweep = p > 0.001 ? minX + (maxX - minX) * scanP : minX + (maxX - minX) * loop;
    uniforms.uSweep.value = p > 0.001 && scanP >= 1 ? 99 : sweep;
    laser.position.x = sweep;
    laser.material.opacity = 0.9 * (1 - wireP);
    const bedA = clamp01(printP * 4) * (1 - finP);
    bed.userData.plate.material.opacity = 0.7 * bedA;
    bed.userData.grid.material.opacity = 0.35 * bedA;
    bed.visible = bedA > 0;
    laser.visible = wireP < 1;

    uniforms.uPtsOpacity.value = (1 - 0.8 * wireP) * (1 - printP);
    points.visible = printP < 1;
    edges.material.opacity = wireP * 0.55 * (1 - 0.6 * printP) * (1 - finP);
    solid.visible = printP > 0;
    uniforms.uCut.value = bounds.min.y - 0.01 + (bounds.max.y - bounds.min.y + uniforms.uBand.value * 1.5) * printP;
    uniforms.uGlow.value = 1 - finP;

    // Posición: a la derecha en escritorio, arriba en celular; al final se corre para dar lugar a la foto
    const n = narrow();
    const camZ = n ? Math.max(8, 5 / camera.aspect) : 6.2;
    camera.position.set(0, 0, camZ);
    const baseX = n ? 0 : 1.75, baseY = n ? 0.85 : 0;
    pivot.position.x = baseX + (n ? 0 : -1.7) * finP;
    pivot.position.y = baseY + (n ? -0.25 : 0) * finP;
    pivot.scale.setScalar(1 - (n ? 0.3 : 0.12) * finP);
    spin.rotation.y = (reduce ? 0.6 : t * 0.12) + p * Math.PI * 1.15;
    spin.rotation.x = 0.95 + state.mouseY * 0.15 - finP * 0.25;
    pivot.rotation.y = state.mouseX * 0.25;
    renderer.render(scene, camera);
  });

  // Proceso: el scroll mueve la escena y cambia el paso activo
  const steps = [...document.querySelectorAll("[data-step]")];
  const reads = [...document.querySelectorAll("[data-readout]")];
  const bar = document.querySelector("[data-progress]");
  const layer = document.querySelector("[data-layer]");
  const installed = document.querySelector("[data-installed]");
  let current = -1;
  ScrollTrigger.create({
    trigger: "[data-process]", start: "top top", end: "bottom bottom", scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      state.p = p;
      const i = p < 0.22 ? 0 : p < 0.45 ? 1 : p < 0.8 ? 2 : 3;
      if (i !== current) {
        current = i;
        steps.forEach((s, n) => s.classList.toggle("is-on", n === i));
        reads.forEach((r, n) => r.classList.toggle("is-on", n === i));
      }
      bar.style.width = `${p * 100}%`;
      layer.textContent = String(Math.round(clamp01((p - 0.45) / 0.35) * 413)).padStart(3, "0");
      const f = clamp01((p - 0.82) / 0.14);
      gsap.set(installed, { opacity: f, visibility: f > 0 ? "visible" : "hidden", y: (1 - f) * 30 });
    },
  });
  reads[0].classList.add("is-on");

  // Tocar un paso lleva a ese momento del proceso
  const proc = document.querySelector("[data-process]");
  const stops = [0.12, 0.34, 0.66, 0.97];
  steps.forEach((s, n) => {
    s.setAttribute("role", "button"); s.tabIndex = 0;
    const go = () => {
      const y = proc.offsetTop + (proc.offsetHeight - window.innerHeight) * stops[n];
      lenis ? lenis.scrollTo(y, { duration: 1.4 }) : window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
    };
    s.addEventListener("click", go);
    s.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
  });

  // La escena se apaga al llegar a Trabajos
  ScrollTrigger.create({
    trigger: ".g-works", start: "top bottom", end: "top 30%", scrub: true,
    onUpdate: (self) => { canvas.style.opacity = String(1 - self.progress); visible = self.progress < 1; },
    onLeaveBack: () => { canvas.style.opacity = "1"; visible = true; },
    onLeave: () => { canvas.style.opacity = "0"; visible = false; },
  });
}

// ---------- Trabajos: carril horizontal ----------
const track = document.querySelector("[data-track]");
if (track) {
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
  const cards = track.querySelectorAll(".g-card");
  const wbar = document.querySelector("[data-works-bar]");
  const wnum = document.querySelector("[data-works-num]");
  gsap.to(track, {
    x: () => -dist(), ease: "none",
    scrollTrigger: {
      trigger: "[data-hscroll]", start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true,
      onUpdate: (self) => {
        if (wbar) wbar.style.transform = `scaleX(${self.progress})`;
        if (wnum) wnum.textContent = String(Math.min(cards.length, 1 + Math.round(self.progress * (cards.length - 1)))).padStart(2, "0");
      },
    },
  });
}

// ---------- Qué fabricamos: foto que sigue al cursor ----------
const lines = document.querySelector(".g-lines");
const prev = document.querySelector("[data-lines-preview]");
if (lines && prev && window.matchMedia("(hover: hover)").matches) {
  lines.querySelectorAll("[data-preview]").forEach((a) => {
    a.addEventListener("mouseenter", () => { prev.src = a.dataset.preview; prev.classList.add("is-on"); });
    a.addEventListener("mouseleave", () => prev.classList.remove("is-on"));
  });
  lines.addEventListener("mousemove", (e) => {
    const r = lines.getBoundingClientRect();
    gsap.to(prev, { left: e.clientX - r.left, top: e.clientY - r.top, duration: 0.5, ease: "power3.out" });
  });
}

// ---------- Cotizador: arma el mensaje de WhatsApp ----------
const quote = document.querySelector("[data-quote]");
if (quote) {
  const msg = quote.querySelector("[data-quote-msg]");
  const btn = quote.querySelector("[data-quote-btn]");
  const pick = {};
  const build = () => {
    let text = "Hola, quiero hacer una cotización.";
    if (pick.que) text += ` Necesito: ${pick.que.toLowerCase()}.`;
    if (pick.para) text += ` Es para: ${pick.para.toLowerCase()}.`;
    if (pick.cuantos) text += ` Unidades: ${pick.cuantos.toLowerCase()}.`;
    msg.textContent = text;
    btn.href = `https://wa.me/51930223027?text=${encodeURIComponent(text)}`;
  };
  quote.querySelectorAll("[data-q]").forEach((fs) => {
    fs.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const on = b.getAttribute("aria-pressed") !== "true";
      fs.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", "false"));
      b.setAttribute("aria-pressed", String(on));
      pick[fs.dataset.q] = on ? b.textContent.trim() : undefined;
      build();
    });
  });
  build();
}

// Secciones que entran con el scroll
if (!reduce) {
  gsap.utils.toArray(".g-lines-list li, .g-q").forEach((el) => {
    gsap.from(el, { opacity: 0, y: 40, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } });
  });
}
