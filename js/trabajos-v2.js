// 3D Garage v2: Trabajos. Las tarjetas entran con el scroll y se reordenan al filtrar.
(() => {
  const gsap = window.gsap, ST = window.ScrollTrigger;
  if (!gsap || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ST);
  gsap.from(".g-page-hero > *", { opacity: 0, y: 24, duration: 0.9, stagger: 0.08, ease: "power3.out" });
  const reveal = () => {
    ST.batch(".g-grid .work:not([hidden])", {
      start: "top 92%", once: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.07, ease: "power3.out", overwrite: true }),
    });
  };
  reveal();
  document.querySelector("[data-filters]")?.addEventListener("click", (e) => {
    if (!e.target.closest("button[data-filter]")) return;
    requestAnimationFrame(() => {
      const shown = document.querySelectorAll(".g-grid .work:not([hidden])");
      gsap.fromTo(shown, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.04, ease: "power2.out", overwrite: true });
      ST.refresh();
    });
  });
})();
