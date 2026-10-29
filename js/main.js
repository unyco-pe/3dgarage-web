// 3D Garage: interacciones de la demo
(() => {
  const WA_BASE = "https://wa.me/51930223027";
  const waLink = (text) => `${WA_BASE}?text=${encodeURIComponent(text)}`;

  // Enlaces de WhatsApp con mensaje precargado
  document.querySelectorAll("[data-wa]").forEach((a) => {
    a.href = waLink(a.dataset.wa);
  });

  // Cabecera: fondo al hacer scroll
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
  nav.addEventListener("click", (e) => {
    if (e.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && header.hasAttribute("data-open")) {
      setMenu(false);
      menuBtn.focus();
    }
  });
  window.matchMedia("(min-width: 901px)").addEventListener("change", (e) => {
    if (e.matches) setMenu(false);
  });

  // Filtros del portafolio
  const filters = document.querySelector("[data-filters]");
  const works = [...document.querySelectorAll("[data-works] .work")];
  filters.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-filter]");
    if (!btn) return;
    const cat = btn.dataset.filter;
    filters.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    works.forEach((w) => {
      w.hidden = cat !== "todos" && w.dataset.cat !== cat;
    });
  });

  // Visor de trabajos
  const viewer = document.querySelector("[data-viewer]");
  const vImg = viewer.querySelector("[data-viewer-img]");
  const vPrev = viewer.querySelector("[data-viewer-prev]");
  const vNext = viewer.querySelector("[data-viewer-next]");
  const vCount = viewer.querySelector("[data-viewer-count]");
  let images = [];
  let alts = [];
  let index = 0;

  const show = (i) => {
    index = (i + images.length) % images.length;
    vImg.src = `assets/media/${images[index]}`;
    vImg.alt = alts[index] || "";
    vCount.textContent = images.length > 1 ? `${index + 1} / ${images.length}` : "";
  };

  const open = (btn) => {
    images = btn.dataset.images.split("|");
    alts = (btn.dataset.alts || "").split("|");
    const title = btn.querySelector(".work-title").textContent;
    viewer.querySelector("[data-viewer-meta]").textContent = btn.querySelector(".work-meta").textContent;
    viewer.querySelector("[data-viewer-title]").textContent = title;
    viewer.querySelector("[data-viewer-text]").textContent = btn.querySelector(".work-text").textContent;
    viewer.querySelector("[data-viewer-cta]").href =
      waLink(`Hola, vi el trabajo "${title}" en su web y quiero algo similar para mi vehículo.`);
    vPrev.hidden = vNext.hidden = images.length < 2;
    show(0);
    viewer.showModal();
    document.body.style.overflow = "hidden";
  };

  document.querySelector("[data-works]").addEventListener("click", (e) => {
    const btn = e.target.closest(".work-btn");
    if (btn) open(btn);
  });
  vPrev.addEventListener("click", () => show(index - 1));
  vNext.addEventListener("click", () => show(index + 1));
  viewer.querySelector("[data-viewer-close]").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (e) => {
    if (e.target === viewer) viewer.close();
  });
  viewer.addEventListener("close", () => {
    document.body.style.overflow = "";
  });
  viewer.addEventListener("keydown", (e) => {
    if (images.length < 2) return;
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "ArrowRight") show(index + 1);
  });

  // Deslizar fotos en el visor (celular)
  let touchX = null;
  vImg.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  vImg.addEventListener("touchend", (e) => {
    if (touchX === null || images.length < 2) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  // Botón flotante de WhatsApp: aparece después del inicio y se oculta en contacto
  const waFloat = document.querySelector("[data-wa-float]");
  const hero = document.querySelector(".hero");
  const contact = document.querySelector("[data-contact]");
  const footer = document.querySelector(".footer");
  const seen = new Map();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => seen.set(en.target, en.isIntersecting));
    const hide = seen.get(hero) || seen.get(contact) || seen.get(footer);
    waFloat.toggleAttribute("data-visible", !hide);
  });
  [hero, contact, footer].forEach((el) => io.observe(el));

  // Marcar en el menú la sección visible
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = links.map((a) => document.querySelector(a.getAttribute("href")));
  const navIo = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      links.forEach((a) => {
        if (a.getAttribute("href") === `#${en.target.id}`) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => s && navIo.observe(s));
})();
