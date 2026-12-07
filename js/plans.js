/**
 * PelvicX · Planos e oferta de upgrade
 */
import {
  PLANS,
  PLAN_FEATURES,
  brl,
  formatDateBR
} from "./config.js";
import { icon } from "./icons.js";
import {
  applyPreferences,
  hydrateIcons,
  initGlobalUI
} from "./ui.js";
import {
  getAvailableCredit,
  isReportPurchased,
  getAccess,
  getPreferences
} from "./storage.js";
import { initCheckoutButtons } from "./payments.js";

function planPrice(cents) {
  return brl(cents);
}

function renderNotices() {
  const root = document.querySelector("[data-plan-notices]");
  if (!root) return;
  const credit = getAvailableCredit();
  const reportPurchased = isReportPurchased();
  const access = getAccess();
  const blocks = [];

  if (access.active && ["essencial", "evolucao", "performance"].includes(access.tier)) {
    blocks.push(`
      <div class="active-plan-banner">
        <div class="active-plan-banner__copy">
          ${icon("checkCircle", 18)}
          <div>
            <strong>Plano ativo: ${access.tier.charAt(0).toUpperCase() + access.tier.slice(1)}</strong>
            <span>Seu acesso demonstrativo vai até ${formatDateBR(access.expiresAt)}.</span>
          </div>
        </div>
        <a href="app.html">Continuar na plataforma ${icon("arrowRight", 14)}</a>
      </div>
    `);
  } else if (reportPurchased && access.active && access.tier === "report") {
    blocks.push(`
      <div class="active-plan-banner">
        <div class="active-plan-banner__copy">
          ${icon("clock", 18)}
          <div>
            <strong>Sua experiência introdutória está ativa.</strong>
            <span>Ela vai até ${formatDateBR(access.expiresAt)}. Depois, você escolhe se quer continuar.</span>
          </div>
        </div>
        <a href="app.html">Explorar a plataforma ${icon("arrowRight", 14)}</a>
      </div>
    `);
  }

  if (!reportPurchased) {
    blocks.push(`
      <div class="report-upsell">
        <div class="report-upsell__copy">
          <span class="report-upsell__icon">${icon("fileText", 20)}</span>
          <div>
            <strong>Ainda não desbloqueou seu relatório?</strong>
            <p>Ele custa R$ 9,90, é pagamento único e o valor vira crédito em qualquer plano.</p>
          </div>
        </div>
        <div class="report-upsell__actions">
          <span class="report-upsell__price">R$ 9,90</span>
          <button class="btn btn--secondary btn--sm" type="button" data-checkout="report" data-source="planos">Desbloquear relatório</button>
        </div>
      </div>
    `);
  } else if (credit > 0) {
    blocks.push(`
      <div class="plans-credit">
        <div class="plans-credit__copy">
          <span class="icon-tile">${icon("gift", 18)}</span>
          <div>
            <strong>Seu relatório entrou como crédito de ${brl(credit)}.</strong>
            <p>O desconto é aplicado automaticamente no total do plano escolhido.</p>
          </div>
        </div>
        <span class="badge badge--success"><span class="dot"></span> crédito disponível</span>
      </div>
    `);
  }

  root.innerHTML = blocks.join("");
  hydrateIcons(root);
}

function planCard(plan) {
  const credit = getAvailableCredit();
  const access = getAccess();
  const hasPlanAccess = access.active && PLANS.some((item) => item.id === access.tier);
  const isCurrent = hasPlanAccess && access.tier === plan.id;
  const reportPurchased = isReportPurchased();
  const totalDue = Math.max(0, plan.totalCents - credit);
  const equivalent = brl(plan.monthlyCents);

  return `
    <article class="plan-card ${plan.featured ? "plan-card--featured" : ""}">
      ${plan.featured ? `<span class="plan-card__badge">${icon("sparkles", 11)} melhor custo-benefício</span>` : ""}
      <div class="plan-card__head">
        <div class="plan-card__name-row">
          <h2 class="plan-card__name">${plan.name}</h2>
          <span class="plan-card__duration">${plan.durationMonths} meses</span>
        </div>
        <p class="plan-card__tagline">${plan.tagline}</p>
        <div class="plan-card__price-row">
          <div class="plan-card__price"><strong>${planPrice(plan.totalCents)}</strong></div>
          <p class="plan-card__equiv">Equivalente a <strong>${equivalent}/mês</strong> no total do período.</p>
          <p class="plan-card__billing">Pagamento único · sem cobrança mensal</p>
        </div>
        ${credit > 0 ? `
          <div class="plan-card__credit">
            <span>Crédito do relatório</span>
            <strong>− ${brl(credit)}</strong>
          </div>
          <div class="plan-card__due">
            <span>Total adicional após crédito</span>
            <strong>${brl(totalDue)}</strong>
          </div>
        ` : ""}
      </div>
      <div class="plan-card__body">
        <ul class="plan-card__features">
          ${PLAN_FEATURES.map((feature) => `<li>${icon("check", 14)} ${feature}</li>`).join("")}
        </ul>
        ${isCurrent
          ? `<div class="plan-card__current">${icon("checkCircle", 16)} Seu plano atual</div>
             <a class="btn btn--secondary btn--block" href="app.html" style="margin-top:9px">Continuar na plataforma</a>`
          : `<button class="btn ${plan.featured ? "btn--primary" : "btn--secondary"} btn--block" type="button"
               data-checkout="plan" data-plan-id="${plan.id}" data-source="planos">
               ${hasPlanAccess ? `Mudar para ${plan.name}` : `Escolher ${plan.name}`}
               ${icon("arrowRight", 16, "icon--arrow")}
             </button>`
        }
        <p class="plan-card__fine">${reportPurchased && credit > 0 ? "Crédito aplicado automaticamente." : "Acesso completo pelo período escolhido."}</p>
      </div>
    </article>
  `;
}

function renderPlans() {
  const grid = document.querySelector("[data-plan-grid]");
  if (!grid) return;
  grid.innerHTML = PLANS.map(planCard).join("");
  hydrateIcons(grid);
}

function initAccordions() {
  document.querySelectorAll("[data-accordion]").forEach((accordion) => {
    const items = [...accordion.querySelectorAll(".accordion__item")];
    items.forEach((item, index) => {
      const trigger = item.querySelector(".accordion__trigger");
      const panel = item.querySelector(".accordion__panel");
      if (!trigger || !panel) return;
      const panelId = `plan-faq-panel-${index}`;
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

function updateFunnel() {
  const access = getAccess();
  const reportPurchased = isReportPurchased();
  const isPlan = access.active && PLANS.some((plan) => plan.id === access.tier);
  const stateMap = {
    quiz: "done",
    perfil: "done",
    relatorio: reportPurchased ? "done" : "upcoming",
    experiencia: reportPurchased || isPlan ? "done" : "upcoming",
    planos: "active"
  };
  const numbers = { quiz: "1", perfil: "2", relatorio: "3", experiencia: "4", planos: "5" };
  document.querySelectorAll("[data-funnel-step]").forEach((node) => {
    const step = node.dataset.funnelStep;
    const status = stateMap[step] || "upcoming";
    node.classList.toggle("is-done", status === "done");
    node.classList.toggle("is-active", status === "active");
    const marker = node.querySelector("i");
    if (marker) marker.textContent = status === "done" ? "✓" : numbers[step] || "";
  });
}

function renderAll() {
  renderNotices();
  renderPlans();
  updateFunnel();
}

function init() {
  hydrateIcons();
  initGlobalUI();
  applyPreferences(getPreferences());
  initCheckoutButtons();
  initAccordions();
  renderAll();

  document.addEventListener("pelvicx:payment-success", () => {
    window.setTimeout(renderAll, 100);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
