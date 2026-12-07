/**
 * PelvicX · Configuração central
 * Dados comerciais, jornada educativa, helpers e constantes do produto.
 * Nenhum segredo, chave ou credencial deve ser colocado neste arquivo.
 */

export const APP = Object.freeze({
  name: "PelvicX",
  version: "1.0.0-demo",
  tagline: "Conheça seu corpo. Desenvolva seu controle.",
  supportEmail: "privacidade@pelvicx.app",
  sessionKey: "pelvicx:session:v1",
  localKey: "pelvicx:store:v1",
  demoMode: true
});

export const PAGES = Object.freeze({
  landing: "index.html",
  quiz: "quiz.html",
  result: "resultado.html",
  report: "relatorio.html",
  plans: "planos.html",
  login: "login.html",
  app: "app.html",
  privacy: "privacidade.html",
  terms: "termos.html"
});

export const REPORT_PRODUCT = Object.freeze({
  id: "report-completo-v1",
  type: "report",
  name: "Relatório educativo completo",
  priceCents: 990,
  displayPrice: "R$ 9,90",
  billing: "Pagamento único",
  accessDays: 3
});

export const PLANS = Object.freeze([
  {
    id: "essencial",
    type: "plan",
    name: "Essencial",
    durationMonths: 3,
    totalCents: 10000,
    monthlyCents: 3333,
    featured: false,
    tagline: "Para começar com estrutura.",
    description: "Três meses de acesso para construir e repetir os fundamentos com calma."
  },
  {
    id: "evolucao",
    type: "plan",
    name: "Evolução",
    durationMonths: 6,
    totalCents: 15600,
    monthlyCents: 2600,
    featured: false,
    tagline: "Para dar continuidade ao processo.",
    description: "Seis meses de acesso para aprofundar a rotina de aprendizado e prática guiada."
  },
  {
    id: "performance",
    type: "plan",
    name: "Performance",
    durationMonths: 12,
    totalCents: 19900,
    monthlyCents: 1658,
    featured: true,
    tagline: "Melhor custo-benefício.",
    description: "Doze meses de acesso, com o menor equivalente mensal entre os planos."
  }
]);

export const PLAN_BY_ID = Object.freeze(
  Object.fromEntries(PLANS.map((plan) => [plan.id, plan]))
);

export const PLAN_FEATURES = Object.freeze([
  "Jornada educativa completa em 4 etapas",
  "PelvicX Trainer com sessões guiadas",
  "PelvicX Academy com biblioteca e favoritos",
  "Painel de evolução e histórico de atividades",
  "Conquistas e lembretes de consistência",
  "Relatório educativo completo",
  "Atualizações da plataforma durante o acesso"
]);

export const ACCESS_LABELS = Object.freeze({
  none: "Sem plano ativo",
  report: "Experiência introdutória",
  essencial: "Plano Essencial",
  evolucao: "Plano Evolução",
  performance: "Plano Performance",
  demo: "Demonstração"
});

export const STAGES = Object.freeze([
  {
    id: "fundamentos",
    index: 1,
    title: "Fundamentos",
    subtitle: "Entenda o mapa antes de praticar.",
    description:
      "Uma base tranquila sobre anatomia básica, respiração e a diferença entre contrair e relaxar.",
    icon: "bookOpen",
    lessonIds: [
      "pelvic-floor-101",
      "body-awareness",
      "breathing-basics",
      "contract-relax"
    ]
  },
  {
    id: "consciencia",
    index: 2,
    title: "Consciência e controle",
    subtitle: "Aprenda a perceber, não a forçar.",
    description:
      "Coordenação, referências de erro e recursos educativos para uma prática mais consciente.",
    icon: "compass",
    lessonIds: ["coordination", "common-mistakes", "technique-checklist"]
  },
  {
    id: "desenvolvimento",
    index: 3,
    title: "Desenvolvimento",
    subtitle: "Construa consistência com critério.",
    description:
      "Sessões guiadas, rotina possível e progressão apenas quando fizer sentido para você.",
    icon: "activity",
    lessonIds: ["guided-sessions", "consistency", "progression"]
  },
  {
    id: "manutencao",
    index: 4,
    title: "Manutenção",
    subtitle: "Transforme aprendizado em hábito.",
    description:
      "Revisão dos fundamentos, construção de hábitos e uma rotina sustentável de manutenção.",
    icon: "refresh",
    lessonIds: ["fundamentals-review", "habit-building", "maintenance-routine"]
  }
]);

export const ACHIEVEMENTS = Object.freeze([
  {
    id: "first_access",
    title: "Primeiro acesso",
    description: "Você entrou na plataforma pela primeira vez.",
    icon: "sparkles"
  },
  {
    id: "first_lesson",
    title: "Primeiro aprendizado",
    description: "Concluiu seu primeiro conteúdo na Academy.",
    icon: "bookOpen"
  },
  {
    id: "first_session",
    title: "Primeira sessão",
    description: "Concluiu uma sessão guiada no Trainer.",
    icon: "play"
  },
  {
    id: "seven_days",
    title: "Sete dias de aprendizado",
    description: "Registrou atividade em sete dias diferentes.",
    icon: "calendar"
  },
  {
    id: "foundations",
    title: "Fundamentos concluídos",
    description: "Completou todos os conteúdos da Etapa 1.",
    icon: "award"
  },
  {
    id: "monthly_consistency",
    title: "Consistência mensal",
    description: "Registrou atividades em 12 dias dentro de 30 dias.",
    icon: "flame"
  },
  {
    id: "library_explorer",
    title: "Biblioteca explorada",
    description: "Concluiu cinco conteúdos na PelvicX Academy.",
    icon: "layers"
  }
]);

export const ACHIEVEMENT_BY_ID = Object.freeze(
  Object.fromEntries(ACHIEVEMENTS.map((item) => [item.id, item]))
);

export const DEFAULT_PREFERENCES = Object.freeze({
  audio: true,
  vibration: true,
  reminders: true,
  reducedMotion: false,
  textSize: "normal",
  discreetNotifications: true
});

export const CONTENT_NOTICE =
  "Conteúdo educativo demonstrativo, pendente de revisão por profissional de fisioterapia pélvica. Não constitui diagnóstico, prescrição ou orientação clínica individual.";

export const SAFETY_NOTICE =
  "Este quiz não realiza diagnóstico e não estima força muscular. Em caso de dor, dificuldade para relaxar ou sintomas urinários, procure avaliação de um profissional de saúde antes de iniciar exercícios de fortalecimento.";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

export function brl(cents, options = {}) {
  const value = Number(cents || 0) / 100;
  return value.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    ...options
  });
}

export function formatDateBR(date, options = {}) {
  if (!date) return "—";
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options
  });
}

export function formatDateShort(date) {
  if (!date) return "—";
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export function formatWeekday(date, style = "long") {
  return new Intl.DateTimeFormat("pt-BR", { weekday: style }).format(
    date instanceof Date ? date : new Date(date)
  );
}

export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins >= 60) {
    const hours = Math.floor(mins / 60);
    const rest = mins % 60;
    return `${hours}h${rest ? ` ${rest}min` : ""}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function formatMinutes(totalSeconds) {
  const minutes = Math.round((Number(totalSeconds) || 0) / 60);
  return `${minutes} min`;
}

export function sessionDurationSeconds(session) {
  if (!session) return 0;
  const prep = Number(session.prepSeconds) || 0;
  const sets = Number(session.sets) || 1;
  const reps = Number(session.reps) || 1;
  const hold = Number(session.holdSeconds) || 0;
  const relax = Number(session.relaxSeconds) || 0;
  const setRest = Number(session.setRestSeconds) || 0;
  const finish = Number(session.finishSeconds) || 0;
  return prep + sets * reps * (hold + relax) + Math.max(0, sets - 1) * setRest + finish;
}

export function sessionMinutesLabel(session) {
  const seconds = sessionDurationSeconds(session);
  return `${Math.max(1, Math.ceil(seconds / 60))} min`;
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function addMonths(date, months) {
  const d = new Date(date);
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() < day) d.setDate(0);
  return d;
}

export function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function isSameDay(a, b) {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

export function toISODate(date = new Date()) {
  const d = startOfDay(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function daysBetween(a, b) {
  const diff = startOfDay(b).getTime() - startOfDay(a).getTime();
  return Math.round(diff / 86400000);
}

export function daysLeft(isoDate) {
  if (!isoDate) return 0;
  const diff = new Date(isoDate).getTime() - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) return 0;
  return Math.ceil(diff / 86400000);
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value) || 0));
}

export function safeParse(value, fallback = null) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "PX";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function firstName(name = "") {
  return String(name).trim().split(/\s+/)[0] || "";
}

export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

export function debounce(fn, wait = 180) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

export function uid(prefix = "px") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function wait(ms = 500) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getQueryParam(key) {
  return new URLSearchParams(window.location.search).get(key);
}

export function slugify(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function activeDays(sessions = []) {
  return [...new Set(sessions.map((session) => session.date).filter(Boolean))].sort();
}

export function computeStreak(sessions = []) {
  const days = activeDays(sessions);
  if (!days.length) return 0;
  const unique = new Set(days);
  let cursor = startOfDay(new Date());
  if (!unique.has(toISODate(cursor))) {
    cursor = addDays(cursor, -1);
    if (!unique.has(toISODate(cursor))) return 0;
  }
  let streak = 0;
  while (unique.has(toISODate(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export const QUIZ_STORAGE_NOTE =
  "Suas respostas do quiz ficam apenas nesta aba do navegador (sessionStorage) e não são gravadas em localStorage nem enviadas a ferramentas de anúncios.";
