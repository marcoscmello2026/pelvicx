/**
 * PelvicX · Dashboard
 */
import {
  ACCESS_LABELS,
  ACHIEVEMENTS,
  ACHIEVEMENT_BY_ID,
  STAGES,
  addDays,
  escapeHTML,
  firstName,
  formatDateBR,
  formatMinutes,
  greeting,
  isSameDay,
  sessionMinutesLabel,
  startOfDay,
  toISODate
} from "./config.js";
import { icon } from "./icons.js";
import {
  getActivitySummary,
  getAchievementIds,
  getCompletedArticleIds,
  getCompletedSessions,
  getEducationalProfile
} from "./storage.js";
import { openTrainerSession } from "./trainer.js";

function weekDays(sessions) {
  const now = new Date();
  const offset = (now.getDay() + 6) % 7;
  const monday = addDays(startOfDay(now), -offset);
  const done = new Set(sessions.map((session) => session.date));
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return {
      date,
      label: date
        .toLocaleDateString("pt-BR", { weekday: "short" })
        .replace(".", "")
        .slice(0, 3)
        .toUpperCase(),
      day: date.getDate(),
      done: done.has(toISODate(date)),
      today: isSameDay(date, now)
    };
  });
}

function stageStatus(completedIds) {
  let currentIndex = STAGES.length - 1;
  let found = false;
  for (let i = 0; i < STAGES.length; i += 1) {
    const complete = STAGES[i].lessonIds.every((id) => completedIds.includes(id));
    if (!complete) {
      currentIndex = i;
      found = true;
      break;
    }
  }
  if (!found && STAGES.every((stage) => stage.lessonIds.every((id) => completedIds.includes(id)))) {
    currentIndex = STAGES.length - 1;
    found = false;
  }
  const completedLessons = STAGES.reduce(
    (sum, stage) => sum + stage.lessonIds.filter((id) => completedIds.includes(id)).length,
    0
  );
  const totalLessons = STAGES.reduce((sum, stage) => sum + stage.lessonIds.length, 0);
  return {
    currentIndex,
    allComplete: !found,
    completedLessons,
    totalLessons,
    percent: Math.round((completedLessons / totalLessons) * 100)
  };
}

function nextSessionInfo(ctx) {
  const program = ctx.data.programs.program;
  const sessions = ctx.data.programs.sessions;
  const completedCount = getCompletedSessions().length;
  const sequence = program.sessionSequence || sessions.map((s) => s.id);
  const sessionId = sequence[completedCount % sequence.length] || sessions[0].id;
  const session = sessions.find((item) => item.id === sessionId) || sessions[0];
  return { session, completedCount };
}

function ringSvg(percent, size = 168, stroke = 6) {
  const radius = (size - stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(100, Math.max(0, percent)) / 100);
  return `
    <svg viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="${stroke}"/>
      <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="#EF4444" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" style="transition:stroke-dashoffset 1s var(--ease-out)"/>
    </svg>
  `;
}

function renderPlanCard(ctx) {
  const access = ctx.access;
  if (!access.active) {
    return `
      <div class="app-card plan-status-card">
        <div class="plan-status-card__head">
          <span class="plan-status-card__icon">${icon("lock", 17)}</span>
          <span class="badge badge--neutral">inativo</span>
        </div>
        <h3>Sem plano ativo.</h3>
        <p>Escolha um plano para liberar a jornada, o Trainer e a Academy.</p>
        <div class="plan-status-card__meta"><span>Jornada</span><span>Trainer</span><span>Academy</span></div>
        <div class="plan-status-card__action">
          <a class="btn btn--primary btn--sm" href="planos.html">Conhecer os planos ${icon("arrowRight", 15)}</a>
        </div>
      </div>
    `;
  }

  const isTrial = access.tier === "report";
  return `
    <div class="app-card plan-status-card">
      <div class="plan-status-card__head">
        <span class="plan-status-card__icon">${icon(isTrial ? "clock" : "sparkles", 17)}</span>
        <span class="badge ${isTrial ? "badge--warning" : "badge--success"}"><span class="dot"></span>${isTrial ? "experiência" : "ativo"}</span>
      </div>
      <h3>${escapeHTML(ACCESS_LABELS[access.tier] || "Acesso ativo")}</h3>
      <p>${isTrial ? "Seu acesso introdutório está ativo. Aproveite para explorar os fundamentos e uma sessão guiada." : "Seu acesso completo está ativo. Todos os recursos da plataforma estão disponíveis."}</p>
      <div class="plan-status-card__meta">
        <span>${access.daysLeft} dia${access.daysLeft === 1 ? "" : "s"} restante${access.daysLeft === 1 ? "" : "s"}</span>
        <span>Sem renovação automática</span>
      </div>
      <div class="plan-status-card__expiry">
        <span>Válido até</span>
        <strong>${formatDateBR(access.expiresAt)}</strong>
      </div>
      <div class="plan-status-card__action">
        <a class="btn ${isTrial ? "btn--primary" : "btn--secondary"} btn--sm btn--block" href="planos.html">
          ${isTrial ? "Continuar com um plano" : "Gerenciar meu plano"} ${icon("arrowRight", 15)}
        </a>
      </div>
    </div>
  `;
}

function renderAccessWall(ctx) {
  const reportPurchased = ctx.access.reportPurchased;
  return `
    <div class="access-wall">
      <span class="icon-tile icon-tile--red">${icon("lock", 25)}</span>
      <span class="eyebrow eyebrow--plain">Acesso à plataforma</span>
      <h2 style="margin-top:12px">Seu próximo passo começa aqui.</h2>
      <p>Ative um plano para acessar a jornada completa, o PelvicX Trainer e a Academy. Se você já desbloqueou o relatório, sua experiência introdutória pode estar disponível.</p>
      <div class="access-wall__actions">
        <a class="btn btn--primary" href="planos.html">Conhecer os planos ${icon("arrowRight", 17, "icon--arrow")}</a>
        <a class="btn btn--secondary" href="relatorio.html">${reportPurchased ? "Abrir meu relatório" : "Desbloquear meu relatório"}</a>
      </div>
      <p class="access-wall__note">Pagamento simulado nesta demonstração. Nenhuma cobrança real é realizada.</p>
    </div>
    <div class="trainer-about">
      <div class="app-card trainer-about__card">
        <h3>${icon("book", 16)} Jornada educativa</h3>
        <p>Quatro etapas para entender o corpo, a respiração e a prática guiada com critério.</p>
      </div>
      <div class="app-card trainer-about__card">
        <h3>${icon("train", 16)} PelvicX Trainer</h3>
        <p>Sessões demonstrativas com pausa, áudio opcional e encerramento imediato.</p>
      </div>
    </div>
  `;
}

function renderDashboard(appView, ctx) {
  const profile = getEducationalProfile();
  const user = ctx.user;
  const summary = getActivitySummary();
  const completedSessions = getCompletedSessions();
  const totalProgram = ctx.data.programs.program.totalSessions || 24;
  const programPercent = Math.min(100, Math.round((completedSessions.length / totalProgram) * 100));
  const completedArticleIds = getCompletedArticleIds();
  const stageInfo = stageStatus(completedArticleIds);
  const stage = STAGES[stageInfo.currentIndex];
  const next = nextSessionInfo(ctx);
  const week = weekDays(completedSessions);
  const name = firstName(user?.name || "");

  const unlockedIds = getAchievementIds();
  const recentAchievements = [...unlockedIds]
    .reverse()
    .slice(0, 3)
    .map((id) => ACHIEVEMENT_BY_ID[id])
    .filter(Boolean);
  const allArticles = ctx.data.articles.articles;
  const recommended = [...allArticles]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .filter((article) => !completedArticleIds.includes(article.id))
    .slice(0, 2);
  const recommendations = recommended.length
    ? recommended
    : allArticles.slice(0, 2);
  const startDisabled = ctx.safetyFlag;

  const weekActivity = week.filter((day) => day.done).length;
  const totalMinutes = Math.round(summary.totalSeconds / 60);

  appView.innerHTML = `
    <div class="app-view">
      <div class="dash-head">
        <div class="dash-greeting">
          <div class="dash-greeting__meta">
            <span>${new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "2-digit", month: "long" }).format(new Date())}</span>
            ${ctx.demo ? `<span class="badge badge--demo">dados de exemplo</span>` : ""}
          </div>
          <h2>${greeting()}, ${escapeHTML(name || "bem-vindo")}.</h2>
          <p>${ctx.access.active ? "Seu próximo passo está pronto. Faça no seu ritmo e respeite o descanso." : "Sua conta está pronta. Falta apenas liberar o acesso à plataforma."}</p>
        </div>
        <div class="dash-head__actions">
          <a class="btn btn--secondary btn--sm" href="relatorio.html">${icon("fileText", 15)} Meu relatório</a>
          ${ctx.access.active
            ? `<a class="btn btn--primary btn--sm" href="#/treinar">${icon("train", 15)} Abrir Trainer</a>`
            : `<a class="btn btn--primary btn--sm" href="planos.html">${icon("sparkles", 15)} Conhecer os planos</a>`
          }
        </div>
      </div>

      ${ctx.safetyFlag ? `
        <div class="app-alert app-alert--red">
          ${icon("alert", 16)}
          <span><strong>Sua triagem de segurança indicou um ponto de atenção.</strong> Procure avaliação profissional antes de exercícios de fortalecimento. Você ainda pode ler o conteúdo educativo, mas o início de sessões está bloqueado nesta sessão do navegador.</span>
        </div>
      ` : ""}

      ${ctx.user?.guest && !ctx.user?.email ? `
        <div class="app-alert" style="border-color:var(--line);background:rgba(255,255,255,.025);color:var(--text-muted)">
          ${icon("user", 16)}
          <span><strong style="color:var(--text-soft)">Complete seu perfil quando quiser.</strong> Seu acesso já está ativo neste navegador. Adicione seu nome e e-mail no perfil para personalizar a experiência. <a href="#/perfil" style="color:#FCA5A5;text-decoration:underline;text-underline-offset:3px">Completar perfil</a></span>
        </div>
      ` : ""}

      ${!ctx.access.active ? renderAccessWall(ctx) : `
        <div class="dash-hero-grid">
          <section class="session-hero">
            <div class="session-hero__top">
              <span class="session-hero__badge"><span class="dot"></span> Sessão de hoje</span>
              <span class="badge badge--neutral">${escapeHTML(stage.title)}</span>
            </div>
            <div>
              <h3>${escapeHTML(next.session.title)}</h3>
              <p class="session-hero__desc">${escapeHTML(next.session.description)}</p>
              <div class="session-hero__meta">
                <span>${icon("clock", 13)} ${sessionMinutesLabel(next.session)}</span>
                <span>${icon("layers", 13)} ${next.session.sets} séries · ${next.session.reps} repetições</span>
                <span>${icon("circleDot", 13)} ${escapeHTML(next.session.level)}</span>
              </div>
            </div>
            <div>
              <div class="session-hero__actions">
                <button class="btn btn--primary" type="button" data-start-session="${next.session.id}" ${startDisabled ? "disabled" : ""}>
                  ${icon("play", 17)} Iniciar sessão de hoje
                </button>
                <a class="btn btn--secondary" href="#/treinar">Ver todas as sessões</a>
              </div>
              <p class="session-hero__note">${startDisabled ? "Início bloqueado pela triagem de segurança." : "Tempos demonstrativos. Você pode pausar ou encerrar a qualquer momento."}</p>
            </div>
          </section>

          <aside class="journey-ring-card">
            <span class="journey-ring-card__label">Progresso do programa</span>
            <div class="ring-meter">
              ${ringSvg(programPercent)}
              <div class="ring-meter__center">
                <strong>${programPercent}%</strong>
                <span>do ciclo</span>
              </div>
            </div>
            <div>
              <h4>${completedSessions.length} de ${totalProgram} sessões</h4>
              <p>Ciclo demonstrativo · atividades registradas</p>
              <div class="journey-ring-card__bar">
                <div class="meter-row"><span>Seu aprendizado</span><span>${stageInfo.percent}%</span></div>
                <div class="progress progress--thin"><div class="progress__bar" style="width:${stageInfo.percent}%"></div></div>
              </div>
            </div>
          </aside>
        </div>

        <div class="stat-grid">
          <article class="stat-card">
            <div class="stat-card__top"><span class="stat-card__icon is-red">${icon("calendar", 16)}</span></div>
            <strong class="stat-card__value">${summary.activeDays}</strong>
            <span class="stat-card__label">Dias de atividade</span>
            <span class="stat-card__hint">dias com sessão concluída</span>
          </article>
          <article class="stat-card">
            <div class="stat-card__top"><span class="stat-card__icon">${icon("flame", 16)}</span></div>
            <strong class="stat-card__value">${summary.streak}<small>dias</small></strong>
            <span class="stat-card__label">Sequência atual</span>
            <span class="stat-card__hint">sem pressão de constância diária</span>
          </article>
          <article class="stat-card">
            <div class="stat-card__top"><span class="stat-card__icon">${icon("checkCircle", 16)}</span></div>
            <strong class="stat-card__value">${summary.totalSessions}</strong>
            <span class="stat-card__label">Sessões concluídas</span>
            <span class="stat-card__hint">atividades registradas</span>
          </article>
          <article class="stat-card">
            <div class="stat-card__top"><span class="stat-card__icon">${icon("clock", 16)}</span></div>
            <strong class="stat-card__value">${totalMinutes}<small>min</small></strong>
            <span class="stat-card__label">Tempo total</span>
            <span class="stat-card__hint">tempo de atividade na plataforma</span>
          </article>
        </div>

        <div class="dash-content-grid">
          <div>
            <div class="app-card week-card">
              <div class="app-card__head">
                <div>
                  <h3 class="app-card__title">Sua semana</h3>
                  <p class="app-card__sub">Atividade registrada de segunda a domingo.</p>
                </div>
                <a class="text-link" href="#/evolucao">Ver evolução ${icon("chevronRight", 13)}</a>
              </div>
              <div class="week-strip">
                ${week.map((day) => `
                  <div class="week-day ${day.done ? "is-done" : ""} ${day.today ? "is-today" : ""}">
                    <span>${day.label}</span>
                    <strong>${day.day}</strong>
                    <i></i>
                  </div>
                `).join("")}
              </div>
              <div class="week-card__footer">
                <span><strong>${weekActivity}</strong> atividade${weekActivity === 1 ? "" : "s"} nesta semana</span>
                <span>${formatMinutes(summary.totalSeconds)} no total</span>
              </div>
            </div>

            <div class="app-card recommend-card" style="margin-top:12px">
              <div class="app-card__head">
                <div>
                  <h3 class="app-card__title">Recomendado para você</h3>
                  <p class="app-card__sub">Conteúdos educativos alinhados à sua jornada.</p>
                </div>
                <a class="text-link" href="#/aprender/biblioteca">Abrir Academy ${icon("chevronRight", 13)}</a>
              </div>
              <div class="recommended-list">
                ${recommendations.map((article) => `
                  <a class="reco-item" href="#/aprender/artigo/${article.id}">
                    <span class="reco-item__cover"><img src="${article.cover}" alt="" loading="lazy" width="70" height="62"></span>
                    <span class="reco-item__body">
                      <span>${escapeHTML(article.category)}</span>
                      <strong>${escapeHTML(article.title)}</strong>
                      <small>${icon("clock", 11)} ${article.readTime} min de leitura</small>
                    </span>
                  </a>
                `).join("")}
              </div>
            </div>
          </div>

          <div>
            ${renderPlanCard(ctx)}
            <div class="app-card achievements-mini" style="margin-top:12px">
              <div class="app-card__head">
                <div>
                  <h3 class="app-card__title">Conquistas</h3>
                  <p class="app-card__sub">${unlockedIds.length} de ${ACHIEVEMENTS.length} desbloqueadas.</p>
                </div>
                <a class="text-link" href="#/evolucao">Ver todas ${icon("chevronRight", 13)}</a>
              </div>
              <div class="app-card__body" style="padding-top:6px">
                ${recentAchievements.length ? recentAchievements.map((achievement) => `
                  <div class="achievement-row is-unlocked">
                    <span class="achievement-row__icon">${icon(achievement.icon, 15)}</span>
                    <span class="achievement-row__copy"><strong>${escapeHTML(achievement.title)}</strong><span>${escapeHTML(achievement.description)}</span></span>
                    <span class="achievement-row__check">${icon("check", 14)}</span>
                  </div>
                `).join("") : `
                  <div class="empty-state" style="padding:20px 8px">
                    <div class="empty-state__icon">${icon("award", 22)}</div>
                    <h4>Comece a desbloquear</h4>
                    <p>Conclua um conteúdo ou uma sessão para registrar sua primeira conquista.</p>
                  </div>
                `}
              </div>
            </div>
          </div>
        </div>

        <div class="app-card journey-strip">
          <div class="journey-strip__head">
            <div>
              <h3>Sua jornada</h3>
              <p>${escapeHTML(stage.subtitle)}</p>
            </div>
            <a class="text-link" href="#/aprender/jornada">Abrir jornada ${icon("chevronRight", 13)}</a>
          </div>
          <div class="journey-strip__items">
            ${STAGES.map((item, index) => {
              const done = item.lessonIds.every((id) => completedArticleIds.includes(id));
              const current = index === stageInfo.currentIndex && !done;
              return `
                <a class="journey-mini ${done ? "is-done" : ""} ${current ? "is-current" : ""}" href="#/aprender/jornada">
                  <span>${done ? icon("check", 11) : String(index + 1).padStart(2, "0")}</span>
                  <strong>${escapeHTML(item.title)}</strong>
                  <small>${done ? "Concluída" : current ? "Em andamento" : "A seguir"}</small>
                </a>
              `;
            }).join("")}
          </div>
        </div>
      `}
    </div>
  `;

  const startButton = appView.querySelector("[data-start-session]");
  if (startButton && !startButton.disabled) {
    startButton.addEventListener("click", () => {
      openTrainerSession(startButton.dataset.startSession, ctx);
    });
  }
}

export { renderDashboard };
