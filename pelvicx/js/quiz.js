/**
 * PelvicX · Quiz educativo + triagem de segurança
 * Respostas sensíveis permanecem somente em sessionStorage.
 */
import {
  $,
  $$,
  escapeHTML,
  QUIZ_STORAGE_NOTE,
  wait
} from "./config.js";
import { icon } from "./icons.js";
import {
  applyPreferences,
  hydrateIcons,
  initGlobalUI,
  toast
} from "./ui.js";
import {
  getPreferences,
  saveQuizSession,
  getQuizSession,
  saveEducationalProfile
} from "./storage.js";

const viewRoot = $("[data-quiz-view]");
const progressRoot = $("[data-quiz-progress]");
const segmentsRoot = $("[data-quiz-segments]");
const stepLabel = $("[data-quiz-step-label]");
const processingRoot = $("[data-processing-root]");

const state = {
  data: null,
  view: "intro",
  index: 0,
  safetyIndex: 0,
  answers: {},
  skipped: [],
  safetyAnswers: {},
  safetySkipped: [],
  consent: false,
  startedAt: null,
  processingStarted: false
};

function getQuestion(id) {
  return state.data?.questions.find((question) => question.id === id);
}

function getOption(question, value) {
  return question?.options.find((option) => option.value === value);
}

function isSkipped(id) {
  return state.skipped.includes(id);
}

function currentQuestion() {
  return state.data.questions[state.index];
}

function totalQuestions() {
  return state.data?.questions.length || 12;
}

function currentSafetyQuestion() {
  return state.data.safety.questions[state.safetyIndex];
}

/* ------------------------------------------------------------------ */
/* Persistência de progresso (somente sessão)                        */
/* ------------------------------------------------------------------ */
function persistProgress() {
  if (!state.data) return;
  saveQuizSession({
    version: 1,
    answers: state.answers,
    skipped: state.skipped,
    safetyAnswers: state.safetyAnswers,
    safetySkipped: state.safetySkipped,
    consent: state.consent,
    startedAt: state.startedAt,
    currentIndex: state.index,
    safetyIndex: state.safetyIndex,
    view: state.view,
    completedAt: null
  });
}

function restoreProgress() {
  const saved = getQuizSession();
  if (!saved || !saved.consent || saved.completedAt) return false;
  state.answers = saved.answers || {};
  state.skipped = saved.skipped || [];
  state.safetyAnswers = saved.safetyAnswers || {};
  state.safetySkipped = saved.safetySkipped || [];
  state.consent = Boolean(saved.consent);
  state.startedAt = saved.startedAt || null;
  state.index = Math.min(
    Math.max(0, Number(saved.currentIndex) || 0),
    Math.max(0, totalQuestions() - 1)
  );
  state.safetyIndex = Math.min(
    Math.max(0, Number(saved.safetyIndex) || 0),
    Math.max(0, (state.data.safety.questions.length || 1) - 1)
  );
  const view = ["questions", "safety-intro", "safety"].includes(saved.view)
    ? saved.view
    : "questions";
  state.view = view;
  return true;
}

/* ------------------------------------------------------------------ */
/* Render helpers                                                     */
/* ------------------------------------------------------------------ */
function updateChrome() {
  const isQuiz = state.view === "questions";
  const isSafety = state.view === "safety";
  const isSafetyIntro = state.view === "safety-intro";

  progressRoot.hidden = !(isQuiz || isSafety);
  if (isIntro()) {
    stepLabel.textContent = "Perfil educativo gratuito";
    return;
  }

  const total = isSafety ? state.data.safety.questions.length : totalQuestions();
  const current = isSafety ? state.safetyIndex : state.index;
  stepLabel.innerHTML = isSafety
    ? `<strong>Triagem ${current + 1}</strong> de ${total}`
    : `<strong>Pergunta ${current + 1}</strong> de ${total}`;

  if (isSafetyIntro) {
    stepLabel.textContent = "Triagem de segurança";
  }

  segmentsRoot.innerHTML = Array.from({ length: total }, (_, i) => {
    let cls = "";
    if (i < current) cls = "is-filled";
    if (i === current) cls = "is-current";
    return `<span class="${cls}"></span>`;
  }).join("");
  segmentsRoot.setAttribute("aria-valuenow", String(current + 1));
  segmentsRoot.setAttribute("aria-valuemax", String(total));
  segmentsRoot.setAttribute("aria-label", isSafety ? "Progresso da triagem de segurança" : "Progresso do quiz");
}

function isIntro() {
  return state.view === "intro";
}

function focusHeading() {
  requestAnimationFrame(() => {
    const heading = viewRoot.querySelector("h1");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function hydrate(root = viewRoot) {
  hydrateIcons(root);
}

/* ------------------------------------------------------------------ */
/* Intro                                                              */
/* ------------------------------------------------------------------ */
function renderIntro() {
  state.view = "intro";
  updateChrome();
  viewRoot.innerHTML = `
    <section class="quiz-intro">
      <span class="badge badge--red"><span class="dot"></span> Perfil educativo gratuito</span>
      <h1>Vamos entender seu ponto de partida.</h1>
      <p>
        São 12 perguntas rápidas sobre seus objetivos, sua familiaridade com o tema e o tempo que você tem.
        No fim, você recebe um perfil educativo gratuito e orientações de segurança.
      </p>
      <div class="quiz-intro__points">
        <div class="quiz-intro__point">
          <span data-icon="clock" data-icon-size="19"></span>
          <div><strong>Cerca de 3 minutos</strong><span>Uma pergunta por tela.</span></div>
        </div>
        <div class="quiz-intro__point">
          <span data-icon="shield" data-icon-size="19"></span>
          <div><strong>Sem diagnóstico</strong><span>Perfil educativo, não clínico.</span></div>
        </div>
        <div class="quiz-intro__point">
          <span data-icon="eyeOff" data-icon-size="19"></span>
          <div><strong>Discrição</strong><span>Respostas só nesta sessão.</span></div>
        </div>
      </div>
      <div class="quiz-intro__consent">
        <label class="checkbox" for="quiz-consent">
          <input type="checkbox" id="quiz-consent" ${state.consent ? "checked" : ""}>
          <span>Entendo que este quiz é educativo, não gera diagnóstico e não estima força muscular. Li a
          <a href="privacidade.html" target="_blank" rel="noopener">política de privacidade</a> e concordo em responder.</span>
        </label>
      </div>
      <div class="quiz-intro__actions">
        <a class="btn btn--secondary" href="index.html"><span data-icon="arrowLeft" data-icon-size="17"></span> Voltar</a>
        <button class="btn btn--primary" type="button" data-start-quiz ${state.consent ? "" : "disabled"}>
          Começar meu perfil
          <span data-icon="arrowRight" data-icon-size="18" data-icon-class="icon--arrow"></span>
        </button>
      </div>
      <p class="quiz-intro__tiny">
        ${icon("lock", 13)}
        ${escapeHTML(QUIZ_STORAGE_NOTE)}
      </p>
    </section>
  `;
  hydrate();
  const consent = viewRoot.querySelector("#quiz-consent");
  const start = viewRoot.querySelector("[data-start-quiz]");
  consent.addEventListener("change", () => {
    state.consent = consent.checked;
    start.disabled = !consent.checked;
  });
  start.addEventListener("click", () => {
    if (!state.consent) return;
    state.startedAt = new Date().toISOString();
    state.view = "questions";
    state.index = 0;
    persistProgress();
    renderQuestion();
  });
  focusHeading();
}

/* ------------------------------------------------------------------ */
/* Questions                                                          */
/* ------------------------------------------------------------------ */
function renderQuestion() {
  const question = currentQuestion();
  if (!question) {
    renderSafetyIntro();
    return;
  }
  state.view = "questions";
  updateChrome();
  const value = state.answers[question.id];
  const skipped = isSkipped(question.id);

  viewRoot.innerHTML = `
    <section class="quiz-screen quiz-question" aria-labelledby="question-title">
      <div class="quiz-eyebrow-row">
        <span class="eyebrow">Pergunta ${String(question.number).padStart(2, "0")}</span>
        <span class="badge badge--neutral">${question.sensitive ? "Pode pular" : "Perfil educativo"}</span>
      </div>
      <h1 id="question-title">${escapeHTML(question.title)}</h1>
      <p class="quiz-question__description">${escapeHTML(question.description)}</p>
      <div class="quiz-options" role="group" aria-labelledby="question-title">
        ${question.options
          .map(
            (option, index) => `
          <button type="button" class="quiz-option ${value === option.value ? "is-selected" : ""}"
            data-option="${escapeHTML(option.value)}" aria-pressed="${value === option.value}">
            ${
              option.icon
                ? `<span class="quiz-option__icon">${icon(option.icon, 18)}</span>`
                : `<span class="quiz-option__letter">${String.fromCharCode(65 + index)}</span>`
            }
            <span class="quiz-option__body">
              <span class="quiz-option__label">${escapeHTML(option.label)}</span>
              ${option.hint ? `<span class="quiz-option__hint">${escapeHTML(option.hint)}</span>` : ""}
            </span>
            <span class="quiz-option__check">${icon("check", 12)}</span>
          </button>
        `
          )
          .join("")}
      </div>
      <div class="quiz-actions">
        <button class="btn btn--secondary" type="button" data-back aria-label="Voltar">
          ${icon("arrowLeft", 17)}<span>Voltar</span>
        </button>
        <button class="btn btn--primary" type="button" data-next ${value || skipped ? "" : "disabled"}>
          <span>${state.index === totalQuestions() - 1 ? "Ir para a triagem" : "Continuar"}</span>
          ${icon("arrowRight", 18, "icon--arrow")}
        </button>
      </div>
      <div class="quiz-skip">
        <button type="button" data-skip>${escapeHTML(question.skipLabel || "Pular esta pergunta")} ${icon("chevronRight", 13)}</button>
      </div>
    </section>
  `;
  hydrate();

  const next = viewRoot.querySelector("[data-next]");
  const back = viewRoot.querySelector("[data-back]");
  const skip = viewRoot.querySelector("[data-skip]");
  const optionNodes = $$("[data-option]", viewRoot);

  const choose = (optionValue) => {
    state.answers[question.id] = optionValue;
    state.skipped = state.skipped.filter((id) => id !== question.id);
    optionNodes.forEach((node) => {
      const selected = node.dataset.option === optionValue;
      node.classList.toggle("is-selected", selected);
      node.setAttribute("aria-pressed", String(selected));
    });
    next.disabled = false;
    persistProgress();
  };

  optionNodes.forEach((node) => {
    node.addEventListener("click", () => choose(node.dataset.option));
  });

  next.addEventListener("click", () => {
    if (!state.answers[question.id] && !isSkipped(question.id)) return;
    if (state.index === totalQuestions() - 1) {
      state.view = "safety-intro";
      persistProgress();
      renderSafetyIntro();
      return;
    }
    state.index += 1;
    persistProgress();
    renderQuestion();
  });

  back.addEventListener("click", () => {
    if (state.index === 0) {
      renderIntro();
      return;
    }
    state.index -= 1;
    persistProgress();
    renderQuestion();
  });

  skip.addEventListener("click", () => {
    delete state.answers[question.id];
    if (!state.skipped.includes(question.id)) state.skipped.push(question.id);
    persistProgress();
    if (state.index === totalQuestions() - 1) {
      state.view = "safety-intro";
      preservePartial();
      renderSafetyIntro();
      return;
    }
    state.index += 1;
    persistProgress();
    renderQuestion();
  });

  function preservePartial() {
    persistProgress();
  }

  focusHeading();
}

/* ------------------------------------------------------------------ */
/* Safety                                                             */
/* ------------------------------------------------------------------ */
function renderSafetyIntro() {
  state.view = "safety-intro";
  updateChrome();
  viewRoot.innerHTML = `
    <section class="quiz-screen safety-screen" aria-labelledby="safety-title">
      <div class="safety-banner">
        <span class="icon-tile" data-icon="shield" data-icon-size="21"></span>
        <div>
          <strong>Uma etapa separada, por segurança.</strong>
          <p>Não é um diagnóstico e não substitui avaliação profissional.</p>
        </div>
      </div>
      <span class="eyebrow">Antes de finalizar</span>
      <h1 id="safety-title" style="margin-top:14px;font-size:clamp(1.65rem,1.3rem+1.7vw,2.3rem)">Triagem de segurança.</h1>
      <p class="quiz-question__description" style="margin-top:12px">${escapeHTML(state.data.safety.description)}</p>
      <ul class="safety-intro__list">
        <li><span data-icon="alert" data-icon-size="17"></span><span>Dor pélvica, no quadril ou no abdômen inferior.</span></li>
        <li><span data-icon="alert" data-icon-size="17"></span><span>Dificuldade persistente para relaxar a musculatura.</span></li>
        <li><span data-icon="alert" data-icon-size="17"></span><span>Sintomas urinários que chamam sua atenção.</span></li>
        <li><span data-icon="alert" data-icon-size="17"></span><span>Cirurgia pélvica recente ou restrição profissional.</span></li>
      </ul>
      <div class="note note--warning">
        <span data-icon="info" data-icon-size="17"></span>
        <span>${escapeHTML(state.data.safety.notice)}</span>
      </div>
      <div class="quiz-actions">
        <button class="btn btn--secondary" type="button" data-safety-back aria-label="Voltar">
          ${icon("arrowLeft", 17)}<span>Voltar</span>
        </button>
        <button class="btn btn--primary" type="button" data-safety-start>
          <span>Responder triagem</span>${icon("arrowRight", 18, "icon--arrow")}
        </button>
      </div>
      <div class="quiz-skip">
        <button type="button" data-safety-skip>Prefiro não responder agora</button>
      </div>
    </section>
  `;
  hydrate();
  viewRoot.querySelector("[data-safety-back]").addEventListener("click", () => {
    state.index = totalQuestions() - 1;
    state.view = "questions";
    renderQuestion();
  });
  viewRoot.querySelector("[data-safety-start]").addEventListener("click", () => {
    state.view = "safety";
    state.safetyIndex = 0;
    persistProgress();
    renderSafetyQuestion();
  });
  viewRoot.querySelector("[data-safety-skip]").addEventListener("click", () => {
    state.safetySkipped = state.data.safety.questions.map((q) => q.id);
    state.safetyAnswers = {};
    finishAndProcess({ skippedAll: true });
  });
  focusHeading();
}

function renderSafetyQuestion() {
  const question = currentSafetyQuestion();
  if (!question) {
    finishAndProcess();
    return;
  }
  state.view = "safety";
  updateChrome();
  const value = state.safetyAnswers[question.id];
  const isLast = state.safetyIndex === state.data.safety.questions.length - 1;

  viewRoot.innerHTML = `
    <section class="quiz-screen safety-screen quiz-question" aria-labelledby="safety-q-title">
      <div class="quiz-eyebrow-row">
        <span class="eyebrow">Triagem de segurança</span>
        <span class="badge badge--warning"><span class="dot"></span> ${state.safetyIndex + 1} de ${state.data.safety.questions.length}</span>
      </div>
      <h1 id="safety-q-title">${escapeHTML(question.title)}</h1>
      <p class="safety-question__hint">${icon("info", 14)} ${escapeHTML(question.hint)}</p>
      <div class="quiz-options" role="group" aria-labelledby="safety-q-title">
        ${state.data.safety.options
          .map(
            (option) => `
          <button type="button" class="quiz-option quiz-option--safety ${value === option.value ? "is-selected" : ""}"
            data-safety-option="${escapeHTML(option.value)}" aria-pressed="${value === option.value}">
            <span class="quiz-option__body"><span class="quiz-option__label">${escapeHTML(option.label)}</span></span>
            <span class="quiz-option__check">${icon("check", 12)}</span>
          </button>
        `
          )
          .join("")}
      </div>
      <div class="quiz-actions">
        <button class="btn btn--secondary" type="button" data-safety-back aria-label="Voltar">
          ${icon("arrowLeft", 17)}<span>Voltar</span>
        </button>
        <button class="btn btn--primary" type="button" data-safety-next ${value ? "" : "disabled"}>
          <span>${isLast ? "Finalizar triagem" : "Continuar"}</span>${icon("arrowRight", 18, "icon--arrow")}
        </button>
      </div>
      <p class="quiz-intro__tiny" style="justify-content:center">
        ${icon("lock", 13)} Respostas da triagem não são salvas de forma persistente.
      </p>
    </section>
  `;
  hydrate();

  const next = viewRoot.querySelector("[data-safety-next]");
  const back = viewRoot.querySelector("[data-safety-back]");
  const options = $$("[data-safety-option]", viewRoot);

  options.forEach((node) => {
    node.addEventListener("click", () => {
      state.safetyAnswers[question.id] = node.dataset.safetyOption;
      state.safetySkipped = state.safetySkipped.filter((id) => id !== question.id);
      options.forEach((option) => {
        const selected = option.dataset.safetyOption === node.dataset.safetyOption;
        option.classList.toggle("is-selected", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
      next.disabled = false;
      persistProgress();
    });
  });

  next.addEventListener("click", () => {
    if (!state.safetyAnswers[question.id]) return;
    if (state.safetyAnswers[question.id] === "skip" && !state.safetySkipped.includes(question.id)) {
      state.safetySkipped.push(question.id);
    }
    if (isLast) {
      finishAndProcess();
      return;
    }
    state.safetyIndex += 1;
    persistProgress();
    renderSafetyQuestion();
  });

  back.addEventListener("click", () => {
    if (state.safetyIndex === 0) {
      renderSafetyIntro();
      return;
    }
    state.safetyIndex -= 1;
    persistProgress();
    renderSafetyQuestion();
  });

  focusHeading();
}

/* ------------------------------------------------------------------ */
/* Perfil derivado                                                    */
/* ------------------------------------------------------------------ */
function optionText(questionId, fallback = "Não informado") {
  const question = getQuestion(questionId);
  if (!question) return fallback;
  if (isSkipped(questionId)) return "Prefiro não informar";
  const option = getOption(question, state.answers[questionId]);
  return option?.label || fallback;
}

function shortText(questionId, fallback) {
  const question = getQuestion(questionId);
  if (!question) return fallback;
  if (isSkipped(questionId)) return fallback;
  const option = getOption(question, state.answers[questionId]);
  return option?.short || option?.label || fallback;
}

function buildProfile() {
  const goalQuestion = getQuestion("main_goal");
  const goalOption = getOption(goalQuestion, state.answers.main_goal);
  const goalKey = goalOption?.value || "awareness";
  const goalLabel = goalOption?.label || "Consciência corporal";
  const familiarityLabel = shortText("pelvic_knowledge", "Ainda vou descobrir");
  const availabilityLabel = shortText("daily_time", "10 min/dia");
  const contentLabel = optionText("content_preference", "Conteúdo introdutório");
  const guidedLabel = optionText("guided_preference", "A definir");
  const learningLabel = optionText("learning_goals", "Um pouco de tudo, com organização");

  const goalCopy = {
    awareness:
      "Seu ponto de partida é a consciência corporal: observar antes de corrigir e usar a respiração como âncora.",
    control:
      "Seu foco é controle e coordenação: reconhecer a contração suave e dar o mesmo valor ao relaxamento.",
    routine:
      "Seu objetivo é construir uma rotina possível. A experiência prioriza constância, pausas e passos pequenos.",
    education:
      "Seu foco é entender os fundamentos antes de praticar. A trilha começa pela anatomia básica e pela respiração.",
    confidence:
      "Seu objetivo é construir mais repertório e confiança com o corpo, sem promessas de desempenho."
  };

  const summary = `${goalCopy[goalKey]} Com uma disponibilidade declarada de ${availabilityLabel.toLowerCase()}, a experiência foi organizada para começar pelos fundamentos e respeitar o seu ritmo.`;

  return {
    goalKey,
    goalLabel,
    familiarityLabel,
    availabilityLabel,
    contentLabel,
    guidedLabel,
    learningLabel,
    summary
  };
}

/* ------------------------------------------------------------------ */
/* Processamento                                                      */
/* ------------------------------------------------------------------ */
function renderProcessing() {
  if (state.processingStarted) return;
  state.processingStarted = true;
  const messages = [
    "Organizando suas respostas",
    "Identificando seus objetivos de aprendizado",
    "Preparando seu perfil educativo",
    "Personalizando sua experiência"
  ];
  processingRoot.innerHTML = `
    <section class="processing-screen" role="status" aria-live="polite" aria-label="Preparando seu perfil educativo">
      <div class="processing-ring" aria-hidden="true">
        <svg viewBox="0 0 178 178">
          <circle cx="89" cy="89" r="84" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="1" class="processing-ring__outer"/>
          <circle cx="89" cy="89" r="70" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="1"/>
          <circle cx="89" cy="89" r="70" fill="none" stroke="#EF4444" stroke-width="2" stroke-linecap="round" class="processing-ring__arc"/>
        </svg>
        <span class="processing-ring__core">${icon("sparkles", 28)}</span>
      </div>
      <span class="eyebrow eyebrow--plain">Seu perfil educativo</span>
      <h1 style="margin-top:14px">Preparando seu ponto de partida.</h1>
      <p>Estamos organizando suas preferências. Nenhuma análise clínica ou inteligência artificial é usada nesta etapa.</p>
      <div class="processing-messages" data-processing-messages>
        ${messages
          .map(
            (message) => `
          <div class="processing-message">
            <span class="processing-message__dot">${icon("circleDot", 12)}</span>
            <span>${message}</span>
          </div>
        `
          )
          .join("")}
      </div>
      <p class="processing-note">As respostas da triagem não serão gravadas no localStorage. Conteúdo educativo demonstrativo.</p>
    </section>
  `;
  document.body.classList.add("no-scroll");
}

async function finishAndProcess({ skippedAll = false } = {}) {
  if (!state.data || state.processingStarted) return;
  if (skippedAll) {
    state.safetySkipped = state.data.safety.questions.map((q) => q.id);
  }
  const safetyValues = Object.values(state.safetyAnswers);
  const safetyFlag = safetyValues.includes("yes");
  const safetyIncomplete =
    skippedAll ||
    state.data.safety.questions.some((q) => !state.safetyAnswers[q.id]) ||
    safetyValues.includes("skip");

  const profile = buildProfile();
  const session = saveQuizSession({
    version: 1,
    answers: state.answers,
    skipped: state.skipped,
    safetyAnswers: state.safetyAnswers,
    safetySkipped: state.safetySkipped,
    safetyFlag,
    safetyIncomplete,
    consent: state.consent,
    startedAt: state.startedAt,
    completedAt: new Date().toISOString(),
    currentIndex: state.index,
    safetyIndex: state.safetyIndex,
    profile
  });
  saveEducationalProfile(profile);
  renderProcessing();

  const messageNodes = $$(".processing-message", processingRoot);
  for (let i = 0; i < messageNodes.length; i += 1) {
    await wait(i === 0 ? 280 : 700);
    messageNodes.forEach((node, index) => {
      node.classList.toggle("is-active", index === i);
      node.classList.toggle("is-done", index < i);
      if (index === i) {
        node.querySelector(".processing-message__dot").innerHTML = icon("loader", 12);
      }
      if (index < i) {
        node.querySelector(".processing-message__dot").innerHTML = icon("check", 12);
      }
    });
  }
  await wait(780);
  processingRoot.querySelector(".processing-message:last-child")?.classList.add("is-done");
  window.location.href = "resultado.html";
}

/* ------------------------------------------------------------------ */
/* Error                                                              */
/* ------------------------------------------------------------------ */
function renderError(message = "Não foi possível carregar as perguntas.") {
  progressRoot.hidden = true;
  stepLabel.textContent = "Perfil educativo";
  viewRoot.innerHTML = `
    <section class="quiz-error">
      <div class="icon-tile">${icon("alert", 26)}</div>
      <h1>Algo não carregou por aqui.</h1>
      <p>${escapeHTML(message)} Verifique sua conexão e tente novamente. Nenhuma resposta foi enviada.</p>
      <button class="btn btn--primary" type="button" data-retry>Recarregar o quiz</button>
      <a class="btn btn--ghost" href="index.html" style="margin-left:8px">Voltar ao início</a>
    </section>
  `;
  viewRoot.querySelector("[data-retry]").addEventListener("click", () => window.location.reload());
  toast({ title: "Falha ao carregar", message: "Tente novamente em instantes.", iconName: "alert" });
}

/* ------------------------------------------------------------------ */
/* Init                                                               */
/* ------------------------------------------------------------------ */
async function loadData() {
  const response = await fetch("data/questions.json", { cache: "no-store" });
  if (!response.ok) throw new Error("Não foi possível carregar as perguntas.");
  const data = await response.json();
  if (!Array.isArray(data.questions) || !data.questions.length) {
    throw new Error("Estrutura de quiz inválida.");
  }
  if (!data.safety || !Array.isArray(data.safety.questions)) {
    throw new Error("Triagem de segurança indisponível.");
  }
  return data;
}

async function init() {
  hydrateIcons(document);
  initGlobalUI();
  applyPreferences(getPreferences());
  try {
    state.data = await loadData();
    const restored = restoreProgress();
    if (restored && state.view === "questions") {
      renderQuestion();
    } else if (restored && state.view === "safety") {
      renderSafetyQuestion();
    } else if (restored && state.view === "safety-intro") {
      renderSafetyIntro();
    } else {
      renderIntro();
    }
  } catch (error) {
    renderError(error.message);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
