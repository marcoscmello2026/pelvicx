/**
 * PelvicX · Interface helpers
 * Toasts, modais acessíveis, estados de botão e preferências globais.
 */
import { escapeHTML, brl } from "./config.js";
import { icon } from "./icons.js";

let toastStack = null;
let activeModal = null;

export function ensureToastStack() {
  if (toastStack && document.body.contains(toastStack)) return toastStack;
  toastStack = document.createElement("div");
  toastStack.className = "toast-stack";
  toastStack.setAttribute("aria-live", "polite");
  toastStack.setAttribute("aria-atomic", "false");
  document.body.appendChild(toastStack);
  return toastStack;
}

export function toast({
  title = "Tudo certo",
  message = "",
  iconName = "checkCircle",
  duration = 4200
} = {}) {
  const stack = ensureToastStack();
  const node = document.createElement("div");
  node.className = "toast";
  node.setAttribute("role", "status");
  node.innerHTML = `
    <span class="toast__icon">${icon(iconName, 18)}</span>
    <div>
      <strong>${escapeHTML(title)}</strong>
      ${message ? `<p>${escapeHTML(message)}</p>` : ""}
    </div>
    <button type="button" class="icon-button" aria-label="Fechar aviso" style="width:30px;height:30px;margin-left:auto;border:0;background:transparent">
      ${icon("x", 15)}
    </button>
  `;
  const close = () => {
    if (!node.isConnected) return;
    node.classList.add("is-leaving");
    window.setTimeout(() => node.remove(), 230);
  };
  node.querySelector("button").addEventListener("click", close);
  stack.appendChild(node);
  if (duration > 0) window.setTimeout(close, duration);
  return close;
}

export function initAchievementToasts() {
  document.addEventListener("pelvicx:achievement", (event) => {
    const achievement = event.detail;
    if (!achievement?.title) return;
    toast({
      title: "Nova conquista",
      message: achievement.title,
      iconName: achievement.icon || "award",
      duration: 4800
    });
  });
}

export function setButtonLoading(button, isLoading) {
  if (!button) return;
  button.classList.toggle("is-loading", Boolean(isLoading));
  if (isLoading) {
    button.setAttribute("aria-busy", "true");
    button.disabled = true;
  } else {
    button.removeAttribute("aria-busy");
    button.disabled = false;
  }
}

export function openModal({
  title = "",
  subtitle = "",
  content = "",
  footer = "",
  size = "520",
  onClose = null,
  className = ""
} = {}) {
  if (activeModal) activeModal.close();

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <div class="modal ${className}" role="dialog" aria-modal="true" aria-labelledby="modal-title" style="max-width:${size}px">
      <div class="modal__body">
        <div class="modal__head">
          <div>
            <h2 class="modal__title" id="modal-title">${escapeHTML(title)}</h2>
            ${subtitle ? `<p class="modal__sub">${escapeHTML(subtitle)}</p>` : ""}
          </div>
          <button type="button" class="modal__close" data-modal-close aria-label="Fechar">${icon("x", 18)}</button>
        </div>
        <div class="modal__content">${content}</div>
        ${footer ? `<div class="modal__footer">${footer}</div>` : ""}
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);
  document.body.classList.add("no-scroll");
  const previousFocus = document.activeElement;
  const modal = backdrop.querySelector(".modal");
  const focusableSelector =
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const handleKeydown = (event) => {
    if (event.key === "Escape") {
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const nodes = [...modal.querySelectorAll(focusableSelector)].filter(
      (node) => node.offsetParent !== null
    );
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const close = () => {
    if (!backdrop.isConnected) return;
    backdrop.classList.remove("is-open");
    document.removeEventListener("keydown", handleKeydown);
    document.body.classList.remove("no-scroll");
    window.setTimeout(() => backdrop.remove(), 270);
    activeModal = null;
    if (typeof onClose === "function") onClose();
    if (previousFocus instanceof HTMLElement) previousFocus.focus();
  };

  const onBackdrop = (event) => {
    if (event.target === backdrop) close();
  };

  backdrop.addEventListener("click", onBackdrop);
  backdrop.querySelector("[data-modal-close]").addEventListener("click", close);
  document.addEventListener("keydown", handleKeydown);

  activeModal = {
    close,
    backdrop,
    modal,
    setContent(html) {
      backdrop.querySelector(".modal__content").innerHTML = html;
    },
    setFooter(html) {
      const existing = backdrop.querySelector(".modal__footer");
      if (existing) existing.innerHTML = html;
    }
  };

  requestAnimationFrame(() => {
    backdrop.classList.add("is-open");
    const firstFocusable = modal.querySelector(focusableSelector);
    if (firstFocusable) firstFocusable.focus();
  });

  return activeModal;
}

export function closeActiveModal() {
  activeModal?.close();
}

export function confirmDialog({
  title = "Confirmar ação",
  message = "",
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  danger = false
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
      modal.close();
    };
    const modal = openModal({
      title,
      content: `<p class="text-muted" style="font-size:.9375rem;line-height:1.7">${escapeHTML(message)}</p>`,
      footer: `
        <button type="button" class="btn btn--secondary" data-cancel>${escapeHTML(cancelLabel)}</button>
        <button type="button" class="btn ${danger ? "btn--danger" : "btn--primary"}" data-confirm>${escapeHTML(confirmLabel)}</button>
      `,
      onClose: () => {
        if (!settled) {
          settled = true;
          resolve(false);
        }
      }
    });
    modal.modal.querySelector("[data-cancel]").addEventListener("click", () => finish(false));
    modal.modal.querySelector("[data-confirm]").addEventListener("click", () => finish(true));
  });
}

export function applyPreferences(prefs = {}) {
  const root = document.documentElement;
  const systemReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  root.dataset.reducedMotion = String(Boolean(prefs.reducedMotion || systemReduced));
  root.dataset.textSize = prefs.textSize === "large" ? "large" : "normal";
}

export function setYear() {
  document.querySelectorAll("[data-current-year]").forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });
}

export function hydrateIcons(root = document) {
  root.querySelectorAll("[data-icon]").forEach((node) => {
    const name = node.getAttribute("data-icon");
    const size = Number(node.getAttribute("data-icon-size") || 20);
    const extra = node.getAttribute("data-icon-class") || "";
    node.innerHTML = icon(name, size, extra);
    node.setAttribute("aria-hidden", "true");
  });
}

export function initPageLoader() {
  const loader = document.querySelector(".page-loader");
  if (!loader) return;
  window.addEventListener(
    "load",
    () => {
      window.setTimeout(() => loader.classList.add("is-done"), 220);
    },
    { once: true }
  );
  window.setTimeout(() => loader.classList.add("is-done"), 1600);
}

export function initGlobalUI() {
  initPageLoader();
  setYear();
  document.querySelectorAll("[data-back]").forEach((node) => {
    node.addEventListener("click", (event) => {
      if (window.history.length > 1) {
        event.preventDefault();
        window.history.back();
      }
    });
  });
}

export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

export function formatPriceLabel(cents, fallback = "") {
  return cents ? brl(cents) : fallback;
}

export function emptyState({ iconName = "circleDot", title, message, action = "" }) {
  return `
    <div class="empty-state">
      <div class="empty-state__icon">${icon(iconName, 24)}</div>
      <h4>${escapeHTML(title)}</h4>
      <p>${escapeHTML(message)}</p>
      ${action || ""}
    </div>
  `;
}

export function assetPath(path) {
  return new URL(path, document.baseURI).href;
}

export function safeExternalLink(href, label) {
  return `<a href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>`;
}
