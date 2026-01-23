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

  const stack  = document.getElementById("hero-stack");
  const avatar = document.getElementById("avatar");
  const affil  = document.getElementById("affil");
  const pageFade = document.getElementById("page-fade");
  const avatarWrap = document.getElementById("avatar-wrap");
  const badge = document.getElementById("hero-badge");

  if (badge) {
    gsap.set(badge, { opacity: 0, y: 48 });
  }

  
  if (!avatarWrap) return;

  if (!stack || !avatar || !affil) return;

  // Make sure start states are applied before triggers measure anything
gsap.set(avatar, { opacity: 0, clearProps: "transform" });
gsap.set(avatarWrap, { maxHeight: 0 });
gsap.set(affil, { opacity: 1, marginTop: "0.6em", clearProps: "transform" });

  // 1) Page fade-in (black overlay disappears)
  const intro = gsap.timeline();

  if (pageFade) {
    intro.to(pageFade, { opacity: 0, duration: 1.2, ease: "power2.out" })
         .set(pageFade, { display: "none" });
  }

  // 2) After fade + fonts are ready, build ScrollTriggers
  const buildScroll = () => {
    ScrollTrigger.getAll().forEach(t => t.kill()); // safety if hot reload

const tl = gsap.timeline({
  scrollTrigger: {
    trigger: "#panel-1",
    start: "top top",
    end: "+=160%",
    scrub: 1,
    pin: true,
    anticipatePin: 1,
    invalidateOnRefresh: true,

    onLeave: () => {
      // lock to the end state when we move into Bio
      tl.progress(1);
    },
    onEnterBack: () => {
      // when scrolling back up, let scrubbing work normally
      // (nothing needed, but this keeps intent clear)
    }
      },
    });

    // Dock the stack (tweak final scale)
    tl.to(stack, { scale: 0.32, x: 0, y: 0, ease: "none", duration: 1.0 }, 0);

    // Avatar enters later from a small gap (half-line), fades + grows in
// Avatar: grow while invisible, then fade in exactly as it starts shrinking

const peakH  = Math.min(window.innerHeight * 0.92, 860);
const finalH = Math.min(window.innerHeight * 0.75, 820);

tl.to(avatarWrap, { maxHeight: peakH, ease: "none", duration: 0.62 }, 0.18);
tl.to(avatar,     { opacity: 1, ease: "none", duration: 0.20 }, 0.62);
tl.to(avatarWrap, { maxHeight: finalH, ease: "none", duration: 0.35 }, 0.40);

if (badge) {
  tl.to(
    badge,
    {
      opacity: 1,
      y: 0,
    ease: "none",
      duration: 0.35
    },
    0.38   // timing — aligns nicely with avatar reveal
  );
}



    ScrollTrigger.refresh();
  };

  // Wait for fonts (prevents “only appears after scrolling” issues)
  const ready = document.fonts?.ready ? document.fonts.ready : Promise.resolve();

  ready.then(() => {
    // Build triggers after the fade-in completes
    intro.call(buildScroll);
  });
}

