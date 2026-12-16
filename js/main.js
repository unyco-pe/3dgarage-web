// 3D Garage: interacciones (sirve para todas las páginas)
(() => {
  const WA = "https://wa.me/51930223027";
  const waLink = (text) => `${WA}?text=${encodeURIComponent(text)}`;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // WhatsApp con mensaje precargado: la primera línea dice desde qué página escribe el cliente
  document.querySelectorAll("[data-wa]").forEach((a) => { a.href = waLink(a.dataset.wa); });

  // Cabecera
  const header = document.querySelector("[data-header]");
  const onScroll = () => header.toggleAttribute("data-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  // Menú de celular
  const menuBtn = document.querySelector("[data-menu-btn]");
  const nav = document.querySelector("[data-nav]");
  const setMenu = (open) => {
    header.toggleAttribute("data-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.querySelector(".sr-only").textContent = open ? "Cerrar menú" : "Abrir menú";
    document.body.style.overflow = open ? "hidden" : "";
  };
  menuBtn.addEventListener("click", () => setMenu(menuBtn.getAttribute("aria-expanded") !== "true"));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && header.hasAttribute("data-open")) { setMenu(false); menuBtn.focus(); }
  });
  window.matchMedia("(min-width: 901px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

  // Videos: se cargan y se reproducen solo cuando están a la vista
  const playVideo = (v) => {
    if (reduceMotion || !v.offsetParent) return;
    if (v.dataset.src && !v.getAttribute("src")) { v.src = v.dataset.src; v.load(); }
    const p = v.play();
    if (p) p.catch(() => {});
  };
  const videoIo = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.target.closest("[data-story-media]")) return; // los maneja el recorrido de pasos
      if (en.isIntersecting) playVideo(en.target); else en.target.pause();
    });
  }, { rootMargin: "120px 0px" });
  document.querySelectorAll("main video").forEach((v) => videoIo.observe(v));

  // Cómo trabajamos: el paso que se lee cambia la foto o el video fijo (escritorio)
  const storyMedia = document.querySelector("[data-story-media]");
  const steps = [...document.querySelectorAll("[data-step]")];
  if (storyMedia && steps.length) {
    const panels = [...storyMedia.children];
    const setStep = (i) => {
      steps.forEach((s, k) => s.classList.toggle("is-on", k === i));
      panels.forEach((p, k) => {
        p.classList.toggle("is-on", k === i);
        if (p.tagName === "VIDEO") { if (k === i) playVideo(p); else p.pause(); }
      });
    };
    const stepIo = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setStep(Number(en.target.dataset.step)); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach((s) => stepIo.observe(s));
    new IntersectionObserver(([en]) => {
      const on = panels.find((p) => p.classList.contains("is-on"));
      if (!en.isIntersecting) panels.forEach((p) => p.tagName === "VIDEO" && p.pause());
      else if (on && on.tagName === "VIDEO") playVideo(on);
    }).observe(storyMedia);
  }

  // Trabajos: filtros
  const filters = document.querySelector("[data-filters]");
  const works = [...document.querySelectorAll("[data-works] .work")];
  if (filters) {
    filters.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-filter]");
      if (!btn) return;
      const cat = btn.dataset.filter;
      filters.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      works.forEach((w) => { w.hidden = cat !== "todos" && w.dataset.cat !== cat; });
    });
  }

  // Visor de trabajos
  const viewer = document.querySelector("[data-viewer]");
  if (viewer) {
    const stage = viewer.querySelector("[data-viewer-stage]");
    const dots = viewer.querySelector("[data-viewer-dots]");
    const prev = viewer.querySelector("[data-viewer-prev]");
    const next = viewer.querySelector("[data-viewer-next]");
    let items = [];
    let index = 0;
    let current = null;

    const show = (i) => {
      index = (i + items.length) % items.length;
      if (current) { if (current.tagName === "VIDEO") current.pause(); current.remove(); }
      const it = items[index];
      let el;
      if (it.video) {
        el = document.createElement("video");
        el.src = `assets/media/${it.name}.mp4`;
        el.poster = `assets/media/${it.name}-poster.webp`;
        el.muted = true; el.loop = true; el.playsInline = true; el.controls = true;
        el.setAttribute("playsinline", "");
        el.setAttribute("aria-label", it.alt);
        el.play().catch(() => {});
      } else {
        el = document.createElement("img");
        el.src = `assets/media/${it.name}.webp`;
        el.alt = it.alt;
        el.decoding = "async";
      }
      stage.prepend(el);
      current = el;
      [...dots.children].forEach((d, k) => d.setAttribute("aria-current", String(k === index)));
    };

    const open = (btn) => {
      const alts = btn.dataset.alts.split("|");
      items = btn.dataset.media.split("|").map((n, k) => ({ video: n.startsWith("v:"), name: n.replace(/^v:/, ""), alt: alts[k] || "" }));
      const title = btn.querySelector(".work-title").textContent;
      viewer.querySelector("[data-viewer-meta]").textContent = btn.querySelector(".work-kind").textContent.trim();
      viewer.querySelector("[data-viewer-title]").textContent = title;
      viewer.querySelector("[data-viewer-text]").textContent = btn.querySelector(".work-text").textContent;
      const spec = viewer.querySelector("[data-viewer-spec]");
      spec.innerHTML = "";
      btn.dataset.spec.split("|").forEach((pair) => {
        const [k, v] = pair.split("=");
        const row = document.createElement("div");
        const dt = document.createElement("dt"); dt.textContent = k;
        const dd = document.createElement("dd"); dd.textContent = v;
        row.append(dt, dd);
        spec.append(row);
      });
      viewer.querySelector("[data-viewer-cta]").href = waLink(`Hola, vi el trabajo "${title}" en su web y quiero cotizar algo parecido.`);
      dots.innerHTML = "";
      items.forEach((it, k) => {
        const d = document.createElement("button");
        d.type = "button";
        d.setAttribute("aria-label", `${it.video ? "Video" : "Foto"} ${k + 1} de ${items.length}`);
        d.addEventListener("click", () => show(k));
        dots.append(d);
      });
      prev.hidden = next.hidden = dots.hidden = items.length < 2;
      show(0);
      if (!viewer.open) viewer.showModal();
      document.body.style.overflow = "hidden";
    };

    document.querySelectorAll("[data-works]").forEach((list) => list.addEventListener("click", (e) => {
      const btn = e.target.closest(".work-btn");
      if (btn) open(btn);
    }));
    prev.addEventListener("click", () => show(index - 1));
    next.addEventListener("click", () => show(index + 1));
    viewer.querySelector("[data-viewer-close]").addEventListener("click", () => viewer.close());
    viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener("close", () => {
      if (current) { if (current.tagName === "VIDEO") current.pause(); current.remove(); current = null; }
      document.body.style.overflow = "";
      if (location.hash.startsWith("#trabajo-")) history.replaceState(null, "", location.pathname + location.search);
    });
    viewer.addEventListener("keydown", (e) => {
      if (items.length < 2) return;
      if (e.key === "ArrowLeft") show(index - 1);
      if (e.key === "ArrowRight") show(index + 1);
    });
    let touchX = null;
    stage.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      if (touchX === null || items.length < 2) return;
      const dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
      touchX = null;
    });

    // Enlace directo a un trabajo (trabajos.html#trabajo-evo): abre el visor
    const card = location.hash.startsWith("#trabajo-") && document.querySelector(location.hash);
    if (card) open(card.querySelector(".work-btn"));
  }

  // Vista 3D del inicio: carga model-viewer solo cuando la sección se acerca a la pantalla
  const car3d = document.querySelector("[data-car3d]");
  if (car3d) {
    const box = car3d.querySelector(".car3d");
    const mv = car3d.querySelector("[data-car3d-model]");
    const items = [...car3d.querySelectorAll("[data-spot-item]")];
    const dots = [...car3d.querySelectorAll("[data-spot]")];
    // En pantallas angostas la cámara se aleja un poco para que entre la camioneta completa
    const narrow = window.matchMedia("(max-width: 900px)");
    const fit = (orbit) => !narrow.matches ? orbit : orbit.replace(/([\d.]+)(m|%)$/, (_, r, u) => `${(parseFloat(r) * (u === "%" ? 1.3 : 1.25)).toFixed(2)}${u}`);
    const home = { orbit: mv.getAttribute("camera-orbit"), target: mv.getAttribute("camera-target") };
    mv.cameraOrbit = fit(home.orbit);
    if (reduceMotion) mv.removeAttribute("auto-rotate");
    let current = -1;

    const activate = (i) => {
      current = current === i ? -1 : i;
      items.forEach((it, n) => {
        it.classList.toggle("is-on", n === current);
        it.querySelector(".car3d-item-btn").setAttribute("aria-expanded", String(n === current));
      });
      dots.forEach((d, n) => d.classList.toggle("is-on", n === current));
      box.classList.add("is-touched");
      if (current < 0) {
        mv.cameraOrbit = fit(home.orbit); mv.cameraTarget = home.target;
        if (!reduceMotion) mv.autoRotate = true;
        return;
      }
      mv.autoRotate = false;
      mv.cameraOrbit = fit(items[current].dataset.orbit);
      mv.cameraTarget = items[current].dataset.target;
    };

    items.forEach((it, n) => it.querySelector(".car3d-item-btn").addEventListener("click", () => activate(n)));
    dots.forEach((d) => d.addEventListener("click", () => {
      const n = Number(d.dataset.spot);
      if (current !== n) activate(n);
      if (narrow.matches) items[n].scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
    }));
    mv.addEventListener("camera-change", (e) => {
      if (e.detail.source === "user-interaction") { box.classList.add("is-touched"); mv.autoRotate = false; }
    });

    const load = () => {
      const s = document.createElement("script");
      s.type = "module";
      s.src = "js/vendor/model-viewer-4.4.0.min.js";
      document.head.append(s);
      mv.setAttribute("src", mv.dataset.src);
    };
    const carIo = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) { carIo.disconnect(); load(); }
    }, { rootMargin: "400px 0px" });
    carIo.observe(car3d);
  }

  // WhatsApp flotante en celular: aparece al bajar y se esconde en el cierre y el pie
  const waFloat = document.querySelector("[data-wa-float]");
  const watch = [document.querySelector(".hero, .page-hero, .g-hero, .g-page-hero"), document.querySelector("[data-process]"), document.querySelector(".closer, [data-quote]"), document.querySelector("[data-footer]")].filter(Boolean);
  const seen = new Map();
  const floatIo = new IntersectionObserver((entries) => {
    entries.forEach((en) => seen.set(en.target, en.isIntersecting));
    waFloat.toggleAttribute("data-visible", !watch.some((el) => seen.get(el)));
  });
  watch.forEach((el) => floatIo.observe(el));
})();
