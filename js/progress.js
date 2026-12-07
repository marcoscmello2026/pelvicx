/**
 * PelvicX · Minha evolução (hábitos, não métricas clínicas)
 */
import {
  ACHIEVEMENTS,
  addDays,
  formatDateBR,
  formatDuration,
  startOfDay,
  toISODate,
  escapeHTML
} from "./config.js";
import { icon } from "./icons.js";
import { openModal } from "./ui.js";
import {
  getAchievementIds,
  getActivitySummary,
  getCompletedArticleIds,
  getCompletedSessions,
  getArticlesProgress
} from "./storage.js";

const calendarState = {
  monthOffset: 0
};
let historyExpanded = false;

function getSessionsForDate(sessions, isoDate) {
  return sessions.filter((session) => session.date === isoDate);
}

function monthData(offset = 0) {
  const base = new Date();
  base.setDate(1);
  base.setMonth(base.getMonth() + offset);
  const rawLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(base);
  return {
    year: base.getFullYear(),
    month: base.getMonth(),
    label: rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1)
  };
}

function calendarMarkup(sessions) {
  const { year, month, label } = monthData(calendarState.monthOffset);
  const today = toISODate();
  const first = new Date(year, month, 1);
  const firstWeekday = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const activityMap = new Map();
  sessions.forEach((session) => {
    if (!activityMap.has(session.date)) activityMap.set(session.date, []);
    activityMap.get(session.date).push(session);
  });
  const cells = [];

  for (let i = 0; i < firstWeekday; i += 1) {
    cells.push(`<span class="cal-day is-outside" aria-hidden="true"></span>`);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const daySessions = activityMap.get(iso) || [];
    const classes = [
      "cal-day",
      daySessions.length ? "has-activity" : "",
      iso === today ? "is-today" : ""
    ].filter(Boolean).join(" ");
    const labelText = `${day} de ${label}${daySessions.length ? `, ${daySessions.length} atividade${daySessions.length === 1 ? "" : "s"}` : ""}`;
    if (daySessions.length) {
      cells.push(`<button class="${classes}" type="button" data-cal-day="${iso}" aria-label="${escapeHTML(labelText)}">${day}</button>`);
    } else {
      cells.push(`<span class="${classes}" aria-label="${escapeHTML(labelText)}">${day}</span>`);
    }
  }
  while (cells.length % 7 !== 0) {
    cells.push(`<span class="cal-day is-outside" aria-hidden="true"></span>`);
  }

  return `
    <div class="app-card calendar-card">
      <div class="app-card__head">
        <div>
          <h3 class="app-card__title">Calendário de atividades</h3>
          <p class="app-card__sub">Dias com sessões concluídas. Toque em um dia para ver detalhes.</p>
        </div>
        <div class="calendar-nav" aria-label="Navegar entre meses">
          <button type="button" data-cal-prev aria-label="Mês anterior">${icon("chevronLeft", 14)}</button>
          <span class="calendar-nav__label">${escapeHTML(label)}</span>
          <button type="button" data-cal-next aria-label="Próximo mês" ${calendarState.monthOffset >= 0 ? "disabled" : ""}>${icon("chevronRight", 14)}</button>
        </div>
      </div>
      <div class="calendar-grid" role="grid" aria-label="Calendário de atividades de ${escapeHTML(label)}">
        ${["seg", "ter", "qua", "qui", "sex", "sáb", "dom"].map((day) => `<div class="calendar-weekday" role="columnheader">${day}</div>`).join("")}
        ${cells.join("")}
      </div>
      <div class="calendar-legend">
        <span><i></i> atividade registrada</span>
        <span><span class="badge badge--neutral" style="font-size:.47rem;padding:2px 5px">hoje</span> dia atual</span>
      </div>
    </div>
  `;
}

function chartSvg({ labels, values, ariaLabel, unit = "min" }) {
  const width = 340;
  const height = 164;
  const padX = 22;
  const padTop = 18;
  const padBottom = 32;
  const chartHeight = height - padTop - padBottom;
  const max = Math.max(1, ...values);
  const gap = 8;
  const barWidth = Math.max(10, (width - padX * 2 - gap * (values.length - 1)) / values.length);
  const bars = values.map((value, index) => {
    const x = padX + index * (barWidth + gap);
    const h = Math.max(2, (value / max) * chartHeight);
    const y = padTop + chartHeight - h;
    const today = index === values.length - 1;
    return `
      <rect x="${x}" y="${y}" width="${barWidth}" height="${h}" rx="3" fill="${today ? "rgba(239,68,68,.82)" : "rgba(239,68,68,.36)"}">
        <title>${escapeHTML(labels[index])}: ${value} ${unit}</title>
      </rect>
      <text x="${x + barWidth / 2}" y="${height - 11}" text-anchor="middle" class="chart-axis">${escapeHTML(labels[index])}</text>
    `;
  }).join("");

  const gridLines = [0, 0.5, 1].map((ratio) => {
    const y = padTop + chartHeight * ratio;
    return `<line x1="${padX}" x2="${width - padX}" y1="${y}" y2="${y}" stroke="rgba(255,255,255,.055)" stroke-dasharray="2 5"/>`;
  }).join("");

  return `
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHTML(ariaLabel)}">
      ${gridLines}
      ${bars}
      <text x="${padX}" y="${padTop - 5}" class="chart-axis">${max} min</text>
    </svg>
  `;
}

function weeklyMarkup(sessions) {
  const today = startOfDay(new Date());
  const values = [];
  const labels = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = addDays(today, -i);
    const iso = toISODate(date);
    const total = sessions
      .filter((session) => session.date === iso)
      .reduce((sum, session) => sum + (session.durationSeconds || 0), 0);
    values.push(Math.round(total / 60));
    labels.push(date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "").slice(0, 3));
  }
  const total = values.reduce((sum, value) => sum + value, 0);
  const hasData = values.some((value) => value > 0);

  return `
    <div class="app-card chart-card">
      <div class="app-card__head">
        <div>
          <h3 class="app-card__title">Gráfico semanal</h3>
          <p class="app-card__sub">Minutos de atividade nos últimos 7 dias.</p>
        </div>
        <span class="badge badge--neutral">${total} min</span>
      </div>
      ${hasData
        ? chartSvg({ labels, values, ariaLabel: `Gráfico de barras com minutos de atividade por dia nos últimos sete dias. Total: ${total} minutos.` })
        : `<div class="chart-empty">Nenhuma atividade registrada nos últimos 7 dias.<br>Seu gráfico aparece aqui após a primeira sessão.</div>`
      }
    </div>
  `;
}

function monthlyMarkup(sessions) {
  const now = new Date();
  const labels = [];
  const values = [];
  const keys = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    labels.push(new Intl.DateTimeFormat("pt-BR", { month: "short" }).format(d).replace(".", ""));
  }
  keys.forEach((key) => {
    const total = sessions
      .filter((session) => String(session.date).startsWith(key))
      .reduce((sum, session) => sum + (session.durationSeconds || 0), 0);
    values.push(Math.round(total / 60));
  });
  const total = values.reduce((sum, value) => sum + value, 0);
  const hasData = values.some((value) => value > 0);

  return `
    <div class="app-card chart-card">
      <div class="app-card__head">
        <div>
          <h3 class="app-card__title">Gráfico mensal</h3>
          <p class="app-card__sub">Minutos de atividade nos últimos 6 meses.</p>
        </div>
        <span class="badge badge--neutral">${total} min</span>
      </div>
      ${hasData
        ? chartSvg({ labels, values, ariaLabel: `Gráfico de barras com minutos de atividade por mês nos últimos seis meses. Total: ${total} minutos.` })
        : `<div class="chart-empty">Nenhuma atividade registrada nos últimos 6 meses.<br>O histórico começa na sua primeira sessão.</div>`
      }
    </div>
  `;
}

function historyMarkup(sessions) {
  if (!sessions.length) {
    return `
      <div class="app-card history-card">
        <div class="app-card__head">
          <div><h3 class="app-card__title">Histórico de sessões</h3><p class="app-card__sub">Atividades concluídas no Trainer.</p></div>
        </div>
        <div class="empty-state" style="padding:34px 20px">
          <div class="empty-state__icon">${icon("train", 22)}</div>
          <h4>Nenhuma sessão concluída.</h4>
          <p>Quando você finalizar uma sessão demonstrativa, ela aparecerá aqui.</p>
          <a class="btn btn--secondary btn--sm" href="#/treinar">Abrir Trainer</a>
        </div>
      </div>
    `;
  }
  const visible = historyExpanded ? sessions : sessions.slice(0, 6);
  return `
    <div class="app-card history-card">
      <div class="app-card__head">
        <div><h3 class="app-card__title">Histórico de sessões</h3><p class="app-card__sub">${sessions.length} atividade${sessions.length === 1 ? "" : "s"} concluída${sessions.length === 1 ? "" : "s"}.</p></div>
      </div>
      <div class="history-list">
        ${visible.map((session) => `
          <button class="history-item" type="button" data-session-open="${session.id}" style="width:100%;text-align:left">
            <span class="history-item__icon">${icon("train", 14)}</span>
            <span class="history-item__copy"><strong>${escapeHTML(session.title)}</strong><span>${formatDateBR(session.date)} · ${formatDuration(session.durationSeconds)}</span></span>
            <span class="history-item__status">${icon("check", 11)} concluída</span>
          </button>
        `).join("")}
      </div>
      ${sessions.length > 6 ? `
        <div class="history-more">
          <button class="text-link" type="button" data-history-toggle>${historyExpanded ? "Mostrar menos" : "Mostrar histórico completo"} ${icon(historyExpanded ? "chevronUp" : "chevronDown", 13)}</button>
        </div>
      ` : ""}
    </div>
  `;
}

function completedContentMarkup(ctx, completedIds) {
  const articles = ctx.data.articles.articles;
  const progress = getArticlesProgress();
  const completed = completedIds
    .map((id) => {
      const article = articles.find((item) => item.id === id);
      return article ? { ...article, completedAt: progress[id]?.completedAt } : null;
    })
    .filter(Boolean)
    .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)));

  return `
    <div class="app-card completed-content">
      <div class="app-card__head" style="padding:0 0 6px">
        <div><h3 class="app-card__title">Conteúdos concluídos</h3><p class="app-card__sub">${completed.length} conteúdo${completed.length === 1 ? "" : "s"} na Academy.</p></div>
        <a class="text-link" href="#/aprender/biblioteca">Abrir ${icon("chevronRight", 12)}</a>
      </div>
      ${completed.length ? `
        <div class="completed-list">
          ${completed.slice(0, historyExpanded ? completed.length : 5).map((article) => `
            <a class="completed-row" href="#/aprender/artigo/${article.id}">
              ${icon("checkCircle", 13)}
              <span>${escapeHTML(article.title)}</span>
              <small>${article.completedAt ? formatDateBR(article.completedAt) : "Concluído"}</small>
            </a>
          `).join("")}
        </div>
      ` : `
        <div class="empty-state" style="padding:26px 8px">
          <div class="empty-state__icon">${icon("bookOpen", 22)}</div>
          <h4>Nenhum conteúdo concluído.</h4>
          <p>Marque um artigo como concluído na Academy para acompanhar seu aprendizado.</p>
          <a class="btn btn--secondary btn--sm" href="#/aprender/biblioteca">Explorar Academy</a>
        </div>
      `}
    </div>
  `;
}

function achievementsMarkup() {
  const unlocked = new Set(getAchievementIds());
  return `
    <div class="app-card achievement-section">
      <div class="app-card__head" style="padding:0 0 4px">
        <div><h3 class="app-card__title">Suas conquistas</h3><p class="app-card__sub">${unlocked.size} de ${ACHIEVEMENTS.length} desbloqueadas. Hábitos, não comparações.</p></div>
        <span class="badge badge--neutral">${unlocked.size}/${ACHIEVEMENTS.length}</span>
      </div>
      <div class="achievement-grid">
        ${ACHIEVEMENTS.map((achievement) => {
          const active = unlocked.has(achievement.id);
          return `
            <div class="achievement-card ${active ? "is-unlocked" : ""}" title="${escapeHTML(achievement.description)}">
              <span class="achievement-card__icon">${icon(achievement.icon, 16)}</span>
              <strong>${escapeHTML(achievement.title)}</strong>
              <span>${escapeHTML(active ? achievement.description : "Ainda não desbloqueada")}</span>
              ${!active ? `<span class="achievement-card__lock">${icon("lock", 11)}</span>` : ""}
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;
}

function openSessionDetails(session) {
  const modal = openModal({
    title: session.title,
    subtitle: `${formatDateBR(session.date)} · ${formatDuration(session.durationSeconds)}`,
    content: `
      <div class="report-fact" style="margin-bottom:10px"><span>Atividade</span><strong>Sessão guiada demonstrativa</strong></div>
      <div class="report-fact" style="margin-bottom:10px"><span>Foco</span><strong>${escapeHTML(session.focus || "Prática guiada")}</strong></div>
      <div class="report-fact" style="margin-bottom:10px"><span>Duração registrada</span><strong>${formatDuration(session.durationSeconds)}</strong></div>
      <div class="report-fact"><span>Status</span><strong style="color:#6EE7B7">Concluída</strong></div>
      <div class="note" style="margin-top:16px">
        ${icon("info", 15)}
        <span>Estes dados representam atividade registrada na demonstração, não evolução clínica, força muscular ou resultado sexual.</span>
      </div>
    `,
    footer: `<button class="btn btn--secondary" type="button" data-details-close>Fechar</button>`,
    size: "440"
  });
  modal.modal.querySelector("[data-details-close]")?.addEventListener("click", () => modal.close());
}

function openDayDetails(isoDate, sessions) {
  const daySessions = getSessionsForDate(sessions, isoDate);
  const modal = openModal({
    title: formatDateBR(`${isoDate}T12:00:00`),
    subtitle: `${daySessions.length} atividade${daySessions.length === 1 ? "" : "s"} registrada${daySessions.length === 1 ? "" : "s"}.`,
    content: `
      <div class="history-list" style="margin:0 -8px">
        ${daySessions.map((session) => `
          <div class="history-item" style="padding-inline:8px">
            <span class="history-item__icon">${icon("train", 14)}</span>
            <span class="history-item__copy"><strong>${escapeHTML(session.title)}</strong><span>${formatDuration(session.durationSeconds)} · ${escapeHTML(session.focus || "Prática guiada")}</span></span>
          </div>
        `).join("")}
      </div>
      <div class="note" style="margin-top:12px">${icon("info", 14)}<span>Registro de atividade da plataforma. Não representa avaliação clínica.</span></div>
    `,
    footer: `<button class="btn btn--secondary" type="button" data-details-close>Fechar</button>`,
    size: "440"
  });
  modal.modal.querySelector("[data-details-close]")?.addEventListener("click", () => modal.close());
}

export function renderProgress(appView, ctx) {
  if (!ctx.access.active) {
    appView.innerHTML = `
      <div class="progress-view">
        <div class="page-head">
          <div class="page-head__copy">
            <span class="page-head__kicker">${icon("chart", 13)} Minha evolução</span>
            <h2>Hábitos em movimento.</h2>
            <p>Ative o acesso para acompanhar seu calendário, histórico e conquistas.</p>
          </div>
        </div>
        <div class="access-wall">
          <span class="icon-tile icon-tile--red">${icon("chart", 25)}</span>
          <span class="eyebrow eyebrow--plain">Painel de evolução</span>
          <h2 style="margin-top:12px">Seu histórico começa com uma atividade.</h2>
          <p>Ative um plano para liberar o painel de evolução, gráficos de atividade e conquistas.</p>
          <div class="access-wall__actions">
            <a class="btn btn--primary" href="planos.html">Conhecer os planos ${icon("arrowRight", 17, "icon--arrow")}</a>
            <a class="btn btn--secondary" href="relatorio.html">Abrir meu relatório</a>
          </div>
        </div>
      </div>
    `;
    return;
  }

  const sessions = getCompletedSessions();
  const summary = getActivitySummary();
  const totalProgram = ctx.data.programs.program.totalSessions || 24;
  const completionRate = Math.min(100, Math.round((sessions.length / totalProgram) * 100));
  const last30 = sessions.filter((session) => {
    const date = new Date(`${session.date}T12:00:00`);
    return date >= addDays(startOfDay(new Date()), -29);
  });
  const recentDays = new Set(last30.map((session) => session.date)).size;
  const completedIds = getCompletedArticleIds();
  const totalMinutes = Math.round(summary.totalSeconds / 60);

  appView.innerHTML = `
    <div class="progress-view">
      <div class="page-head">
        <div class="page-head__copy">
          <span class="page-head__kicker">${icon("chart", 13)} Minha evolução</span>
          <h2>Hábitos em movimento.</h2>
          <p>Indicadores de atividade da plataforma — não de força muscular, melhora clínica ou desempenho.</p>
        </div>
        <div class="page-head__actions">
          <a class="btn btn--secondary btn--sm" href="#/treinar">${icon("train", 14)} Nova sessão</a>
        </div>
      </div>

      ${ctx.safetyFlag ? `
        <div class="app-alert app-alert--red">
          ${icon("alert", 16)}
          <span><strong>Sua triagem pede avaliação antes de fortalecimento.</strong> Os números abaixo refletem apenas atividades já registradas nesta demonstração.</span>
        </div>
      ` : ""}

      <div class="progress-stat-grid">
        <article class="progress-stat">
          <div class="progress-stat__top"><span class="progress-stat__icon">${icon("clock", 15)}</span><span class="badge badge--neutral">total</span></div>
          <strong class="progress-stat__value">${totalMinutes}<small style="font-size:.7rem;color:var(--text-muted);margin-left:3px">min</small></strong>
          <span class="progress-stat__label">Tempo de atividade</span>
          <span class="progress-stat__hint">sessões concluídas</span>
        </article>
        <article class="progress-stat">
          <div class="progress-stat__top"><span class="progress-stat__icon">${icon("checkCircle", 15)}</span></div>
          <strong class="progress-stat__value">${sessions.length}</strong>
          <span class="progress-stat__label">Sessões concluídas</span>
          <span class="progress-stat__hint">de ${totalProgram} no ciclo demonstrativo</span>
        </article>
        <article class="progress-stat">
          <div class="progress-stat__top"><span class="progress-stat__icon">${icon("target", 15)}</span></div>
          <strong class="progress-stat__value">${completionRate}%</strong>
          <span class="progress-stat__label">Conclusão do ciclo</span>
          <span class="progress-stat__hint">atividade, não evolução clínica</span>
        </article>
        <article class="progress-stat">
          <div class="progress-stat__top"><span class="progress-stat__icon">${icon("calendar", 15)}</span></div>
          <strong class="progress-stat__value">${recentDays}<small style="font-size:.7rem;color:var(--text-muted);margin-left:3px">dias</small></strong>
          <span class="progress-stat__label">Consistência</span>
          <span class="progress-stat__hint">dias ativos nos últimos 30</span>
        </article>
      </div>

      <div class="progress-main-grid">
        ${calendarMarkup(sessions)}
        ${weeklyMarkup(sessions)}
      </div>

      <div class="progress-main-grid">
        ${monthlyMarkup(sessions)}
        ${achievementsMarkup()}
      </div>

      <div class="progress-main-grid">
        ${historyMarkup(sessions)}
        ${completedContentMarkup(ctx, completedIds)}
      </div>

      <p class="text-xs text-muted" style="margin-top:16px;line-height:1.65">
        Nenhum indicador desta página representa percentual de força pélvica, melhora sexual ou resultado urinário.
        Os dados são registros de uso da plataforma e podem ser exportados ou apagados no perfil.
      </p>
    </div>
  `;

  appView.querySelector("[data-cal-prev]")?.addEventListener("click", () => {
    calendarState.monthOffset -= 1;
    rerender();
  });
  appView.querySelector("[data-cal-next]")?.addEventListener("click", () => {
    if (calendarState.monthOffset >= 0) return;
    calendarState.monthOffset += 1;
    rerender();
  });
  appView.querySelectorAll("[data-cal-day]").forEach((button) => {
    button.addEventListener("click", () => {
      const iso = button.dataset.calDay;
      openDayDetails(iso, sessions);
    });
  });
  appView.querySelectorAll("[data-session-open]").forEach((button) => {
    button.addEventListener("click", () => {
      const session = sessions.find((item) => item.id === button.dataset.sessionOpen);
      if (session) openSessionDetails(session);
    });
  });
  appView.querySelector("[data-history-toggle]")?.addEventListener("click", () => {
    historyExpanded = !historyExpanded;
    rerender();
  });

  function rerender() {
    const scrollY = window.scrollY;
    renderProgress(appView, ctx);
    window.scrollTo({ top: scrollY, behavior: "auto" });
  }
}
