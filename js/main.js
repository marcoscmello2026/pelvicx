/**
 * PelvicX · Landing page + interações globais
 */
import { applyPreferences, hydrateIcons, initGlobalUI, initAchievementToasts } from "./ui.js";
import { getPreferences } from "./storage.js";
import { initCheckoutButtons } from "./payments.js";
import { icon } from "./icons.js";

let header = null;
let mobileMenu = null;
let menuToggle = null;

function initHeader() {
  header = document.querySelector("[data-site-header]");
  mobileMenu = document.querySelector("[data-mobile-menu]");
  menuToggle = document.querySelector("[data-menu-toggle]");
  if (!header) return;

  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (!menuToggle || !mobileMenu) return;

  const setMenu = (open) => {
    header.classList.toggle("is-open", open);
    mobileMenu.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    menuToggle.innerHTML = icon(open ? "x" : "menu", 20);
    if (open) document.body.classList.add("no-scroll");
    else document.body.classList.remove("no-scroll");
  };

  menuToggle.addEventListener("click", () => {
    setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobileMenu.classList.contains("is-open")) {
      setMenu(false);
      menuToggle.focus();
    }
  });

  mobileMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 1100 && mobileMenu.classList.contains("is-open")) {
      setMenu(false);
    }
  });
}

function initReveals() {
  const nodes = document.querySelectorAll(".reveal");
  if (!nodes.length) return;

  if (
    !("IntersectionObserver" in window) ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    nodes.forEach((node) => node.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
  );

  nodes.forEach((node) => observer.observe(node));
}

function initAccordions() {
  document.querySelectorAll("[data-accordion]").forEach((accordion) => {
    const items = [...accordion.querySelectorAll(".accordion__item")];
    items.forEach((item, index) => {
      const trigger = item.querySelector(".accordion__trigger");
      const panel = item.querySelector(".accordion__panel");
      if (!trigger || !panel) return;
      const panelId = `accordion-panel-${index}-${Math.random().toString(36).slice(2, 6)}`;
      panel.id = panelId;
      panel.setAttribute("role", "region");
      trigger.setAttribute("aria-controls", panelId);
      trigger.addEventListener("click", () => {
        const isOpen = item.classList.contains("is-open");
        items.forEach((other) => {
          other.classList.remove("is-open");
          other.querySelector(".accordion__trigger")?.setAttribute("aria-expanded", "false");
        });
        if (!isOpen) {
          item.classList.add("is-open");
          trigger.setAttribute("aria-expanded", "true");
        }
      });
    });
  });
}

function initPreviewTabs() {
  const tabs = [...document.querySelectorAll("[data-preview-tab]")];
  const panes = [...document.querySelectorAll("[data-preview-pane]")];
  if (!tabs.length || !panes.length) return;

  const activate = (name, focus = false) => {
    tabs.forEach((tab) => {
      const active = tab.dataset.previewTab === name;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    });
    panes.forEach((pane) => {
      const active = pane.dataset.previewPane === name;
      pane.classList.toggle("is-active", active);
      pane.hidden = !active;
    });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activate(tab.dataset.previewTab));
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      let next = index;
      if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      activate(tabs[next].dataset.previewTab, true);
    });
  });
}

function initRhythmDemo() {
  const circle = document.querySelector("[data-rhythm-circle]");
  const stateLabel = document.querySelector("[data-rhythm-state]");
  const timeLabel = document.querySelector("[data-rhythm-time]");
  const caption = document.querySelector("[data-rhythm-caption]");
  const toggle = document.querySelector("[data-rhythm-toggle]");
  const label = document.querySelector("[data-rhythm-label]");
  const iconSlot = document.querySelector("[data-rhythm-icon]");
  if (!circle || !toggle) return;

  const phases = [
    { name: "Inspire", className: "", caption: "Inspire sem forçar. O ar entra em um volume confortável.", seconds: 4 },
    { name: "Contraia suavemente", className: "is-contract", caption: "Uma referência leve de contração. Sem prender a respiração.", seconds: 4 },
    { name: "Relaxe", className: "is-relax", caption: "Solte por completo. O relaxamento também faz parte do aprendizado.", seconds: 4 }
  ];

  let phaseIndex = 0;
  let remaining = phases[0].seconds;
  let timer = null;
  let running = false;

  const setButton = (mode) => {
    if (mode === "running") {
      label.textContent = "Pausar";
      iconSlot.innerHTML = icon("pause", 17);
    } else if (mode === "paused") {
      label.textContent = "Continuar";
      iconSlot.innerHTML = icon("play", 17);
    } else if (mode === "finished") {
      label.textContent = "Repetir ritmo";
      iconSlot.innerHTML = icon("restart", 17);
    } else {
      label.textContent = "Experimentar ritmo";
      iconSlot.innerHTML = icon("play", 17);
    }
  };

  const render = () => {
    const phase = phases[phaseIndex];
    stateLabel.textContent = phase.name;
    timeLabel.textContent = String(remaining).padStart(2, "0");
    circle.classList.remove("is-contract", "is-relax");
    if (phase.className) circle.classList.add(phase.className);
    caption.textContent = phase.caption;
  };

  const stopTimer = () => {
    window.clearInterval(timer);
    timer = null;
  };

  const finish = () => {
    stopTimer();
    running = false;
    phaseIndex = 0;
    remaining = phases[0].seconds;
    circle.classList.remove("is-contract", "is-relax");
    stateLabel.textContent = "Pronto";
    timeLabel.textContent = "04";
    caption.textContent = "Uma amostra visual do ritmo. Não é uma sessão de treinamento nem uma prescrição.";
    setButton("finished");
  };

  const tick = () => {
    remaining -= 1;
    if (remaining > 0) {
      render();
      return;
    }
    phaseIndex += 1;
    if (phaseIndex >= phases.length) {
      finish();
      return;
    }
    remaining = phases[phaseIndex].seconds;
    render();
  };

  const start = () => {
    running = true;
    setButton("running");
    render();
    stopTimer();
    timer = window.setInterval(tick, 1000);
  };

  toggle.addEventListener("click", () => {
    if (!running) {
      if (label.textContent === "Repetir ritmo") {
        phaseIndex = 0;
        remaining = phases[0].seconds;
      }
      start();
      return;
    }
    stopTimer();
    running = false;
    setButton("paused");
  });

  render();
  setButton("idle");

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && running) {
      stopTimer();
      running = false;
      setButton("paused");
    }
  });
}

function initAnchorOffset() {
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const id = link.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", id);
    });
  });
}

function init() {
  hydrateIcons();
  initGlobalUI();
  initHeader();
  initReveals();
  initAccordions();
  initPreviewTabs();
  initRhythmDemo();
  initAnchorOffset();
  initCheckoutButtons();
  initAchievementToasts();
  applyPreferences(getPreferences());
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
