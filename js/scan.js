// 3D Garage: escaneo del inicio
// La foto aparece como nube de puntos y una línea láser la "escanea" hasta mostrar la pieza real.
// Sin JS o con movimiento reducido, la foto se ve completa desde el inicio.
(() => {
  const root = document.querySelector("[data-scan]");
  if (!root) return;
  const img = root.querySelector("img");
  const canvas = root.querySelector("canvas");
  const readout = root.querySelector("[data-scan-readout]");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !canvas.getContext) return;

  const ctx = canvas.getContext("2d");
  let pos = 0;          // 0 = todo nube de puntos, 1 = todo foto
  let target = 0;
  let intro = true;
  let raf = null;

  const set = (p) => {
    pos = Math.max(0, Math.min(1, p));
    root.style.setProperty("--scan", pos.toFixed(4));
    if (readout) {
      const pct = Math.round(pos * 100);
      readout.textContent = pct >= 100 ? readout.dataset.done : `${readout.dataset.label} ${String(pct).padStart(3, "0")}%`;
    }
  };

  // Dibuja la nube de puntos a partir de la luminancia de la foto
  const draw = () => {
    const w = root.clientWidth;
    const h = root.clientHeight;
    if (!w || !h || !img.naturalWidth) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // object-fit: cover, con el mismo object-position que la foto
    const op = getComputedStyle(img).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = (w - dw) * (op[0] ?? 0.5);
    const dy = (h - dh) * (op[1] ?? 0.5);

    const step = w < 520 ? 6 : 7;
    const cols = Math.ceil(w / step);
    const rows = Math.ceil(h / step);
    const off = document.createElement("canvas");
    off.width = cols;
    off.height = rows;
    const octx = off.getContext("2d", { willReadFrequently: true });
    octx.drawImage(img, dx / step, dy / step, dw / step, dh / step);
    const data = octx.getImageData(0, 0, cols, rows).data;

    const css = getComputedStyle(root);
    ctx.fillStyle = css.getPropertyValue("--scan-bg").trim() || "#141413";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = css.getPropertyValue("--scan-dot").trim() || "#e6e4de";
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const l = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
        const r = l * step * 0.42;
        if (r < 0.35) continue;
        ctx.globalAlpha = 0.25 + l * 0.75;
        ctx.beginPath();
        ctx.arc(x * step + step / 2, y * step + step / 2, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  };

  const animate = () => {
    if (intro) {
      set(pos + (1 - pos) * 0.028 + 0.0035);
      if (pos >= 0.999) {
        set(1);
        intro = false;
        root.classList.add("is-done");
        raf = null;
        return;
      }
    } else {
      const next = pos + (target - pos) * 0.16;
      set(Math.abs(target - next) < 0.001 ? target : next);
      if (pos === target) { raf = null; return; }
    }
    raf = requestAnimationFrame(animate);
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(animate); };

  const start = () => {
    draw();
    root.classList.add("is-live");
    set(0);
    // el barrido empieza cuando el escaneo está a la vista (en celular queda bajo el texto)
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      // un instante para que se lea la nube de puntos antes del barrido
      setTimeout(kick, 650);
    }, { threshold: 0.45 });
    io.observe(root);
  };

  // Escritorio: el cursor mueve la línea para comparar escaneo y pieza real
  root.addEventListener("pointermove", (e) => {
    if (intro || e.pointerType !== "mouse") return;
    const r = root.getBoundingClientRect();
    target = (e.clientY - r.top) / r.height;
    kick();
  });
  root.addEventListener("pointerleave", () => {
    if (intro) return;
    target = 1;
    kick();
  });

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(draw, 150);
  });

  if (img.complete && img.naturalWidth) start();
  else img.addEventListener("load", start, { once: true });
})();
