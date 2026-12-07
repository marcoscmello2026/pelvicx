/**
 * PelvicX · Jornada de aprendizado
 */
import {
  STAGES,
  escapeHTML,
  formatDateShort
} from "./config.js";
import { icon } from "./icons.js";
import {
  getCompletedArticleIds,
  getArticlesProgress
} from "./storage.js";

function computeStages(completedIds) {
  let currentIndex = 0;
  for (let i = 0; i < STAGES.length; i += 1) {
    const complete = STAGES[i].lessonIds.every((id) => completedIds.includes(id));
    if (!complete) {
      currentIndex = i;
      break;
    }
    currentIndex = i;
  }
  const allComplete = STAGES.every((stage) => stage.lessonIds.every((id) => completedIds.includes(id)));
  return { currentIndex, allComplete };
}

export function renderJourney(appView, ctx) {
  if (!ctx.access.active) {
    appView.innerHTML = `
      <div class="learn-view">
        <div class="learn-top">
          <div class="learn-top__copy">
            <span class="page-head__kicker">${icon("book", 13)} Aprender</span>
            <h2>Sua jornada educativa.</h2>
            <p>Quatro etapas para construir repertório com calma, sem promessas clínicas.</p>
          </div>
        </div>
        <div class="access-wall">
          <span class="icon-tile icon-tile--red">${icon("lock", 25)}</span>
          <span class="eyebrow eyebrow--plain">Jornada de aprendizado</span>
          <h2 style="margin-top:12px">A jornada completa faz parte do plano.</h2>
          <p>Ative um plano para desbloquear as quatro etapas, os conteúdos internos, favoritos e o indicador de conclusão.</p>
          <div class="access-wall__actions">
            <a class="btn btn--primary" href="planos.html">Conhecer os planos ${icon("arrowRight", 17, "icon--arrow")}</a>
            <a class="btn btn--secondary" href="relatorio.html">Abrir meu relatório</a>
          </div>
        </div>
      </div>
    `;
    return;
  }

  const completedIds = getCompletedArticleIds();
  const progress = getArticlesProgress();
  const { currentIndex, allComplete } = computeStages(completedIds);
  const articles = ctx.data.articles.articles;
  const totalLessons = STAGES.reduce((sum, stage) => sum + stage.lessonIds.length, 0);
  const completedLessons = completedIds.filter((id) => articles.some((article) => article.id === id)).length;
  const overall = Math.round((completedLessons / totalLessons) * 100);
  const currentStage = STAGES[currentIndex];
  const nextArticleId = currentStage.lessonIds.find((id) => !completedIds.includes(id)) || currentStage.lessonIds[0];

  const stageStatus = (stage, index) => {
    const done = stage.lessonIds.every((id) => completedIds.includes(id));
    if (done) return "done";
    if (allComplete || index === currentIndex) return "current";
    return "locked";
  };

  appView.innerHTML = `
    <div class="learn-view">
      <div class="learn-top">
        <div class="learn-top__copy">
          <span class="page-head__kicker">${icon("compass", 13)} Sua jornada</span>
          <h2>Aprender. Perceber. Praticar.</h2>
          <p>Conclua os conteúdos para avançar de etapa. A progressão aqui é de aprendizado, não de intensidade clínica.</p>
        </div>
        <div class="learn-top__actions">
          <div class="view-tabs" role="tablist" aria-label="Áreas de aprendizado">
            <a class="view-tab is-active" href="#/aprender/jornada" role="tab" aria-selected="true">${icon("compass", 15)} Jornada</a>
            <a class="view-tab" href="#/aprender/biblioteca" role="tab" aria-selected="false">${icon("bookOpen", 15)} Academy</a>
          </div>
        </div>
      </div>

      ${ctx.safetyFlag ? `
        <div class="app-alert app-alert--red">
          ${icon("alert", 16)}
          <span><strong>Sua triagem pede avaliação profissional antes de fortalecimento.</strong> Você pode continuar lendo os conteúdos educativos, mas não use esta jornada como liberação para exercícios.</span>
        </div>
      ` : ""}

      <div class="journey-overview">
        <div class="journey-overview__copy">
          <div class="journey-overview__ring" style="--journey-progress:${overall}%"><span>${overall}%</span></div>
          <div>
            <h3>${allComplete ? "Jornada concluída" : `Etapa ${currentIndex + 1} · ${escapeHTML(currentStage.title)}`}</h3>
            <p>${allComplete ? "Você completou todos os conteúdos das quatro etapas." : escapeHTML(currentStage.subtitle)}</p>
          </div>
        </div>
        <div class="journey-overview__meta">
          <div><span>Conteúdos</span><strong>${completedLessons}/${totalLessons}</strong></div>
          <div><span>Etapas</span><strong>${STAGES.filter((stage) => stage.lessonIds.every((id) => completedIds.includes(id))).length}/${STAGES.length}</strong></div>
          <a class="btn btn--primary btn--sm" href="#/aprender/artigo/${nextArticleId}" style="align-self:center">
            ${allComplete ? "Revisar conteúdo" : "Continuar"} ${icon("arrowRight", 15)}
          </a>
        </div>
      </div>

      <div class="stage-list">
        ${STAGES.map((stage, index) => {
          const status = stageStatus(stage, index);
          const doneCount = stage.lessonIds.filter((id) => completedIds.includes(id)).length;
          const percent = Math.round((doneCount / stage.lessonIds.length) * 100);
          return `
            <article class="stage-card ${status === "done" ? "is-done" : ""} ${status === "current" ? "is-current" : ""} ${status === "locked" ? "is-locked" : ""}">
              <div class="stage-card__rail">
                <span class="stage-card__node">${status === "done" ? icon("check", 15) : status === "locked" ? icon("lock", 13) : String(stage.index).padStart(2, "0")}</span>
                <span class="stage-card__line"></span>
              </div>
              <div>
                <div class="stage-card__head">
                  <div>
                    <h3>${escapeHTML(stage.title)}</h3>
                    <p>${escapeHTML(stage.description)}</p>
                  </div>
                  <span class="stage-card__status">${status === "done" ? "Concluída" : status === "current" ? "Em andamento" : "Bloqueada"}</span>
                </div>
                <div class="stage-card__progress">
                  <div class="progress progress--thin"><div class="progress__bar" style="width:${percent}%"></div></div>
                  <span>${doneCount}/${stage.lessonIds.length} conteúdos</span>
                </div>
                <div class="lesson-list">
                  ${stage.lessonIds.map((articleId) => {
                    const article = articles.find((item) => item.id === articleId);
                    if (!article) return "";
                    const done = completedIds.includes(articleId);
                    const meta = progress[articleId];
                    const inner = `
                      <span class="lesson-row__icon">${done ? icon("check", 11) : icon("bookOpen", 10)}</span>
                      <span>${escapeHTML(article.title)}</span>
                      <span class="lesson-row__meta">${done ? `Concluído${meta?.completedAt ? ` · ${formatDateShort(meta.completedAt)}` : ""}` : `${article.readTime} min`}</span>
                    `;
                    if (status === "locked") {
                      return `<button class="lesson-row ${done ? "is-done" : ""}" type="button" disabled>${inner}</button>`;
                    }
                    return `<a class="lesson-row ${done ? "is-done" : ""}" href="#/aprender/artigo/${articleId}">${inner}</a>`;
                  }).join("")}
                </div>
              </div>
            </article>
          `;
        }).join("")}
      </div>

      <div class="app-card" style="padding:18px;margin-top:14px;display:flex;align-items:flex-start;gap:10px">
        ${icon("info", 16)}
        <p class="text-xs text-muted" style="line-height:1.65;margin:0">
          A trilha é educativa. Conteúdos marcados como concluídos indicam leitura, não domínio técnico ou resultado clínico.
          Avançar de etapa não substitui avaliação profissional.
        </p>
      </div>
    </div>
  `;
}
