import { animate, hover, inView, press, scroll, spring, stagger } from "motion";

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const supportsFineHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

const SPRING_REVEAL = { type: spring, stiffness: 220, damping: 24, mass: 0.9 };
const SPRING_TACTILE = { type: spring, stiffness: 380, damping: 26 };

function clearInlineTransform(target) {
  if (target instanceof HTMLElement) {
    target.style.transform = "";
    target.style.willChange = "auto";
  }
}

function initScrollProgressBar() {
  const bar = document.querySelector(".scroll-progress-bar");
  if (!bar) {
    return;
  }
  bar.style.transformOrigin = "left center";
  scroll(
    animate(bar, { scaleX: [0, 1] }, { ease: "linear" })
  );
}

function initHero3DExperience() {
  const hero = document.querySelector(".hero");
  const heroStage = document.querySelector(".hero-stage");
  const heroBgImg = document.querySelector(".hero-backdrop img");
  const heroPieces = Array.from(
    document.querySelectorAll(".hero-welcome, .hero-logo-card img, .hero-logo-caption")
  );

  if (heroPieces.length > 0) {
    heroPieces.forEach((piece) => {
      if (piece instanceof HTMLElement) {
        piece.style.opacity = "0";
      }
    });

    const entrance = animate(
      heroPieces,
      {
        opacity: [0, 1],
        y: [26, 0],
        rotateX: [16, 0],
        scale: [0.95, 1]
      },
      {
        delay: stagger(0.11, { startDelay: 0.06 }),
        type: spring,
        stiffness: 200,
        damping: 22
      }
    );

    entrance.finished.then(() => {
      heroPieces.forEach(clearInlineTransform);
    });
  }

  if (hero instanceof HTMLElement && heroBgImg instanceof HTMLElement) {
    scroll(
      animate(heroBgImg, {
        y: [0, 56],
        scale: [1.03, 1.12]
      }),
      {
        target: hero,
        offset: ["start start", "end start"]
      }
    );
  }

  if (hero instanceof HTMLElement && heroStage instanceof HTMLElement) {
    scroll(
      animate(heroStage, {
        y: [0, -34],
        opacity: [1, 0.38]
      }),
      {
        target: hero,
        offset: ["start start", "end start"]
      }
    );
  }

  if (hero instanceof HTMLElement && supportsFineHover) {
    let targetRx = 0;
    let targetRy = 0;
    let currentRx = 0;
    let currentRy = 0;
    let rafId = 0;
    let isHovered = false;

    const tick = () => {
      currentRx += (targetRx - currentRx) * 0.11;
      currentRy += (targetRy - currentRy) * 0.11;

      hero.style.setProperty("--hero-rx", `${currentRx.toFixed(3)}deg`);
      hero.style.setProperty("--hero-ry", `${currentRy.toFixed(3)}deg`);
      hero.style.setProperty("--hero-bg-x", `${(-currentRy * 2.2).toFixed(2)}px`);
      hero.style.setProperty("--hero-bg-y", `${(currentRx * 1.8).toFixed(2)}px`);

      const stillMoving =
        isHovered || Math.abs(targetRx - currentRx) > 0.02 || Math.abs(targetRy - currentRy) > 0.02;

      if (stillMoving) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        hero.style.setProperty("--hero-rx", "0deg");
        hero.style.setProperty("--hero-ry", "0deg");
        hero.style.setProperty("--hero-bg-x", "0px");
        hero.style.setProperty("--hero-bg-y", "0px");
        rafId = 0;
      }
    };

    const startTick = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    hero.addEventListener("pointerenter", () => {
      isHovered = true;
      startTick();
    });

    hero.addEventListener("pointermove", (event) => {
      const rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) {
        return;
      }
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      targetRy = nx * 9;
      targetRx = -ny * 7;
      isHovered = true;
      startTick();
    });

    hero.addEventListener("pointerleave", () => {
      isHovered = false;
      targetRx = 0;
      targetRy = 0;
      startTick();
    });
  }
}

function attach3DTiltCard(card) {
  if (!(card instanceof HTMLElement)) {
    return;
  }

  card.dataset.tiltCard = "true";

  if (!supportsFineHover) {
    return;
  }

  let targetRx = 0;
  let targetRy = 0;
  let currentRx = 0;
  let currentRy = 0;
  let targetGx = 50;
  let targetGy = 50;
  let currentGx = 50;
  let currentGy = 50;
  let targetAlpha = 0;
  let currentAlpha = 0;
  let rafId = 0;
  let active = false;

  const isFeaturedBento = card.classList.contains("bento-featured");
  const maxTilt = isFeaturedBento ? 5.5 : 8.5;

  const update = () => {
    currentRx += (targetRx - currentRx) * 0.14;
    currentRy += (targetRy - currentRy) * 0.14;
    currentGx += (targetGx - currentGx) * 0.16;
    currentGy += (targetGy - currentGy) * 0.16;
    currentAlpha += (targetAlpha - currentAlpha) * 0.14;

    card.style.setProperty("--rx", `${currentRx.toFixed(3)}deg`);
    card.style.setProperty("--ry", `${currentRy.toFixed(3)}deg`);
    card.style.setProperty("--gx", `${currentGx.toFixed(1)}%`);
    card.style.setProperty("--gy", `${currentGy.toFixed(1)}%`);
    card.style.setProperty("--g-alpha", currentAlpha.toFixed(3));

    const moving =
      active ||
      Math.abs(targetRx - currentRx) > 0.02 ||
      Math.abs(targetRy - currentRy) > 0.02 ||
      Math.abs(targetAlpha - currentAlpha) > 0.005;

    if (moving) {
      rafId = window.requestAnimationFrame(update);
    } else {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
      card.style.setProperty("--g-alpha", "0");
      card.classList.remove("is-tilting");
      rafId = 0;
    }
  };

  const ensureLoop = () => {
    if (!rafId) {
      rafId = window.requestAnimationFrame(update);
    }
  };

  card.addEventListener("pointerenter", () => {
    active = true;
    targetAlpha = 1;
    card.classList.add("is-tilting");
    ensureLoop();
  });

  card.addEventListener("pointermove", (event) => {
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    targetRy = (px - 0.5) * (maxTilt * 2);
    targetRx = -(py - 0.5) * (maxTilt * 1.7);
    targetGx = Math.max(0, Math.min(100, px * 100));
    targetGy = Math.max(0, Math.min(100, py * 100));
    active = true;
    targetAlpha = 1;
    ensureLoop();
  });

  card.addEventListener("pointerleave", () => {
    active = false;
    targetRx = 0;
    targetRy = 0;
    targetAlpha = 0;
    ensureLoop();
  });
}

function init3DTiltCards() {
  const tiltSelector = [
    ".hero-content",
    ".quick-item",
    ".bento-card",
    ".doctor-card",
    ".journey-card",
    ".about-logo-frame",
    ".about-pillars li",
    ".location-card",
    ".location-map-card"
  ].join(", ");

  document.querySelectorAll(tiltSelector).forEach(attach3DTiltCard);
}

function revealElements(targets, options = {}) {
  const list = (Array.isArray(targets) ? targets : [targets]).filter(
    (el) => el instanceof HTMLElement && !el.hidden
  );
  if (list.length === 0) {
    return;
  }

  const {
    y = 26,
    rotateX = 8,
    scale = 0.97,
    delayStep = 0.075
  } = options;

  list.forEach((el) => {
    el.style.opacity = "0";
    el.style.willChange = "transform, opacity";
  });

  const animation = animate(
    list,
    {
      opacity: [0, 1],
      y: [y, 0],
      rotateX: [rotateX, 0],
      scale: [scale, 1]
    },
    {
      ...SPRING_REVEAL,
      delay: list.length > 1 ? stagger(delayStep) : 0
    }
  );

  animation.finished.then(() => {
    list.forEach(clearInlineTransform);
  });
}

function observeReveal(container, getTargets, options = {}) {
  if (!(container instanceof HTMLElement)) {
    return;
  }

  let hasTriggered = false;
  const run = () => {
    if (hasTriggered) {
      return;
    }
    hasTriggered = true;
    const targets = getTargets();
    revealElements(targets, options);
  };

  const rect = container.getBoundingClientRect();
  if (rect.top < window.innerHeight * 0.94) {
    run();
    return;
  }

  const initialTargets = getTargets().filter((el) => el instanceof HTMLElement && !el.hidden);
  initialTargets.forEach((el) => {
    el.style.opacity = "0";
  });

  const stop = inView(
    container,
    () => {
      run();
      stop();
    },
    { amount: 0.08 }
  );
}

function initScrollReveals() {
  document.querySelectorAll(".section-header").forEach((header) => {
    observeReveal(header, () => [header], { y: 20, rotateX: 5, scale: 0.99 });
  });

  observeReveal(
    document.querySelector(".hero-content"),
    () => [document.querySelector(".hero-content")],
    { y: 24, rotateX: 7, scale: 0.98 }
  );

  observeReveal(
    document.querySelector(".quick-strip"),
    () => Array.from(document.querySelectorAll(".quick-strip .quick-item")),
    { y: 28, rotateX: 11, scale: 0.96, delayStep: 0.08 }
  );

  observeReveal(
    document.querySelector(".bento-grid"),
    () => Array.from(document.querySelectorAll(".bento-grid .bento-card")),
    { y: 30, rotateX: 10, scale: 0.96, delayStep: 0.08 }
  );

  observeReveal(
    document.querySelector(".service-grid"),
    () => Array.from(document.querySelectorAll(".service-grid .service-card")).filter((el) => !el.hidden),
    { y: 20, rotateX: 8, scale: 0.97, delayStep: 0.03 }
  );

  observeReveal(
    document.querySelector(".doctor-grid"),
    () => Array.from(document.querySelectorAll(".doctor-grid .doctor-card")).filter((el) => !el.hidden),
    { y: 28, rotateX: 10, scale: 0.96, delayStep: 0.08 }
  );

  observeReveal(
    document.querySelector(".journey-grid"),
    () => Array.from(document.querySelectorAll(".journey-grid .journey-card")),
    { y: 26, rotateX: 9, scale: 0.97, delayStep: 0.09 }
  );

  observeReveal(
    document.querySelector(".about-grid"),
    () => [
      document.querySelector(".about-logo-frame"),
      document.querySelector(".about-copy")
    ],
    { y: 26, rotateX: 8, scale: 0.97, delayStep: 0.12 }
  );

  observeReveal(
    document.querySelector(".about-pillars"),
    () => Array.from(document.querySelectorAll(".about-pillars li")),
    { y: 22, rotateX: 10, scale: 0.97, delayStep: 0.09 }
  );

  observeReveal(
    document.querySelector(".location-grid"),
    () => Array.from(document.querySelectorAll(".location-grid > *")),
    { y: 26, rotateX: 8, scale: 0.97, delayStep: 0.12 }
  );

  observeReveal(
    document.querySelector(".appointment-content"),
    () => [document.querySelector(".appointment-content")],
    { y: 24, rotateX: 6, scale: 0.98 }
  );
}

function initTactileControls() {
  if (!supportsFineHover) {
    return;
  }

  hover(
    ".btn, .filter-chip, .quick-ask-toggle, .care-search button",
    (element) => {
      animate(element, { y: -2, scale: 1.03 }, SPRING_TACTILE);
      return () => {
        const settle = animate(element, { y: 0, scale: 1 }, SPRING_TACTILE);
        settle.finished.then(() => clearInlineTransform(element));
      };
    }
  );

  press(
    ".btn, .filter-chip, .quick-ask-toggle, .care-search button, #primary-navigation a",
    (element) => {
      animate(element, { scale: 0.96, y: 1 }, { duration: 0.1 });
      return () => {
        const release = animate(element, { scale: 1, y: 0 }, SPRING_TACTILE);
        release.finished.then(() => clearInlineTransform(element));
      };
    }
  );
}

function initOverlay3DPopups() {
  const modal = document.querySelector("#appointment-modal");
  const modalDialog = document.querySelector("#appointment-modal .modal-dialog");

  if (modal instanceof HTMLElement && modalDialog instanceof HTMLElement) {
    const observer = new MutationObserver(() => {
      if (!modal.hidden) {
        const pop = animate(
          modalDialog,
          {
            opacity: [0, 1],
            y: [28, 0],
            scale: [0.91, 1],
            rotateX: [10, 0]
          },
          { type: spring, stiffness: 280, damping: 24 }
        );
        pop.finished.then(() => clearInlineTransform(modalDialog));
      }
    });
    observer.observe(modal, { attributes: true, attributeFilter: ["hidden"] });
  }

  const quickAskPanel = document.querySelector("#quick-ask-panel");
  if (quickAskPanel instanceof HTMLElement) {
    const observer = new MutationObserver(() => {
      if (!quickAskPanel.hidden) {
        const pop = animate(
          quickAskPanel,
          {
            opacity: [0, 1],
            y: [20, 0],
            scale: [0.92, 1],
            rotateX: [8, 0]
          },
          { type: spring, stiffness: 300, damping: 25 }
        );
        pop.finished.then(() => clearInlineTransform(quickAskPanel));
      }
    });
    observer.observe(quickAskPanel, { attributes: true, attributeFilter: ["hidden"] });
  }
}

if (!prefersReducedMotion) {
  document.documentElement.classList.add("motion-3d-enabled");
  initScrollProgressBar();
  initHero3DExperience();
  init3DTiltCards();
  initScrollReveals();
  initTactileControls();
  initOverlay3DPopups();
}
