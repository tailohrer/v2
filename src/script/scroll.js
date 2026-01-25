import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";

let inited = false;

if ("scrollRestoration" in history) history.scrollRestoration = "manual";
const forceTop = () => window.scrollTo(0, 0);
window.addEventListener("load", forceTop);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) forceTop();
});

export function initScrollAnimations() {
  if (inited) return;
  inited = true;

  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.clearScrollMemory?.();

  const stack = document.getElementById("hero-stack");
  const brand = document.getElementById("brand");
  const avatar = document.getElementById("avatar");
  const avatarWrap = document.getElementById("avatar-wrap");
  const affil = document.getElementById("affil");
  const badge = document.getElementById("hero-badge");
  const pageFade = document.getElementById("page-fade");
  const nav = document.getElementById("toplinks");

  const bubblesEl = document.getElementById("bubbles");
  const bubbleColumn = document.getElementById("bubble-column");

const BUBBLE_SIZE_START = 2.8; // <— make in-flight start bigger (try 1.05–1.35)
const BUBBLE_SIZE_END   = 2.8; // <— match column bubbles (try 0.95–1.10)


  if (!stack || !brand || !avatar || !avatarWrap || !affil || !bubblesEl || !bubbleColumn) {
    return;
  }

  // A neutral fixed overlay for in-flight bubbles
  const portal =
    document.getElementById("bubble-portal") ||
    (() => {
      const el = document.createElement("div");
      el.id = "bubble-portal";
      el.style.position = "fixed";
      el.style.inset = "0";
      el.style.pointerEvents = "none";
      el.style.zIndex = "66";
      document.body.appendChild(el);
      return el;
    })();

  let floatTweens = [];
  let bubbleNodes = []; // { floatWrap, moveWrap, bubbleEl, img }
  let BUBBLE_SOURCES = [];

  const pauseFloats = () => floatTweens.forEach((t) => t.pause());
  const resumeFloats = () => floatTweens.forEach((t) => t.resume());

  const lockScrollHard = () => {
    const y = window.scrollY || window.pageYOffset || 0;
    document.documentElement.classList.add("intro-lock");
    document.body.style.position = "fixed";
    document.body.style.top = `-${y}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    return y;
  };

  const unlockScrollHard = (y) => {
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";
    document.documentElement.classList.remove("intro-lock");
    window.scrollTo(0, y);
  };

  let lockedY = lockScrollHard();
  forceTop();
  lockedY = 0;

  async function loadBubbleSources() {
    try {
      const res = await fetch("/bubbles/manifest.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`manifest fetch failed: ${res.status}`);
      BUBBLE_SOURCES = await res.json();
    } catch (err) {
      console.warn("Bubble manifest missing/failed:", err);
      BUBBLE_SOURCES = [];
    }
  }

  const pickRandom = (arr, n) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a.slice(0, n);
  };

  const mountBubbles = () => {
    if (!BUBBLE_SOURCES.length) return;

    bubblesEl.innerHTML = "";
    bubbleNodes = [];

    const chosen = pickRandom(BUBBLE_SOURCES, 3);

    for (const src of chosen) {
      const floatWrap = document.createElement("div");
      floatWrap.className = "bubble-float";

      const moveWrap = document.createElement("div");
      moveWrap.className = "bubble-move";

      const bubble = document.createElement("div");
      bubble.className = "bubble";

      const img = document.createElement("img");
      img.src = src;
      img.alt = "";
      img.loading = "eager";

      bubble.appendChild(img);
      moveWrap.appendChild(bubble);
      floatWrap.appendChild(moveWrap);
      bubblesEl.appendChild(floatWrap);

      bubbleNodes.push({ floatWrap, moveWrap, bubbleEl: bubble, img });
    }

    // Ambient float stays on floatWrap; we’ll pause it mid-flight
    floatTweens.forEach((t) => t.kill());
    floatTweens = [];

    bubbleNodes.forEach(({ floatWrap }, i) => {
      floatTweens.push(
        gsap.to(floatWrap, {
          x: gsap.utils.random(-12, 14),
          y: gsap.utils.random(-16, 12),
          duration: gsap.utils.random(2.8, 4.5),
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
          delay: i * 0.08,
        })
      );
    });
  };

  // --- Rect measurement + per-bubble animation data
  let rects = null;
  // rects: [{ el, s:{l,t,w,h}, e:{l,t,w,h}, k }] where k = endScale ratio

  const waitForImages = async () => {
    const decodes = bubbleNodes
      .map((b) => b.img)
      .filter(Boolean)
      .map((img) => (img.decode ? img.decode().catch(() => null) : Promise.resolve()));
    await Promise.all(decodes);
  };

  const clearFixed = () => {
    bubbleNodes.forEach(({ moveWrap }) => {
      moveWrap.style.position = "";
      moveWrap.style.left = "";
      moveWrap.style.top = "";
      moveWrap.style.width = "";
      moveWrap.style.height = "";
      moveWrap.style.margin = "";
      moveWrap.style.pointerEvents = "";
      gsap.set(moveWrap, { clearProps: "transform" });
    });
  };

  const measureRects = () => {
    if (!bubbleNodes.length) return null;

    pauseFloats();

    // Clear any previous fixed state before measuring
    clearFixed();

    // Save and force BIG hero for start measurement
    const prev = {
      transform: stack.style.transform,
      transformOrigin: stack.style.transformOrigin,
    };
    gsap.set(stack, { scale: 1, x: 0, y: 0, transformOrigin: "left top" });

    // START: hero
    if (bubblesEl.parentElement !== stack) stack.appendChild(bubblesEl);
    bubblesEl.offsetHeight;
    const start = bubbleNodes.map(({ moveWrap }) => moveWrap.getBoundingClientRect());

    // END: column
    bubbleColumn.appendChild(bubblesEl);
    bubblesEl.offsetHeight;
    const end = bubbleNodes.map(({ moveWrap }) => moveWrap.getBoundingClientRect());

    // Return to hero; restore stack transform for timeline
    stack.appendChild(bubblesEl);
    bubblesEl.offsetHeight;
    stack.style.transform = prev.transform;
    stack.style.transformOrigin = prev.transformOrigin;

    resumeFloats();

    return bubbleNodes.map(({ moveWrap }, i) => {
      const s = start[i];
      const e = end[i];

      // Scale ratio to match column size at the end (width-based; bubbles are square)
      const k = e.width / s.width || 1;

      return {
        el: moveWrap,
        s: { l: s.left, t: s.top, w: s.width, h: s.height },
        e: { l: e.left, t: e.top, w: e.width, h: e.height },
        k,
      };
    });
  };

  const setFixedFromStart = (el, s) => {
    el.style.position = "fixed";
    el.style.left = `${s.l}px`;
    el.style.top = `${s.t}px`;
    el.style.width = `${s.w}px`;
    el.style.height = `${s.h}px`;
    el.style.margin = "0";
    el.style.pointerEvents = "none";
  };

  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  const applyProgress = (p) => {
    if (!rects) return;

    // Endpoint docking only — no mid-flight layout changes
    if (p <= 0.001) {
      if (bubblesEl.parentElement !== stack) stack.appendChild(bubblesEl);
      bubblesEl.classList.remove("is-docked");
      clearFixed();
      return;
    }

    if (p >= 0.999) {
      if (bubblesEl.parentElement !== bubbleColumn) bubbleColumn.appendChild(bubblesEl);
      bubblesEl.classList.add("is-docked");
      clearFixed();
      return;
    }

    // In-flight: portal. Also ensure column CSS is NOT active.
    if (bubblesEl.parentElement !== portal) portal.appendChild(bubblesEl);
    bubblesEl.classList.remove("is-docked");

    const t = smooth(p);

    rects.forEach(({ el, s, e, k }) => {
      // Keep fixed box as START size so CSS can’t snap it smaller.
      setFixedFromStart(el, s);

      // Move top-left towards end
      const x = lerp(s.l, e.l, t);
      const y = lerp(s.t, e.t, t);

      // Scale towards end size ratio
     const scale = lerp(BUBBLE_SIZE_START, k * BUBBLE_SIZE_END, t);

      // Apply transform: translate to target + scale to shrink gradually
      gsap.set(el, {
        x: x - s.l,
        y: y - s.t,
        scale,
        transformOrigin: "0 0",
      });
    });
  };

  // ---------- Load bubbles + measure after they’re real
  loadBubbleSources().then(async () => {
    mountBubbles();
    await waitForImages();
    rects = measureRects();
    applyProgress(0);
  });

  // ---------- Intro element start states
  gsap.set(brand, { opacity: 0, y: 8 });
  gsap.set(affil, { opacity: 0, y: 8 });
  gsap.set(avatar, { opacity: 0, clearProps: "transform" });
  gsap.set(avatarWrap, { maxHeight: 0 });
  if (badge) gsap.set(badge, { opacity: 0, y: -32 });

  // ---------- ScrollTrigger build
  const buildScroll = () => {
    ScrollTrigger.getAll().forEach((t) => t.kill());

    const startAt = 0.0;
    const finishAt = 0.72;
    const span = finishAt - startAt;
    const mapP = (heroProg) => gsap.utils.clamp(0, 1, (heroProg - startAt) / span);

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: "#panel-1",
        start: "top top",
        end: "+=160%",
        scrub: 1,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,

        onUpdate: (self) => {
          const p = mapP(self.progress);
          applyProgress(p);

          if (p > 0.001 && p < 0.999) pauseFloats();
          else resumeFloats();
        },

        onLeave: () => {
          applyProgress(1);
          resumeFloats();
        },

        onLeaveBack: () => {
          applyProgress(0);
          resumeFloats();
        },

        onRefresh: async () => {
          await waitForImages();
          rects = measureRects();

          const st = tl.scrollTrigger;
          const p = mapP(st ? st.progress : 0);
          applyProgress(p);
        },
      },
    });

    // Hero stack animation (unchanged)
    tl.to(stack, { scale: 0.32, x: 0, y: 0, ease: "none", duration: 1.0 }, 0);

    const peakH = Math.min(window.innerHeight * 0.92, 860);
    const finalH = Math.min(window.innerHeight * 0.75, 820);

    tl.to(avatarWrap, { maxHeight: peakH, ease: "none", duration: 0.62 }, 0.18);
    tl.to(avatar, { opacity: 1, ease: "none", duration: 0.2 }, 0.62);
    tl.to(avatarWrap, { maxHeight: finalH, ease: "none", duration: 0.35 }, 0.4);

    if (badge) {
      tl.to(badge, { opacity: 1, y: 0, ease: "power2.out", duration: 0.35 }, 0.38);
    }

    ScrollTrigger.refresh();
  };

  // ---------- Intro timeline (unchanged)
  const ready = document.fonts?.ready ? document.fonts.ready : Promise.resolve();
  const intro = gsap.timeline();

  if (pageFade) {
    intro
      .to(pageFade, { opacity: 0, duration: 1.2, ease: "power2.out" }, 0)
      .set(pageFade, { display: "none" });
  }

  intro.to(brand, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, 0.2);
  intro.to(affil, { opacity: 1, y: 0, duration: 1.0, ease: "power2.out" }, 0.84);
  intro.to(bubblesEl, { opacity: 1, y: 0, duration: 1.2, ease: "power2.out" }, 1.4);

  intro.add(() => {
    if (nav) {
      gsap.to(nav, {
        opacity: 1,
        y: 0,
        duration: 1.3,
        ease: "power2.out",
        pointerEvents: "auto",
      });
    }
    unlockScrollHard(lockedY);
  }, ">");

  ready.then(() => {
    intro.add(buildScroll, ">");
  });
}

// Auto-run when this module is loaded
if (typeof window !== "undefined") {
  window.addEventListener("load", () => {
    try {
      initScrollAnimations();
    } catch (err) {
      console.error("initScrollAnimations failed:", err);
    }
  });
}
