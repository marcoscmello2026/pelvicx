/**
 * PelvicX · Persistência local
 *
 * Privacidade por desenho:
 * - respostas brutas do quiz e da triagem ficam somente em sessionStorage;
 * - localStorage guarda somente dados de conta, preferências, atividades e um
 *   resumo educativo mínimo derivado (sem dor, sintomas ou respostas clínicas);
 * - nenhum dado é enviado a anúncios, pixels ou servidores nesta demonstração.
 */
import {
  APP,
  DEFAULT_PREFERENCES,
  STAGES,
  ACHIEVEMENTS,
  addDays,
  addMonths,
  startOfDay,
  toISODate,
  activeDays,
  computeStreak,
  daysLeft,
  uid
} from "./config.js";

const memory = new Map();
let stateRef = null;

const QUIZ_SESSION_KEY = "pelvicx:quiz-session:v1";
const SIGNED_OUT_KEY = "pelvicx:signed-out:v1";

function readRaw(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}

function writeRaw(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    memory.set(key, value);
  }
}

function removeRaw(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    memory.delete(key);
  }
}

function clone(value) {
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(value);
    } catch {
      /* fallback below */
    }
  }
  return JSON.parse(JSON.stringify(value));
}

function createDefaultState() {
  return {
    schema: 1,
    user: null,
    plan: {
      tier: "none",
      startedAt: null,
      expiresAt: null,
      source: null
    },
    report: {
      purchased: false,
      purchasedAt: null,
      creditRedeemed: false
    },
    payments: [],
    profile: null,
    sessions: [],
    articles: {},
    favorites: [],
    achievements: [],
    preferences: { ...DEFAULT_PREFERENCES },
    meta: {
      createdAt: new Date().toISOString(),
      firstAccessAt: null,
      lastActiveAt: null,
      visitCount: 0,
      demo: false
    }
  };
}

function normalizeState(input) {
  const base = createDefaultState();
  if (!input || typeof input !== "object") return base;
  return {
    ...base,
    ...input,
    plan: { ...base.plan, ...(input.plan || {}) },
    report: { ...base.report, ...(input.report || {}) },
    preferences: { ...base.preferences, ...(input.preferences || {}) },
    meta: { ...base.meta, ...(input.meta || {}) },
    user: input.user ? { ...input.user } : null,
    sessions: Array.isArray(input.sessions) ? input.sessions : [],
    payments: Array.isArray(input.payments) ? input.payments : [],
    achievements: Array.isArray(input.achievements) ? input.achievements : [],
    favorites: Array.isArray(input.favorites) ? input.favorites : [],
    articles: input.articles && typeof input.articles === "object" ? input.articles : {}
  };
}

function persist() {
  if (!stateRef) return;
  writeRaw(APP.localKey, JSON.stringify(stateRef));
}

function dispatch(name, detail) {
  try {
    document.dispatchEvent(new CustomEvent(name, { detail }));
  } catch {
    /* ambiente sem DOM */
  }
}

function evaluateAchievements(state) {
  const completedArticleIds = Object.keys(state.articles || {}).filter(
    (id) => state.articles[id]?.completedAt
  );
  const completedSessions = state.sessions.filter((session) => session.completed);
  const days = activeDays(completedSessions);
  const recentDays = new Set(
    completedSessions
      .filter((session) => {
        const sessionDate = new Date(`${session.date}T12:00:00`);
        return sessionDate >= addDays(startOfDay(new Date()), -29);
      })
      .map((session) => session.date)
  );
  const foundationsLessons = STAGES[0]?.lessonIds || [];

  const checks = {
    first_access: Boolean(state.meta?.firstAccessAt),
    first_lesson: completedArticleIds.length >= 1,
    first_session: completedSessions.length >= 1,
    seven_days: days.length >= 7,
    foundations: foundationsLessons.every((id) => state.articles[id]?.completedAt),
    monthly_consistency: recentDays.size >= 12,
    library_explorer: completedArticleIds.length >= 5
  };

  const existing = new Set(state.achievements.map((item) => item.id));
  const unlocked = [];

  for (const definition of ACHIEVEMENTS) {
    if (checks[definition.id] && !existing.has(definition.id)) {
      const record = { id: definition.id, unlockedAt: new Date().toISOString() };
      state.achievements.push(record);
      unlocked.push({ ...definition, ...record });
    }
  }

  return unlocked;
}

function load() {
  if (stateRef) return stateRef;
  const raw = readRaw(APP.localKey);
  let parsed = null;
  try {
    parsed = raw ? JSON.parse(raw) : null;
  } catch {
    parsed = null;
  }
  stateRef = normalizeState(parsed);
  return stateRef;
}

function update(mutator, { silent = false } = {}) {
  const state = load();
  const output = mutator(state);
  const unlocked = evaluateAchievements(state);
  state.meta.lastActiveAt = new Date().toISOString();
  persist();
  if (!silent) {
    dispatch("pelvicx:state", { state: clone(state) });
    for (const achievement of unlocked) {
      dispatch("pelvicx:achievement", achievement);
    }
  }
  return output;
}

/* ------------------------------------------------------------------ */
/* Conta e sessão                                                     */
/* ------------------------------------------------------------------ */
export function getState() {
  return clone(load());
}

export function isDemo() {
  return Boolean(load().meta.demo);
}

export function getUser() {
  const state = load();
  return state.user ? clone(state.user) : null;
}

export function hasUser() {
  return Boolean(load().user);
}

export function ensureUser({ name = "Visitante", email = "", guest = true } = {}) {
  return update((state) => {
    if (!state.user) {
      state.user = {
        id: uid("user"),
        name: name || "Visitante",
        email: email || "",
        guest,
        createdAt: new Date().toISOString(),
        consentAt: new Date().toISOString()
      };
    }
    return clone(state.user);
  });
}

export function saveUser(patch = {}) {
  return update((state) => {
    state.user = {
      ...(state.user || {
        id: uid("user"),
        name: "Visitante",
        email: "",
        guest: true,
        createdAt: new Date().toISOString(),
        consentAt: new Date().toISOString()
      }),
      ...patch,
      updatedAt: new Date().toISOString()
    };
    return clone(state.user);
  });
}

export function touchAccess() {
  return update((state) => {
    if (!state.meta.firstAccessAt) {
      state.meta.firstAccessAt = new Date().toISOString();
    }
    state.meta.visitCount = (state.meta.visitCount || 0) + 1;
    return state.meta;
  });
}

export function signOut() {
  // Em uma demonstração sem autenticação real, "sair" marca a sessão como
  // encerrada, mas preserva os dados locais para que o usuário possa voltar.
  try {
    window.sessionStorage.setItem(SIGNED_OUT_KEY, "1");
  } catch {
    memory.set(SIGNED_OUT_KEY, "1");
  }
  clearQuizSession();
  dispatch("pelvicx:state", { state: clone(load()) });
}

export function isSignedOut() {
  try {
    return window.sessionStorage.getItem(SIGNED_OUT_KEY) === "1";
  } catch {
    return memory.get(SIGNED_OUT_KEY) === "1";
  }
}

export function clearSignedOut() {
  try {
    window.sessionStorage.removeItem(SIGNED_OUT_KEY);
  } catch {
    /* noop */
  }
  memory.delete(SIGNED_OUT_KEY);
}

/* ------------------------------------------------------------------ */
/* Quiz (sessionStorage apenas)                                       */
/* ------------------------------------------------------------------ */
export function saveQuizSession(data) {
  const payload = { ...data, savedAt: new Date().toISOString() };
  try {
    window.sessionStorage.setItem(QUIZ_SESSION_KEY, JSON.stringify(payload));
  } catch {
    memory.set(QUIZ_SESSION_KEY, JSON.stringify(payload));
  }
  return payload;
}

export function getQuizSession() {
  let raw = null;
  try {
    raw = window.sessionStorage.getItem(QUIZ_SESSION_KEY);
  } catch {
    raw = memory.get(QUIZ_SESSION_KEY) ?? null;
  }
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearQuizSession() {
  try {
    window.sessionStorage.removeItem(QUIZ_SESSION_KEY);
  } catch {
    /* noop */
  }
  memory.delete(QUIZ_SESSION_KEY);
}

/**
 * Salva somente um resumo educativo mínimo, sem respostas de triagem,
 * faixa etária, dor, sintomas ou histórico clínico.
 */
export function saveEducationalProfile(profile) {
  if (!profile) return null;
  const safe = {
    goalKey: profile.goalKey || "",
    goalLabel: profile.goalLabel || "",
    familiarityLabel: profile.familiarityLabel || "",
    availabilityLabel: profile.availabilityLabel || "",
    contentLabel: profile.contentLabel || "",
    guidedLabel: profile.guidedLabel || "",
    learningLabel: profile.learningLabel || "",
    summary: profile.summary || "",
    updatedAt: new Date().toISOString()
  };
  return update((state) => {
    state.profile = safe;
    return clone(safe);
  });
}

export function getEducationalProfile() {
  return load().profile ? clone(load().profile) : null;
}

export function hasSafetyFlag() {
  const quiz = getQuizSession();
  return Boolean(quiz?.safetyFlag);
}

/* ------------------------------------------------------------------ */
/* Acesso, relatório e planos                                         */
/* ------------------------------------------------------------------ */
export function isReportPurchased() {
  return Boolean(load().report.purchased);
}

export function getAvailableCredit() {
  const state = load();
  if (!state.report.purchased || state.report.creditRedeemed) return 0;
  return 990;
}

export function getAccess() {
  const state = load();
  const tier = state.plan.tier || "none";
  const expiresAt = state.plan.expiresAt;
  const active = Boolean(expiresAt && new Date(expiresAt).getTime() > Date.now());
  const reportTrialActive =
    !active &&
    state.report.purchased &&
    state.plan.tier === "report" &&
    expiresAt &&
    new Date(expiresAt).getTime() > Date.now();

  return {
    active: active || reportTrialActive,
    tier: active || reportTrialActive ? tier : "none",
    expiresAt: active ? expiresAt : reportTrialActive ? expiresAt : null,
    daysLeft: daysLeft(active || reportTrialActive ? expiresAt : null),
    source: state.plan.source,
    reportPurchased: state.report.purchased,
    demo: state.meta.demo
  };
}

export function hasPlatformAccess() {
  return getAccess().active;
}

export function grantReportAccess({ payment = null } = {}) {
  return update((state) => {
    if (state.report.purchased) {
      return { alreadyPurchased: true, access: getAccess() };
    }
    const now = new Date();
    const expires = addDays(now, 3);
    state.report.purchased = true;
    state.report.purchasedAt = now.toISOString();
    state.plan = {
      tier: "report",
      startedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      source: "report_intro"
    };
    if (!state.user) {
      state.user = {
        id: uid("user"),
        name: "Visitante",
        email: "",
        guest: true,
        createdAt: now.toISOString(),
        consentAt: now.toISOString()
      };
    }
    if (payment) {
      state.payments.unshift(payment);
    }
    return { alreadyPurchased: false, access: getAccess() };
  });
}

export function activatePlan(plan, { payment = null, creditCents = 0 } = {}) {
  return update((state) => {
    const now = new Date();
    const expires = addMonths(now, plan.durationMonths);
    state.plan = {
      tier: plan.id,
      startedAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      source: "plan"
    };
    if (creditCents > 0) {
      state.report.creditRedeemed = true;
    }
    if (payment) {
      state.payments.unshift({ ...payment, creditCents });
    }
    if (!state.user) {
      state.user = {
        id: uid("user"),
        name: "Visitante",
        email: "",
        guest: true,
        createdAt: now.toISOString(),
        consentAt: now.toISOString()
      };
    }
    return {
      tier: plan.id,
      expiresAt: expires.toISOString(),
      daysLeft: daysLeft(expires)
    };
  });
}

export function addDemoPayment(payment) {
  return update((state) => {
    state.payments.unshift(payment);
    return clone(payment);
  });
}

export function getPayments() {
  return clone(load().payments);
}

export function getPlanInfo() {
  const state = load();
  return {
    ...clone(state.plan),
    access: getAccess(),
    report: clone(state.report)
  };
}

/* ------------------------------------------------------------------ */
/* Atividades e conteúdo                                              */
/* ------------------------------------------------------------------ */
export function saveSession(session) {
  return update((state) => {
    state.sessions.unshift({
      id: session.id || uid("session"),
      sessionId: session.sessionId || "custom",
      title: session.title || "Sessão guiada",
      focus: session.focus || "",
      durationSeconds: Math.max(0, Math.round(session.durationSeconds || 0)),
      completed: Boolean(session.completed),
      date: session.date || toISODate(),
      startedAt: session.startedAt || new Date().toISOString(),
      completedAt: session.completed ? new Date().toISOString() : null,
      source: session.source || "trainer"
    });
    return clone(state.sessions[0]);
  });
}

export function getSessions() {
  return clone(load().sessions);
}

export function getCompletedSessions() {
  return load().sessions.filter((session) => session.completed);
}

export function getActivitySummary() {
  const sessions = load().sessions.filter((session) => session.completed);
  const totalSeconds = sessions.reduce((sum, session) => sum + (session.durationSeconds || 0), 0);
  const days = activeDays(sessions);
  return {
    totalSeconds,
    totalSessions: sessions.length,
    activeDays: days.length,
    streak: computeStreak(sessions),
    days,
    lastSession: sessions[0] || null
  };
}

export function completeArticle(articleId, completed = true) {
  return update((state) => {
    if (!articleId) return null;
    if (completed) {
      state.articles[articleId] = {
        ...(state.articles[articleId] || {}),
        completedAt: state.articles[articleId]?.completedAt || new Date().toISOString()
      };
    } else {
      delete state.articles[articleId];
    }
    return clone(state.articles[articleId] || null);
  });
}

export function getArticlesProgress() {
  return clone(load().articles);
}

export function getCompletedArticleIds() {
  const articles = load().articles;
  return Object.keys(articles).filter((id) => articles[id]?.completedAt);
}

export function toggleFavorite(articleId) {
  return update((state) => {
    const exists = state.favorites.includes(articleId);
    state.favorites = exists
      ? state.favorites.filter((id) => id !== articleId)
      : [...state.favorites, articleId];
    return !exists;
  });
}

export function getFavorites() {
  return clone(load().favorites);
}

export function unlockAchievement(id) {
  return update((state) => {
    if (!state.achievements.some((item) => item.id === id)) {
      const record = { id, unlockedAt: new Date().toISOString() };
      state.achievements.push(record);
      const definition = ACHIEVEMENTS.find((item) => item.id === id);
      if (definition) dispatch("pelvicx:achievement", { ...definition, ...record });
      return record;
    }
    return null;
  });
}

export function getAchievements() {
  return clone(load().achievements);
}

export function getAchievementIds() {
  return load().achievements.map((item) => item.id);
}

/* ------------------------------------------------------------------ */
/* Preferências                                                       */
/* ------------------------------------------------------------------ */
export function getPreferences() {
  return clone(load().preferences);
}

export function savePreference(key, value) {
  return update((state) => {
    state.preferences[key] = value;
    return clone(state.preferences);
  });
}

export function savePreferences(patch) {
  return update((state) => {
    state.preferences = { ...state.preferences, ...patch };
    return clone(state.preferences);
  });
}

/* ------------------------------------------------------------------ */
/* Dados de demonstração                                             */
/* ------------------------------------------------------------------ */
export function seedDemo() {
  stateRef = null;
  const now = new Date();
  const demoState = createDefaultState();
  demoState.meta = {
    createdAt: addDays(now, -38).toISOString(),
    firstAccessAt: addDays(now, -38).toISOString(),
    lastActiveAt: now.toISOString(),
    visitCount: 23,
    demo: true
  };
  demoState.user = {
    id: "user_demo_rafael",
    name: "Rafael Moreira",
    email: "rafael.demo@pelvicx.app",
    guest: false,
    createdAt: addDays(now, -38).toISOString(),
    consentAt: addDays(now, -38).toISOString(),
    demo: true
  };
  demoState.report = {
    purchased: true,
    purchasedAt: addDays(now, -38).toISOString(),
    creditRedeemed: true
  };
  demoState.plan = {
    tier: "performance",
    startedAt: addDays(now, -35).toISOString(),
    expiresAt: addMonths(now, 8).toISOString(),
    source: "plan"
  };
  demoState.profile = {
    goalKey: "awareness",
    goalLabel: "Consciência corporal",
    familiarityLabel: "Conhecimento básico",
    availabilityLabel: "10 min/dia",
    contentLabel: "Artigos para ler com calma",
    guidedLabel: "Sessões de 5 a 8 minutos",
    learningLabel: "Evitar erros comuns de técnica",
    summary:
      "Seu foco é construir consciência corporal com uma rotina curta e leitura tranquila.",
    updatedAt: addDays(now, -38).toISOString()
  };
  const templates = [
    { id: "primeiro-contato", title: "Primeiro contato", focus: "Respiração + percepção", duration: 132 },
    { id: "consciencia-respiratoria", title: "Consciência respiratória", focus: "Respiração + coordenação", duration: 194 },
    { id: "controle-suave", title: "Controle suave", focus: "Contração + relaxamento", duration: 238 },
    { id: "coordenacao", title: "Coordenação", focus: "Ritmo + respiração", duration: 252 },
    { id: "consistencia", title: "Consistência", focus: "Controle + tolerância", duration: 306 },
    { id: "manutencao", title: "Manutenção", focus: "Revisão + hábito", duration: 240 }
  ];
  const daysAgo = [0, 1, 2, 4, 6, 8, 9, 11, 14, 16, 19, 21, 24, 27, 29, 31];
  daysAgo.forEach((offset, index) => {
    const date = addDays(now, -offset);
    const template = templates[index % templates.length];
    demoState.sessions.push({
      id: `demo_session_${index + 1}`,
      sessionId: template.id,
      title: template.title,
      focus: template.focus,
      durationSeconds: template.duration,
      completed: true,
      date: toISODate(date),
      startedAt: new Date(date.setHours(7, 30, 0, 0)).toISOString(),
      completedAt: new Date(date.setHours(7, 36, 0, 0)).toISOString(),
      source: "trainer"
    });
  });
  const completedArticles = [
    "pelvic-floor-101",
    "body-awareness",
    "breathing-basics",
    "contract-relax",
    "coordination"
  ];
  completedArticles.forEach((id, index) => {
    demoState.articles[id] = {
      completedAt: addDays(now, -(14 - index)).toISOString()
    };
  });
  demoState.favorites = ["breathing-basics", "common-mistakes", "intimate-health"];
  demoState.achievements = [
    "first_access",
    "first_lesson",
    "first_session",
    "seven_days",
    "foundations",
    "monthly_consistency",
    "library_explorer"
  ].map((id, index) => ({
    id,
    unlockedAt: addDays(now, -(12 - index)).toISOString()
  }));
  demoState.payments = [
    {
      id: "demo_payment_report",
      productId: "report-completo-v1",
      type: "report",
      name: "Relatório educativo completo",
      amountCents: 990,
      creditCents: 0,
      status: "demo_approved",
      createdAt: addDays(now, -38).toISOString()
    },
    {
      id: "demo_payment_plan",
      productId: "plan-performance",
      type: "plan",
      name: "Plano Performance · 12 meses",
      amountCents: 18910,
      creditCents: 990,
      status: "demo_approved",
      createdAt: addDays(now, -35).toISOString()
    }
  ];
  demoState.preferences = { ...DEFAULT_PREFERENCES };
  stateRef = normalizeState(demoState);
  persist();
  dispatch("pelvicx:state", { state: clone(stateRef) });
  return getState();
}

export function exportData() {
  const state = load();
  const safe = clone(state);
  return {
    exportedAt: new Date().toISOString(),
    product: APP.name,
    version: APP.version,
    note: "Exportação demonstrativa. Respostas brutas do quiz e triagem não são persistidas.",
    data: safe
  };
}

export function deleteAllData() {
  removeRaw(APP.localKey);
  clearQuizSession();
  try {
    window.sessionStorage.removeItem(SIGNED_OUT_KEY);
  } catch {
    memory.delete(SIGNED_OUT_KEY);
  }
  stateRef = null;
  dispatch("pelvicx:state", { state: createDefaultState() });
}

export function getPreferencesOrDefault() {
  return { ...DEFAULT_PREFERENCES, ...load().preferences };
}

export const storage = Object.freeze({
  getState,
  getUser,
  hasUser,
  ensureUser,
  saveUser,
  isDemo,
  touchAccess,
  signOut,
  isSignedOut,
  clearSignedOut,
  getAccess,
  hasPlatformAccess,
  isReportPurchased,
  getAvailableCredit,
  grantReportAccess,
  activatePlan,
  getPlanInfo,
  getPayments,
  addDemoPayment,
  saveSession,
  getSessions,
  getCompletedSessions,
  getActivitySummary,
  completeArticle,
  getArticlesProgress,
  getCompletedArticleIds,
  toggleFavorite,
  getFavorites,
  getAchievements,
  getAchievementIds,
  unlockAchievement,
  getPreferences,
  savePreference,
  savePreferences,
  getPreferencesOrDefault,
  saveEducationalProfile,
  getEducationalProfile,
  hasSafetyFlag,
  saveQuizSession,
  getQuizSession,
  clearQuizSession,
  seedDemo,
  exportData,
  deleteAllData
});
