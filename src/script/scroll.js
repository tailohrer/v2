import gsap from "gsap";
import ScrollTrigger from "gsap/ScrollTrigger";

let inited = false;

// Always start at top on reload/refresh
if ("scrollRestoration" in history) history.scrollRestoration = "manual";

const forceTop = () => window.scrollTo(0, 0);

// On hard reload + bfcache restore
window.addEventListener("load", forceTop);
window.addEventListener("pageshow", (e) => { if (e.persisted) forceTop(); });

// Clear ScrollTrigger's internal scroll memory
ScrollTrigger.clearScrollMemory?.();

export function initScrollAnimations() {
  if (inited) return;
  inited = true;

  gsap.registerPlugin(ScrollTrigger);

  const stack      = document.getElementById("hero-stack");
  const brand      = document.getElementById("brand");
  const avatar     = document.getElementById("avatar");
  const avatarWrap = document.getElementById("avatar-wrap");
  const affil      = document.getElementById("affil");
  const badge      = document.getElementById("hero-badge");
  const pageFade   = document.getElementById("page-fade");
  const nav        = document.getElementById("toplinks");
  const bubblesEl  = document.getElementById("bubbles");

  if (!stack || !brand || !avatar || !avatarWrap || !affil) return;

  // ---------- HARD LOCK: freeze page (works on trackpads 100%) ----------
  let lockedY = 0;

  const lockScrollHard = () => {
    lockedY = window.scrollY || window.pageYOffset || 0;

    document.documentElement.classList.add("intro-lock");

    document.body.style.position = "fixed";
    document.body.style.top = `-${lockedY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
  };

  const unlockScrollHard = () => {
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";

    document.documentElement.classList.remove("intro-lock");
    window.scrollTo(0, lockedY);
  };

  lockScrollHard();
  forceTop();
  lockedY = 0;

  // ---------- BUBBLES (manifest-driven) ----------
  let BUBBLE_SOURCES = [];
  let bubbleNodes = []; // [{wrap, inner}, ...]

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
    if (!bubblesEl) return;
    if (!BUBBLE_SOURCES.length) {
      console.warn("No bubble sources found (manifest empty).");
      return;
    }

    bubblesEl.innerHTML = "";
    bubbleNodes = [];

    const chosen = pickRandom(BUBBLE_SOURCES, 3);

  for (const src of chosen) {
    const repel = document.createElement("div");
    repel.className = "bubble-repel"; // moves with cursor

    const wrap = document.createElement("div");
    wrap.className = "bubble";        // floats continuously

    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.loading = "eager";

    wrap.appendChild(img);
    repel.appendChild(wrap);
    bubblesEl.appendChild(repel);
  
    bubbleNodes.push({ repel, wrap });
  }


bubbleNodes.forEach(({ wrap }, i) => {
  gsap.to(wrap, {
    x: gsap.utils.random(-12, 14),
    y: gsap.utils.random(-16, 12),
    duration: gsap.utils.random(2.8, 4.5),
    ease: "sine.inOut",
    repeat: -1,
    yoyo: true,
    delay: i * 0.08,
  });
});

  };

  // --- Bubble "repel" near-cursor (moves INNER so it layers with float) ---
  const enableBubbleRepel = () => {
    if (!bubblesEl || !bubbleNodes.length) return;

    const strength = 100;  // px push distance
    const radius   = 400; // px influence radius (your 540 was basically "always on")

    const onMove = (e) => {
      const mx = e.clientX;
      const my = e.clientY;

      bubbleNodes.forEach(({ wrap, inner }) => {
        const r = wrap.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;

        const dx = cx - mx;
        const dy = cy - my;
        const dist = Math.hypot(dx, dy);

        let tx = 0, ty = 0;

        if (dist < radius) {
          const t = 1 - dist / radius;
          const nx = dx / (dist || 1);
          const ny = dy / (dist || 1);
          tx = nx * strength * t;
          ty = ny * strength * t;
        }

        gsap.to(inner, {
          x: tx,
          y: ty,
          duration: 0.18,
          ease: "power2.out",
          overwrite: true,
        });
      });
    };

    const onLeave = () => {
      bubbleNodes.forEach(({ inner }) => {
        gsap.to(inner, {
          x: 0,
          y: 0,
          duration: 0.35,
          ease: "power2.out",
          overwrite: true,
        });
      });
    };

    // cleanup (HMR-safe)
    bubblesEl.__repelCleanup?.();
    bubblesEl.addEventListener("mousemove", onMove);
    bubblesEl.addEventListener("mouseleave", onLeave);
    bubblesEl.__repelCleanup = () => {
      bubblesEl.removeEventListener("mousemove", onMove);
      bubblesEl.removeEventListener("mouseleave", onLeave);
    };
  };

  // ✅ load → mount → enable repel (correct order)
  loadBubbleSources().then(() => {
    mountBubbles();
    enableBubbleRepel();
  });

  // ---------- START STATES ----------
  gsap.set(brand, { opacity: 0, y: 8 });
  gsap.set(affil, { opacity: 0, y: 8 });

  gsap.set(avatar, { opacity: 0, clearProps: "transform" });
  gsap.set(avatarWrap, { maxHeight: 0 });

  if (badge) gsap.set(badge, { opacity: 0, y: -32 });

  // ---------- ScrollTrigger build (after intro) ----------
  const buildScroll = () => {
    ScrollTrigger.getAll().forEach((t) => t.kill());

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: "#panel-1",
        start: "top top",
        end: "+=160%",
        scrub: 1,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onLeave: () => tl.progress(1),
      },
    });

    // ✅ Push OFFSCREEN the OUTER wrappers (keeps inner math irrelevant)
    if (bubbleNodes.length) {
      tl.to(
        bubbleNodes.map((b) => b.wrap),
        {
          y: -160,
          x: (i) => (i % 2 ? 60 : -60),
          rotate: (i) => (i % 2 ? 10 : -10),
          opacity: 0,
          stagger: 0.03,
          ease: "power2.in",
          duration: 0.35,
        },
        0.10
      );
    }

    tl.to(stack, { scale: 0.32, x: 0, y: 0, ease: "none", duration: 1.0 }, 0);

    const peakH  = Math.min(window.innerHeight * 0.92, 860);
    const finalH = Math.min(window.innerHeight * 0.75, 820);

    tl.to(avatarWrap, { maxHeight: peakH,  ease: "none", duration: 0.62 }, 0.18);
    tl.to(avatar,     { opacity: 1,       ease: "none", duration: 0.20 }, 0.62);
    tl.to(avatarWrap, { maxHeight: finalH, ease: "none", duration: 0.35 }, 0.40);

    if (badge) {
      tl.to(badge, { opacity: 1, y: 0, ease: "power2.out", duration: 0.35 }, 0.38);
    }

    ScrollTrigger.refresh();
  };

  // ---------- INTRO ----------
  const ready = document.fonts?.ready ? document.fonts.ready : Promise.resolve();
  const intro = gsap.timeline();

  if (pageFade) {
    intro.to(pageFade, { opacity: 0, duration: 1.2, ease: "power2.out" }, 0)
         .set(pageFade, { display: "none" });
  }

  intro.to(brand, { opacity: 1, y: 0, duration: 0.8, ease: "power2.out" }, 0.20);
  intro.to(affil, { opacity: 1, y: 0, duration: 1.0, ease: "power2.out" }, 0.84);

  if (bubblesEl) {
    intro.to(bubblesEl, { opacity: 1, y: 0, duration: 1.2, ease: "power2.out" }, 1.4);
  }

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
    unlockScrollHard();
  }, ">");

  ready.then(() => {
    intro.add(buildScroll, ">");
  });
}

