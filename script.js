(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const root = document.documentElement;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  /* Footer year */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Theme switch ---------- */
  const themeBtn = document.getElementById("themeToggle");
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const syncThemeUI = () => {
    const dark = root.dataset.theme === "dark";
    themeBtn.setAttribute("aria-checked", String(dark));
    metaTheme.setAttribute("content", dark ? "#08090b" : "#f5f2ec");
  };
  syncThemeUI();

  const setTheme = (next, originX, originY) => {
    const apply = () => {
      root.dataset.theme = next;
      try { localStorage.setItem("theme", next); } catch (e) {}
      syncThemeUI();
    };

    if (reduceMotion) { apply(); return; }

    // Circular reveal that grows out of the switch (View Transitions API)
    if (document.startViewTransition) {
      const x = originX ?? window.innerWidth - 60;
      const y = originY ?? 40;
      const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      const vt = document.startViewTransition(apply);
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 750, easing: "cubic-bezier(0.7, 0, 0.3, 1)", pseudoElement: "::view-transition-new(root)" }
        );
      });
      return;
    }

    // Fallback: smooth colour cross-fade
    root.classList.add("theme-fade");
    apply();
    setTimeout(() => root.classList.remove("theme-fade"), 550);
  };

  const toggleTheme = (x, y) => setTheme(root.dataset.theme === "dark" ? "light" : "dark", x, y);

  themeBtn.addEventListener("click", () => {
    const r = themeBtn.getBoundingClientRect();
    toggleTheme(r.left + r.width / 2, r.top + r.height / 2);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() !== "t" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^(input|textarea|select)$/i.test(e.target.tagName) || e.target.isContentEditable) return;
    const r = themeBtn.getBoundingClientRect();
    toggleTheme(r.left + r.width / 2, r.top + r.height / 2);
  });

  /* ---------- Scroll progress ---------- */
  const progress = document.getElementById("progress");
  const onProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
  };
  onProgress();
  window.addEventListener("scroll", onProgress, { passive: true });
  window.addEventListener("resize", onProgress);

  /* ---------- Live IST clock ---------- */
  const clock = document.getElementById("clock");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true });
    const tickClock = () => { clock.textContent = `${fmt.format(new Date())} IST`; };
    tickClock();
    setInterval(tickClock, 15000);
  }

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".magnetic").forEach((btn) => {
      btn.addEventListener("pointermove", (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - r.left - r.width / 2) * 0.22;
        const dy = (e.clientY - r.top - r.height / 2) * 0.35;
        btn.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      btn.addEventListener("pointerleave", () => { btn.style.transform = ""; });
    });

    /* Tilt for the "Now" card */
    const card = document.getElementById("nowCard");
    if (card) {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty("--ry", `${px * 8}deg`);
        card.style.setProperty("--rx", `${-py * 8}deg`);
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--rx", "0deg");
      });
    }
  }

  /* Nav: shadow on scroll + mobile menu */
  const nav = document.getElementById("nav");
  const links = document.getElementById("navLinks");
  const toggle = document.getElementById("menuToggle");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  links.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    })
  );

  /* Active nav link */
  const navMap = new Map([...links.querySelectorAll("a")].map((a) => [a.getAttribute("href").slice(1), a]));
  const sectionObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navMap.forEach((a) => a.classList.remove("active"));
        navMap.get(e.target.id)?.classList.add("active");
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  navMap.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) sectionObs.observe(el);
  });

  /* Count-up metrics */
  const countUp = (el) => {
    const to = parseFloat(el.dataset.to);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    if (reduceMotion) { el.textContent = to.toFixed(decimals); return; }
    const dur = 1600;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = (to * eased).toFixed(decimals);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  /* Scroll reveal (staggered within each batch) */
  const revealObs = new IntersectionObserver(
    (entries) => {
      let i = 0;
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        el.style.transitionDelay = `${Math.min(i++ * 70, 350)}ms`;
        el.classList.add("in");
        el.querySelectorAll(".count").forEach(countUp);
        revealObs.unobserve(el);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => revealObs.observe(el));

  /* Cursor spotlight on cards */
  document.querySelectorAll(".spot").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  /* Typewriter role rotator */
  const roles = [
    "Building AI voice agents in Telugu & English",
    "Shipping CRM platforms & dashboards to production",
    "Designing multi-agent systems for GitHub",
    "Running private ML inference in the browser",
    "Turning requirements into deployed products",
  ];
  const rotator = document.getElementById("roleRotator");
  if (rotator && !reduceMotion) {
    let r = 0, c = roles[0].length, deleting = true;
    const step = () => {
      if (deleting) {
        c--;
        if (c === 0) { deleting = false; r = (r + 1) % roles.length; }
      } else {
        c++;
      }
      rotator.textContent = roles[r].slice(0, c) || "\u00a0";
      let delay = deleting ? 22 : 45;
      if (!deleting && c === roles[r].length) { deleting = true; delay = 2600; }
      setTimeout(step, delay);
    };
    setTimeout(step, 2600);
  }

  /* Copy email */
  const toast = document.getElementById("toast");
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => toast.classList.remove("show"), 2200);
  };
  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const value = btn.dataset.copy;
      const label = btn.dataset.copyLabel || "Text";
      try {
        await navigator.clipboard.writeText(value);
        showToast(`${label} copied: ${value}`);
        btn.textContent = "Copied ✓";
        setTimeout(() => { btn.textContent = "Copy"; }, 1800);
      } catch {
        showToast(value);
      }
    });
  });
})();
