/**
 * PelvicX · Relatório educativo completo
 */
import {
  formatDateBR,
  firstName,
  ACCESS_LABELS,
  SAFETY_NOTICE
} from "./config.js";
import { icon } from "./icons.js";
import {
  applyPreferences,
  hydrateIcons,
  initGlobalUI
} from "./ui.js";
import {
  getEducationalProfile,
  getQuizSession,
  getUser,
  isReportPurchased,
  getPlanInfo,
  getAccess,
  getPreferences
} from "./storage.js";
import { initCheckoutButtons } from "./payments.js";

const FALLBACK_PROFILE = {
  goalKey: "awareness",
  goalLabel: "Consciência corporal",
  familiarityLabel: "Conhecimento inicial",
  availabilityLabel: "10 min/dia",
  contentLabel: "Conteúdo introdutório",
  guidedLabel: "A definir",
  learningLabel: "Um pouco de tudo, com organização",
  summary:
    "Seu perfil reúne preferências de aprendizado e uma orientação introdutória. Ele não representa avaliação clínica."
};

function setText(selector, value) {
  document.querySelectorAll(selector).forEach((node) => {
    node.textContent = value;
  });
}

function renderSafety() {
  const root = document.querySelector("[data-report-safety]");
  if (!root) return;
  const quiz = getQuizSession();
  let variant = "";
  let iconName = "shield";
  let title = "Leia com calma e respeite seus limites.";
  let text = SAFETY_NOTICE;

  if (quiz?.safetyFlag) {
    variant = "safety-card--attention";
    iconName = "alert";
    title = "Sua triagem indicou um ponto de atenção.";
    text =
      "Procure avaliação de um profissional de saúde antes de iniciar exercícios de fortalecimento. Este relatório é educativo e não substitui essa avaliação. Se houver dor intensa, dificuldade para urinar ou sintoma súbito, procure atendimento.";
  } else if (quiz?.safetyIncomplete) {
    variant = "safety-card--warning";
    iconName = "info";
    title = "Sua triagem de segurança não foi concluída.";
    text =
      "Se houver dor pélvica, dificuldade para relaxar ou sintomas urinários, procure avaliação antes de praticar exercícios de fortalecimento. A leitura deste material não é uma liberação clínica.";
  }

  root.innerHTML = `
    <div class="safety-card ${variant}" style="margin-bottom:18px">
      <span class="icon-tile">${icon(iconName, 19)}</span>
      <div>
        <strong>${title}</strong>
        <p>${text}</p>
      </div>
    </div>
  `;
}

function renderAccess() {
  const access = getAccess();
  const planInfo = getPlanInfo();
  const copy = document.querySelector("[data-report-access-copy]");
  const meta = document.querySelector("[data-report-access-meta]");
  const link = document.querySelector("[data-report-app-link]");

  if (access.active) {
    const isTrial = access.tier === "report";
    if (copy) {
      copy.textContent = isTrial
        ? `Sua experiência introdutória está ativa até ${formatDateBR(access.expiresAt)}. Explore os fundamentos, faça uma sessão guiada e conheça a Academy no seu ritmo.`
        : `Seu ${ACCESS_LABELS[access.tier] || "acesso"} está ativo até ${formatDateBR(access.expiresAt)}. Você pode continuar a jornada, revisar conteúdos e usar o Trainer.`;
    }
    if (meta) {
      meta.innerHTML = `
        <span>${icon("calendar", 13)} Acesso até ${formatDateBR(access.expiresAt)}</span>
        <span>${icon("clock", 13)} ${access.daysLeft} dia${access.daysLeft === 1 ? "" : "s"} restante${access.daysLeft === 1 ? "" : "s"}</span>
        <span>${icon("fileText", 13)} Relatório permanente</span>
      `;
    }
    if (link) {
      link.href = "app.html";
      link.innerHTML = `Entrar na plataforma agora ${icon("arrowRight", 18, "icon--arrow")}`;
    }
  } else {
    if (copy) {
      copy.textContent =
        "Sua experiência introdutória terminou, mas este relatório continua disponível para consulta. Você pode reler quando quiser e, se fizer sentido, conhecer os planos completos para retomar a plataforma.";
    }
    if (meta) {
      meta.innerHTML = `
        <span>${icon("checkCircle", 13)} Relatório disponível permanentemente</span>
        <span>${icon("clock", 13)} Experiência introdutória encerrada</span>
        <span>${icon("fileText", 13)} Consulta livre neste navegador</span>
      `;
    }
    if (link) {
      link.href = "planos.html";
      link.innerHTML = `Conhecer os planos ${icon("arrowRight", 18, "icon--arrow")}`;
    }
  }
}

function renderReport() {
  const purchasedAt = getPlanInfo().report.purchasedAt;
  const profile = getEducationalProfile() || FALLBACK_PROFILE;
  const user = getUser();
  const displayName = firstName(user?.name || "");

  setText("[data-report-name]", displayName ? `${displayName}` : "Seu perfil");
  setText("[data-report-date]", purchasedAt ? `Compra em ${formatDateBR(purchasedAt)}` : "Gerado agora");
  setText("[data-report-fact-goal]", profile.goalLabel || "Consciência corporal");
  setText("[data-report-fact-time]", profile.availabilityLabel || "A definir");
  setText("[data-report-summary]", profile.summary || FALLBACK_PROFILE.summary);
  setText("[data-profile-goal]", profile.goalLabel || FALLBACK_PROFILE.goalLabel);
  setText("[data-profile-familiarity]", profile.familiarityLabel || FALLBACK_PROFILE.familiarityLabel);
  setText("[data-profile-availability]", profile.availabilityLabel || FALLBACK_PROFILE.availabilityLabel);
  setText("[data-profile-content]", profile.contentLabel || FALLBACK_PROFILE.contentLabel);
  setText("[data-profile-guided]", profile.guidedLabel || FALLBACK_PROFILE.guidedLabel);
  setText("[data-profile-learning]", profile.learningLabel || FALLBACK_PROFILE.learningLabel);
  setText("[data-objective-inline]", (profile.goalLabel || FALLBACK_PROFILE.goalLabel).toLowerCase());

  document.querySelector("[data-report-gate]").hidden = true;
  document.querySelector("[data-report-content]").hidden = false;
  hydrateIcons(document.querySelector("[data-report-content]"));
  renderSafety();
  renderAccess();
}

function showGate() {
  document.querySelector("[data-report-gate]").hidden = false;
  document.querySelector("[data-report-content]").hidden = true;
  hydrateIcons(document.querySelector("[data-report-gate]"));
}

function initToc() {
  const links = [...document.querySelectorAll(".report-toc a[href^='#']")];
  const sections = links
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);
  if (!links.length || !sections.length) return;

  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      history.replaceState(null, "", link.getAttribute("href"));
    });
  });

  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      });
    },
    { rootMargin: "-15% 0px -70% 0px", threshold: 0 }
  );
  sections.forEach((section) => observer.observe(section));
}

function initPrint() {
  document.querySelectorAll("[data-report-print]").forEach((button) => {
    button.addEventListener("click", () => window.print());
  });
}

function init() {
  hydrateIcons();
  initGlobalUI();
  applyPreferences(getPreferences());
  initCheckoutButtons();
  initPrint();

  if (isReportPurchased()) {
    renderReport();
    initToc();
  } else {
    showGate();
  }

  document.addEventListener("pelvicx:payment-success", (event) => {
    if (event.detail?.kind !== "report") return;
    window.setTimeout(() => {
      renderReport();
      initToc();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }, 300);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
