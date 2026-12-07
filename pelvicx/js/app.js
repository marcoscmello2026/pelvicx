/**
 * PelvicX · Shell do aplicativo + roteamento em hash
 */
import {
  ACCESS_LABELS,
  formatDateBR,
  getInitials,
  firstName,
  escapeHTML
} from "./config.js";
import { icon } from "./icons.js";
import {
  applyPreferences,
  hydrateIcons,
  initAchievementToasts,
  initGlobalUI,
  toast
} from "./ui.js";
import {
  getUser,
  hasUser,
  getAccess,
  getPlanInfo,
  isDemo,
  isSignedOut,
  touchAccess,
  getPreferences,
  getQuizSession
} from "./storage.js";
import { renderDashboard } from "./dashboard.js";
import { renderTrainer } from "./trainer.js";
import { renderJourney } from "./journey.js";
import { renderAcademy, renderArticle } from "./academy.js";
import { renderProgress } from "./progress.js";
import { renderProfile } from "./profile.js";

const appView = document.querySelector("#app-view");
const pageTitle = document.querySelector("[data-page-title]");
const pageKicker = document.querySelector("[data-page-kicker]");
const topbarAvatar = document.querySelector("[data-topbar-avatar]");
const sidebarAvatar = document.querySelector("[data-sidebar-avatar]");
const sidebarName = document.querySelector("[data-sidebar-name]");
const sidebarEmail = document.querySelector("[data-sidebar-email]");
const accessPill = document.querySelector("[data-access-pill]");
const sidebarPlan = document.querySelector("[data-sidebar-plan]");
const appDate = document.querySelector("[data-app-date]");
const demoBadge = document.querySelector("[data-demo-badge]");

const state = {
  data: null,
  ctx: null,
  route: null,
  lastSection: "inicio",
  rendered: false
};

function parseRoute() {
  const raw = decodeURIComponent(window.location.hash.replace(/^#\/?/, "")) || "inicio";
  const parts = raw.split("/").filter(Boolean);
  const section = parts[0] || "inicio";
  if (section === "aprender") {
    if (parts[1] === "artigo" && parts[2]) {
      return { section, tab: "biblioteca", articleId: parts[2], path: raw };
    }
    return { section, tab: parts[1] === "biblioteca" ? "biblioteca" : "jornada", path: raw };
  }
  if (section === "treinar") {
    return { section, sessionId: parts[1] === "sessao" ? parts[2] : null, path: raw };
  }
  return { section, path: raw };
}

function formatTopDate() {
  if (!appDate) return;
  const text = new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short"
  })
    .format(new Date())
    .replace(".", "");
  appDate.textContent = text.charAt(0).toUpperCase() + text.slice(1);
}

function refreshShell() {
  const user = getUser();
  const access = getAccess();
  const planInfo = getPlanInfo();
  const freshUser = user || { name: "Visitante", email: "" };

  const initials = getInitials(freshUser.name || "PX");
  [topbarAvatar, sidebarAvatar].forEach((node) => {
    if (node) node.textContent = initials;
  });
  if (sidebarName) sidebarName.textContent = firstName(freshUser.name) || "Seu perfil";
  if (sidebarEmail) sidebarEmail.textContent = isDemo() ? "Perfil de demonstração" : freshUser.email || "Conta demonstrativa";
  if (demoBadge) demoBadge.hidden = !isDemo();

  if (accessPill) {
    accessPill.classList.remove("is-inactive", "is-trial");
    if (!access.active) {
      accessPill.classList.add("is-inactive");
      accessPill.innerHTML = `<span class="dot"></span> Sem acesso ativo`;
    } else if (access.tier === "report") {
      accessPill.classList.add("is-trial");
      accessPill.innerHTML = `<span class="dot"></span> Experiência · ${access.daysLeft} dia${access.daysLeft === 1 ? "" : "s"}`;
    } else {
      accessPill.innerHTML = `<span class="dot"></span> ${ACCESS_LABELS[access.tier] || "Acesso ativo"}`;
    }
  }

  if (sidebarPlan) {
    if (access.active) {
      const started = planInfo.startedAt ? new Date(planInfo.startedAt) : new Date();
      const expires = new Date(access.expiresAt);
      const total = Math.max(1, expires.getTime() - started.getTime());
      const elapsed = Math.min(100, Math.max(4, ((Date.now() - started.getTime()) / total) * 100));
      sidebarPlan.innerHTML = `
        <div class="sidebar-plan__head">
          <span class="sidebar-plan__label">${access.tier === "report" ? "Experiência" : "Plano atual"}</span>
          <span class="badge badge--success" style="font-size:.46rem;padding:3px 5px"><span class="dot"></span> ativo</span>
        </div>
        <strong class="sidebar-plan__name">${escapeHTML(ACCESS_LABELS[access.tier] || "Acesso ativo")}</strong>
        <span class="sidebar-plan__meta">Até ${formatDateBR(access.expiresAt, { year: "numeric" })}</span>
        <div class="progress progress--thin"><div class="progress__bar" style="width:${elapsed}%"></div></div>
        <a class="sidebar-plan__link" href="planos.html">${access.tier === "report" ? "Continuar com um plano" : "Ver planos"} ${icon("chevronRight", 12)}</a>
      `;
    } else {
      sidebarPlan.innerHTML = `
        <div class="sidebar-plan__head">
          <span class="sidebar-plan__label">Acesso</span>
          <span class="badge" style="font-size:.46rem;padding:3px 5px">inativo</span>
        </div>
        <strong class="sidebar-plan__name">Sem plano ativo</strong>
        <span class="sidebar-plan__meta">Escolha um plano para continuar.</span>
        <a class="sidebar-plan__link" href="planos.html">Conhecer os planos ${icon("chevronRight", 12)}</a>
      `;
    }
    hydrateIcons(sidebarPlan);
  }

  formatTopDate();
}

function setActiveNav(section) {
  document.querySelectorAll("[data-nav]").forEach((node) => {
    const active = node.dataset.nav === section;
    node.classList.toggle("is-active", active);
    if (node.closest(".app-nav") || node.closest(".bottom-nav")) {
      if (active) node.setAttribute("aria-current", "page");
      else node.removeAttribute("aria-current");
    }
  });
}

const TITLES = {
  inicio: { title: "Início", kicker: "Seu ciclo de aprendizado" },
  treinar: { title: "Treinar", kicker: "PelvicX Trainer" },
  aprender: { title: "Aprender", kicker: "Jornada e Academy" },
  evolucao: { title: "Evolução", kicker: "Seus hábitos e atividades" },
  perfil: { title: "Perfil", kicker: "Conta e preferências" }
};

function updateDocumentTitle(route) {
  const base = TITLES[route.section] || TITLES.inicio;
  let label = base.title;
  if (route.section === "aprender" && route.articleId) label = "Academy";
  document.title = `${label} — PelvicX`;
  if (pageTitle) pageTitle.textContent = label;
  if (pageKicker) {
    pageKicker.textContent =
      route.section === "aprender" && route.articleId
        ? "Biblioteca educativa"
        : route.section === "aprender" && route.tab === "biblioteca"
          ? "PelvicX Academy"
          : base.kicker;
  }
}

function currentContext() {
  const user = getUser();
  return {
    data: state.data,
    user,
    access: getAccess(),
    planInfo: getPlanInfo(),
    safetyFlag: Boolean(getQuizSession()?.safetyFlag),
    safetyIncomplete: Boolean(getQuizSession()?.safetyIncomplete),
    demo: isDemo(),
    navigate(path) {
      const normalized = String(path).replace(/^#?\/?/, "");
      if (window.location.hash === `#/${normalized}`) {
        renderCurrent({ scroll: false });
      } else {
        window.location.hash = `#/${normalized}`;
      }
    },
    refresh({ scroll = false } = {}) {
      refreshShell();
      renderCurrent({ scroll });
    },
    toast
  };
}

function renderError() {
  appView.innerHTML = `
    <div class="access-wall">
      <span class="icon-tile icon-tile--red">${icon("alert", 25)}</span>
      <h2>Não foi possível carregar a plataforma.</h2>
      <p>Os dados educativos não chegaram ao navegador. Verifique sua conexão e tente novamente.</p>
      <div class="access-wall__actions">
        <button class="btn btn--primary" type="button" data-retry-app>Recarregar</button>
        <a class="btn btn--secondary" href="index.html">Voltar ao início</a>
      </div>
    </div>
  `;
  appView.querySelector("[data-retry-app]").addEventListener("click", () => window.location.reload());
}

function renderCurrent({ scroll = true } = {}) {
  if (typeof appView._cleanup === "function") {
    appView._cleanup();
    appView._cleanup = null;
  }
  const route = state.route || parseRoute();
  updateDocumentTitle(route);
  setActiveNav(route.section);
  const ctx = state.ctx;

  try {
    if (route.section === "inicio") {
      renderDashboard(appView, ctx);
    } else if (route.section === "treinar") {
      renderTrainer(appView, ctx, route.sessionId);
    } else if (route.section === "aprender") {
      if (route.articleId) {
        renderArticle(appView, ctx, route.articleId);
      } else if (route.tab === "biblioteca") {
        renderAcademy(appView, ctx);
      } else {
        renderJourney(appView, ctx);
      }
    } else if (route.section === "evolucao") {
      renderProgress(appView, ctx);
    } else if (route.section === "perfil") {
      renderProfile(appView, ctx);
    } else {
      state.route = { section: "inicio", path: "inicio" };
      updateDocumentTitle(state.route);
      setActiveNav("inicio");
      renderDashboard(appView, ctx);
    }
    hydrateIcons(appView);
  } catch (error) {
    console.error(error);
    appView.innerHTML = `
      <div class="access-wall">
        <span class="icon-tile icon-tile--red">${icon("alert", 25)}</span>
        <h2>Algo saiu do esperado.</h2>
        <p>Não foi possível montar esta área agora. Tente voltar ao início.</p>
        <div class="access-wall__actions">
          <button class="btn btn--primary" type="button" data-go-home>Voltar ao início</button>
          <button class="btn btn--secondary" type="button" data-reload>Recarregar</button>
        </div>
      </div>
    `;
    appView.querySelector("[data-go-home]")?.addEventListener("click", () => state.ctx.navigate("inicio"));
    appView.querySelector("[data-reload]")?.addEventListener("click", () => window.location.reload());
  }

  if (scroll) {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  appView.focus({ preventScroll: true });
}

function handleHashChange() {
  state.route = parseRoute();
  renderCurrent({ scroll: true });
}

function installDelegates() {
  document.addEventListener("click", (event) => {
    const nav = event.target.closest("[data-nav]");
    if (!nav) return;
    event.preventDefault();
    const target = nav.dataset.nav;
    if (["inicio", "treinar", "aprender", "evolucao", "perfil"].includes(target)) {
      state.ctx.navigate(target);
    }
  });
}

async function loadJson(path) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(`Falha ao carregar ${path}`);
  return response.json();
}

async function boot() {
  hydrateIcons();
  initGlobalUI();
  initAchievementToasts();
  applyPreferences(getPreferences());

  if (!hasUser() || isSignedOut()) {
    window.location.replace("login.html");
    return;
  }

  touchAccess();
  refreshShell();
  state.ctx = currentContext();

  try {
    const [programs, articles] = await Promise.all([
      loadJson("data/programs.json"),
      loadJson("data/articles.json")
    ]);
    state.data = { programs, articles };
    state.ctx = currentContext();
  } catch (error) {
    console.error(error);
    renderError();
    return;
  }

  state.route = parseRoute();
  if (!window.location.hash) {
    history.replaceState(null, "", "#/inicio");
    state.route = { section: "inicio", path: "inicio" };
  }

  installDelegates();
  window.addEventListener("hashchange", handleHashChange);
  refreshShell();
  renderCurrent({ scroll: false });
  state.rendered = true;

  const params = new URLSearchParams(window.location.search);
  if (params.get("welcome") === "1") {
    history.replaceState(null, "", `${window.location.pathname}#/inicio`);
    const name = firstName(getUser()?.name || "");
    toast({
      title: name ? `Bem-vindo, ${name}.` : "Bem-vindo à PelvicX.",
      message: getAccess().active
        ? "Seu acesso está ativo. Comece pela sessão de hoje."
        : "Sua conta está pronta. Escolha um plano para liberar a plataforma.",
      iconName: "sparkles",
      duration: 5600
    });
  }

  document.addEventListener("pelvicx:payment-success", () => {
    refreshShell();
    renderCurrent({ scroll: false });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
