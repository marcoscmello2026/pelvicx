/**
 * PelvicX · Resultado parcial gratuito
 */
import {
  $,
  escapeHTML,
  firstName,
  SAFETY_NOTICE
} from "./config.js";
import { icon } from "./icons.js";
import {
  applyPreferences,
  hydrateIcons,
  initGlobalUI,
  toast
} from "./ui.js";
import {
  getQuizSession,
  getEducationalProfile,
  getPreferences,
  getUser,
  isReportPurchased,
  getAccess
} from "./storage.js";
import { initCheckoutButtons } from "./payments.js";

const HEADS = {
  awareness: "Primeiro perceber. Depois, controlar.",
  control: "Controle começa com clareza.",
  routine: "Uma rotina pequena que cabe na vida.",
  education: "Fundamentos antes de intensidade.",
  confidence: "Mais repertório, menos pressão."
};

function renderSafety(quiz) {
  const root = $("[data-safety]");
  if (!root) return;

  let variant = "";
  let iconName = "shield";
  let title = "Orientações gerais de segurança";
  let text = SAFETY_NOTICE;

  if (quiz?.safetyFlag) {
    variant = "safety-card--attention";
    iconName = "alert";
    title = "Um ponto de atenção antes de praticar.";
    text =
      "Sua triagem indicou uma situação que pede avaliação de um profissional de saúde antes de exercícios de fortalecimento. O conteúdo educativo continua disponível, mas não inicie contrações para testar ou compensar. Procure um fisioterapeuta pélvico ou outro profissional de saúde.";
  } else if (quiz?.safetyIncomplete) {
    variant = "safety-card--warning";
    iconName = "info";
    title = "Sua triagem de segurança não foi concluída.";
    text =
      "Você optou por não responder uma ou mais perguntas. Isso não impede a leitura do conteúdo geral, mas se houver dor, dificuldade de relaxar ou sintomas urinários, procure avaliação profissional antes de praticar exercícios de fortalecimento.";
  } else if (quiz) {
    variant = "safety-card";
    iconName = "checkCircle";
    title = "Nenhum alerta foi marcado na sua triagem.";
    text =
      "Isso não é uma liberação médica. A triagem não examina o corpo e não estima força muscular. Se surgir dor, desconforto ou dificuldade para relaxar, interrompa e procure avaliação profissional.";
  }

  root.innerHTML = `
    <div class="safety-card ${variant}">
      <span class="icon-tile">${icon(iconName, 19)}</span>
      <div>
        <strong>${escapeHTML(title)}</strong>
        <p>${escapeHTML(text)}</p>
        <p style="margin-top:8px;color:var(--text-dim);font-size:.68rem">Conteúdo educativo demonstrativo · revisão profissional pendente.</p>
      </div>
    </div>
  `;
}

function renderOffer() {
  const card = $("[data-offer-card]");
  const mobileOffer = $("[data-mobile-offer]");
  if (!card) return;
  const purchased = isReportPurchased();
  if (mobileOffer) mobileOffer.hidden = purchased;
  if (!purchased && mobileOffer) hydrateIcons(mobileOffer);

  if (purchased) {
    const access = getAccess();
    card.innerHTML = `
      <div class="offer-card__top">
        <div class="offer-card__tag">
          <span class="badge badge--success"><span class="dot"></span> Liberado</span>
          <span class="badge badge--demo">simulado</span>
        </div>
        <h2 id="offer-title">Seu relatório já está disponível.</h2>
        <p style="margin-top:14px;color:var(--text-muted);font-size:.84rem;line-height:1.65">
          Você pode voltar ao relatório educativo completo sempre que quiser. A experiência introdutória
          na plataforma dura 3 dias a partir da compra demonstrativa.
        </p>
      </div>
      <div class="offer-card__body">
        <ul class="offer-card__features">
          <li>${icon("check", 15)} Relatório educativo completo</li>
          <li>${icon("check", 15)} Resumo, fundamentos e erros comuns</li>
          <li>${icon("check", 15)} Acesso permanente ao relatório</li>
          <li>${icon("check", 15)} ${access.active ? `Acesso à plataforma até ${new Date(access.expiresAt).toLocaleDateString("pt-BR")}` : "Experiência introdutória encerrada"}</li>
        </ul>
        <a class="btn btn--primary btn--block" href="relatorio.html">
          Abrir meu relatório ${icon("arrowRight", 17, "icon--arrow")}
        </a>
        <a class="btn btn--secondary btn--block" href="planos.html" style="margin-top:9px">Conhecer os planos completos</a>
        <p class="offer-card__fine">O pagamento desta demonstração foi simulado. Nenhuma cobrança real foi realizada.</p>
      </div>
    `;
    hydrateIcons(card);
    return;
  }

  // Sem compra: o botão estático data-checkout continua funcional via delegação.
  hydrateIcons(card);
}

function renderProfile(profile, quiz) {
  const set = (selector, value) => {
    const node = $(selector);
    if (node) node.textContent = value;
  };
  const user = getUser();
  const name = firstName(user?.name || "");
  set("[data-profile-goal]", profile.goalLabel || "Consciência corporal");
  set("[data-profile-familiarity]", profile.familiarityLabel || "Conhecimento inicial");
  set("[data-profile-availability]", profile.availabilityLabel || "A definir");
  set("[data-profile-content]", profile.contentLabel || "Conteúdo introdutório");
  set("[data-profile-headline]", HEADS[profile.goalKey] || "Seu ponto de partida.");
  set(
    "[data-profile-summary]",
    profile.summary ||
      "Seu perfil reúne suas preferências de aprendizado e uma orientação introdutória. Ele não representa avaliação clínica."
  );
  set(
    "[data-result-intro]",
    `${name ? `${name}, com` : "Com"} base nas suas respostas, organizamos uma leitura introdutória do seu momento de aprendizado. Nada aqui é diagnóstico.`
  );

  const chips = [
    profile.guidedLabel,
    profile.learningLabel,
    "Conteúdo demonstrativo",
    "Sem diagnóstico"
  ].filter(Boolean);
  const chipsRoot = $("[data-profile-chips]");
  if (chipsRoot) {
    chipsRoot.innerHTML = chips.map((chip) => `<span>${escapeHTML(chip)}</span>`).join("");
  }

  renderSafety(quiz);
  renderOffer();
}

function init() {
  hydrateIcons();
  initGlobalUI();
  applyPreferences(getPreferences());
  initCheckoutButtons();

  const profile = getEducationalProfile();
  const quiz = getQuizSession();

  if (!profile) {
    $("[data-result-empty]").hidden = false;
    $("[data-result-content]").hidden = true;
    return;
  }

  $("[data-result-empty]").hidden = true;
  $("[data-result-content]").hidden = false;
  renderProfile(profile, quiz);

  document.addEventListener("pelvicx:payment-success", (event) => {
    if (event.detail?.kind === "report") {
      renderOffer();
      toast({
        title: "Relatório liberado",
        message: "Sua compra demonstrativa foi concluída. Nenhuma cobrança real foi feita.",
        iconName: "unlock"
      });
    }
  });

  if (quiz?.safetyFlag) {
    // Aviso não invasivo; nenhum detalhe da triagem é repetido.
    const safety = $(".safety-card");
    if (safety) safety.setAttribute("data-important", "true");
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
