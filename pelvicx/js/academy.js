/**
 * PelvicX Academy · biblioteca educativa + leitura
 */
import {
  escapeHTML,
  formatDateBR
} from "./config.js";
import { icon } from "./icons.js";
import {
  hydrateIcons,
  toast
} from "./ui.js";
import {
  completeArticle,
  getCompletedArticleIds,
  getArticlesProgress,
  getFavorites,
  toggleFavorite
} from "./storage.js";

const libraryState = {
  query: "",
  category: "todos",
  favoritesOnly: false
};

function normalized(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function articleCard(article, completedIds, favorites, opts = {}) {
  const done = completedIds.includes(article.id);
  const fav = favorites.includes(article.id);
  return `
    <article class="article-card">
      <div class="article-card__cover">
        <a href="#/aprender/artigo/${article.id}" aria-label="Ler ${escapeHTML(article.title)}">
          <img src="${article.cover}" alt="${escapeHTML(article.coverAlt || "")}" loading="lazy" width="420" height="244">
        </a>
        <div class="article-card__badges">
          ${done ? `<span class="badge badge--success">${icon("check", 10)} concluído</span>` : ""}
          <span class="badge">${escapeHTML(article.category)}</span>
        </div>
        <button class="article-card__fav ${fav ? "is-fav" : ""}" type="button"
          data-fav="${article.id}" aria-pressed="${fav}" aria-label="${fav ? "Remover dos favoritos" : "Adicionar aos favoritos"}: ${escapeHTML(article.title)}">
          ${icon("heart", 14)}
        </button>
      </div>
      <div class="article-card__body">
        <a href="#/aprender/artigo/${article.id}">
          <span class="article-card__category">${escapeHTML(article.category)} · ${escapeHTML(article.level || "Essencial")}</span>
          <h3>${escapeHTML(article.title)}</h3>
          <p>${escapeHTML(article.excerpt)}</p>
        </a>
        <div class="article-card__foot">
          <span>${icon("clock", 11)} ${article.readTime} min</span>
          <span class="${done ? "article-card__done" : ""}">${done ? `${icon("checkCircle", 11)} concluído` : "Ler conteúdo"}</span>
        </div>
      </div>
    </article>
  `;
}

function accessWall() {
  return `
    <div class="access-wall">
      <span class="icon-tile icon-tile--red">${icon("bookOpen", 25)}</span>
      <span class="eyebrow eyebrow--plain">PelvicX Academy</span>
      <h2 style="margin-top:12px">Uma biblioteca para aprender com calma.</h2>
      <p>Ative um plano para acessar os conteúdos completos, favoritos, indicador de conclusão e artigos organizados em oito categorias.</p>
      <div class="access-wall__actions">
        <a class="btn btn--primary" href="planos.html">Conhecer os planos ${icon("arrowRight", 17, "icon--arrow")}</a>
        <a class="btn btn--secondary" href="relatorio.html">Abrir meu relatório</a>
      </div>
      <p class="access-wall__note">Todos os materiais são educativos e demonstrativos.</p>
    </div>
  `;
}

export function renderAcademy(appView, ctx) {
  if (!ctx.access.active) {
    appView.innerHTML = `
      <div class="learn-view">
        <div class="learn-top">
          <div class="learn-top__copy">
            <span class="page-head__kicker">${icon("book", 13)} Aprender</span>
            <h2>PelvicX Academy.</h2>
            <p>Conteúdo educativo organizado por tema, com progresso e favoritos.</p>
          </div>
          <div class="learn-top__actions">
            <div class="view-tabs">
              <a class="view-tab" href="#/aprender/jornada">${icon("compass", 15)} Jornada</a>
              <a class="view-tab is-active" href="#/aprender/biblioteca" aria-current="page">${icon("bookOpen", 15)} Academy</a>
            </div>
          </div>
        </div>
        ${accessWall()}
      </div>
    `;
    return;
  }

  const allArticles = ctx.data.articles.articles;
  const categories = ctx.data.articles.categories;
  const completedIds = getCompletedArticleIds();
  const favorites = getFavorites();
  const featured = allArticles.find((article) => article.featured) || allArticles[0];
  const isFiltering = Boolean(libraryState.query) || libraryState.category !== "todos" || libraryState.favoritesOnly;

  appView.innerHTML = `
    <div class="learn-view">
      <div class="learn-top">
        <div class="learn-top__copy">
          <span class="page-head__kicker">${icon("book", 13)} Aprender</span>
          <h2>PelvicX Academy.</h2>
          <p>Uma biblioteca educativa para consultar antes, durante ou depois da prática.</p>
        </div>
        <div class="learn-top__actions">
          <div class="view-tabs" role="tablist" aria-label="Áreas de aprendizado">
            <a class="view-tab" href="#/aprender/jornada" role="tab" aria-selected="false">${icon("compass", 15)} Jornada</a>
            <a class="view-tab is-active" href="#/aprender/biblioteca" role="tab" aria-selected="true">${icon("bookOpen", 15)} Academy</a>
          </div>
        </div>
      </div>

      ${ctx.safetyFlag ? `
        <div class="app-alert app-alert--red">
          ${icon("alert", 16)}
          <span><strong>Conteúdo educativo não é liberação clínica.</strong> Sua triagem indicou necessidade de avaliação antes de exercícios de fortalecimento.</span>
        </div>
      ` : ""}

      <div class="academy-toolbar">
        <div class="academy-search">
          ${icon("search", 16)}
          <input type="search" id="academy-search" placeholder="Buscar por tema, título ou palavra-chave" value="${escapeHTML(libraryState.query)}" aria-label="Buscar conteúdos">
        </div>
        <button class="academy-fav-toggle ${libraryState.favoritesOnly ? "is-active" : ""}" type="button" data-fav-filter aria-pressed="${libraryState.favoritesOnly}">
          ${icon("heart", 14)} <span>Favoritos</span>
        </button>
      </div>

      <div class="category-scroll" role="group" aria-label="Filtrar por categoria">
        <button class="category-chip ${libraryState.category === "todos" ? "is-active" : ""}" type="button" data-category="todos">Todos</button>
        ${categories.map((category) => `
          <button class="category-chip ${libraryState.category === category.id ? "is-active" : ""}" type="button" data-category="${category.id}">
            ${escapeHTML(category.label)}
          </button>
        `).join("")}
      </div>

      <a class="featured-article" href="#/aprender/artigo/${featured.id}" data-featured-article ${isFiltering ? "hidden" : ""}>
        <div class="featured-article__cover"><img src="${featured.cover}" alt="${escapeHTML(featured.coverAlt || "")}" width="560" height="300"></div>
        <div class="featured-article__body">
          <span>Em destaque · ${escapeHTML(featured.category)}</span>
          <h3>${escapeHTML(featured.title)}</h3>
          <p>${escapeHTML(featured.excerpt)}</p>
          <div class="featured-article__meta">
            <span>${icon("clock", 12)} ${featured.readTime} min de leitura</span>
            <span>${icon("checkCircle", 12)} ${completedIds.includes(featured.id) ? "Concluído" : "Conteúdo educativo"}</span>
          </div>
        </div>
      </a>

      <div class="section-subhead" style="margin-top:0">
        <div>
          <h3>Aprenda por tema</h3>
          <p><span data-result-count>${allArticles.length}</span> conteúdos disponíveis · revisão profissional pendente.</p>
        </div>
      </div>

      <div class="article-grid" data-article-results></div>
    </div>
  `;

  const results = appView.querySelector("[data-article-results]");
  const count = appView.querySelector("[data-result-count]");
  const featuredNode = appView.querySelector("[data-featured-article]");
  const search = appView.querySelector("#academy-search");
  const favToggle = appView.querySelector("[data-fav-filter]");
  const chips = [...appView.querySelectorAll("[data-category]")];

  function applyFilters() {
    const q = normalized(libraryState.query.trim());
    const currentCompleted = getCompletedArticleIds();
    const currentFavorites = getFavorites();
    let filtered = allArticles.filter((article) => {
      const categoryOk =
        libraryState.category === "todos" || article.categoryId === libraryState.category;
      const queryOk =
        !q ||
        normalized(article.title).includes(q) ||
        normalized(article.excerpt).includes(q) ||
        normalized(article.category).includes(q);
      const favoriteOk =
        !libraryState.favoritesOnly || currentFavorites.includes(article.id);
      return categoryOk && queryOk && favoriteOk;
    });

    const showFeatured =
      !libraryState.query && libraryState.category === "todos" && !libraryState.favoritesOnly;
    if (featuredNode) featuredNode.hidden = !showFeatured;
    if (showFeatured) {
      filtered = filtered.filter((article) => article.id !== featured.id);
    }

    if (!filtered.length) {
      results.innerHTML = `
        <div class="academy-empty">
          <div class="empty-state">
            <div class="empty-state__icon">${icon("search", 24)}</div>
            <h4>Nenhum conteúdo encontrado.</h4>
            <p>Tente outro termo ou remova os filtros para ver toda a biblioteca.</p>
            <button class="btn btn--secondary btn--sm" type="button" data-clear-filters>Limpar filtros</button>
          </div>
        </div>
      `;
      results.querySelector("[data-clear-filters]")?.addEventListener("click", () => {
        libraryState.query = "";
        libraryState.category = "todos";
        libraryState.favoritesOnly = false;
        if (search) search.value = "";
        chips.forEach((chip) => chip.classList.toggle("is-active", chip.dataset.category === "todos"));
        favToggle?.classList.remove("is-active");
        favToggle?.setAttribute("aria-pressed", "false");
        applyFilters();
      });
    } else {
      results.innerHTML = filtered
        .map((article) => articleCard(article, currentCompleted, currentFavorites))
        .join("");
      hydrateIcons(results);
      bindFavoriteButtons();
    }

    if (count) count.textContent = String(filtered.length + (showFeatured ? 1 : 0));
    chips.forEach((chip) => {
      chip.classList.toggle("is-active", chip.dataset.category === libraryState.category);
    });
    favToggle?.classList.toggle("is-active", libraryState.favoritesOnly);
    favToggle?.setAttribute("aria-pressed", String(libraryState.favoritesOnly));
  }

  function bindFavoriteButtons() {
    results.querySelectorAll("[data-fav]").forEach((button) => {
      button.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const id = button.dataset.fav;
        const added = toggleFavorite(id);
        button.classList.toggle("is-fav", added);
        button.setAttribute("aria-pressed", String(added));
        button.setAttribute(
          "aria-label",
          `${added ? "Remover dos favoritos" : "Adicionar aos favoritos"}: ${allArticles.find((a) => a.id === id)?.title || "conteúdo"}`
        );
        toast({
          title: added ? "Adicionado aos favoritos" : "Removido dos favoritos",
          message: added ? "Você encontra este conteúdo no filtro Favoritos." : "O conteúdo continua disponível na biblioteca.",
          iconName: "heart",
          duration: 2800
        });
        if (libraryState.favoritesOnly && !added) {
          applyFilters();
        }
      });
    });
  }

  search?.addEventListener("input", () => {
    libraryState.query = search.value;
    applyFilters();
  });

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      libraryState.category = chip.dataset.category;
      applyFilters();
    });
  });

  favToggle?.addEventListener("click", () => {
    libraryState.favoritesOnly = !libraryState.favoritesOnly;
    applyFilters();
  });

  applyFilters();
}

/* ------------------------------------------------------------------ */
/* Article detail                                                     */
/* ------------------------------------------------------------------ */
export function renderArticle(appView, ctx, articleId) {
  if (!ctx.access.active) {
    appView.innerHTML = `<div class="article-view">${accessWall()}</div>`;
    return;
  }
  const article = ctx.data.articles.articles.find((item) => item.id === articleId);
  if (!article) {
    appView.innerHTML = `
      <div class="article-view">
        <div class="empty-state" style="padding-top:70px">
          <div class="empty-state__icon">${icon("fileText", 24)}</div>
          <h2 style="font-size:1.4rem">Conteúdo não encontrado.</h2>
          <p>Este artigo pode ter sido movido ou não estar disponível nesta demonstração.</p>
          <a class="btn btn--primary" href="#/aprender/biblioteca">Voltar à Academy</a>
        </div>
      </div>
    `;
    return;
  }

  const completedIds = getCompletedArticleIds();
  const isCompleted = completedIds.includes(article.id);
  const favorites = getFavorites();
  const isFav = favorites.includes(article.id);
  const progress = getArticlesProgress()[article.id];
  const related = ctx.data.articles.articles
    .filter((item) => item.id !== article.id && item.categoryId === article.categoryId)
    .slice(0, 2);
  const fallbackRelated = ctx.data.articles.articles
    .filter((item) => item.id !== article.id && !related.some((rel) => rel.id === item.id))
    .slice(0, 2 - related.length);
  const more = [...related, ...fallbackRelated].slice(0, 2);

  appView.innerHTML = `
    <div class="article-view">
      <div class="article-progress" aria-hidden="true"><div class="article-progress__bar" data-reading-bar></div></div>
      <div class="article-detail">
        <a class="article-detail__back" href="#/aprender/biblioteca">${icon("arrowLeft", 14)} Voltar para a Academy</a>
        <article class="article-hero">
          <div class="article-hero__cover">
            <img src="${article.cover}" alt="${escapeHTML(article.coverAlt || "")}" width="900" height="420">
          </div>
          <div class="article-hero__body">
            <div class="article-hero__kicker">
              <span>${escapeHTML(article.category)}</span>
              <span>·</span>
              <span>${escapeHTML(article.level || "Essencial")}</span>
            </div>
            <h1>${escapeHTML(article.title)}</h1>
            <p class="article-hero__excerpt">${escapeHTML(article.excerpt)}</p>
            <div class="article-hero__meta">
              <span>${icon("clock", 13)} ${article.readTime} min de leitura</span>
              <span>${icon("fileText", 13)} Conteúdo demonstrativo</span>
              ${isCompleted ? `<span style="color:#6EE7B7">${icon("checkCircle", 13)} Concluído${progress?.completedAt ? ` em ${formatDateBR(progress.completedAt)}` : ""}</span>` : ""}
            </div>
            <div class="article-hero__actions">
              <button class="btn ${isCompleted ? "btn--secondary" : "btn--primary"}" type="button" data-complete ${isCompleted ? "disabled" : ""}>
                ${icon(isCompleted ? "checkCircle" : "check", 16)} ${isCompleted ? "Conteúdo concluído" : "Marcar como concluído"}
              </button>
              <button class="btn btn--secondary" type="button" data-fav-article aria-pressed="${isFav}">
                ${icon("heart", 16)} <span>${isFav ? "Nos favoritos" : "Favoritar"}</span>
              </button>
            </div>
          </div>
        </article>

        <div class="article-content" data-article-content>
          <div class="article-content__notice">
            ${icon("info", 14)}
            <span>Material educativo demonstrativo, pendente de revisão por fisioterapeuta pélvico. Não constitui diagnóstico, prescrição ou orientação individual.</span>
          </div>
          ${article.sections.map((section) => `
            <section class="article-section">
              <h2>${escapeHTML(section.heading)}</h2>
              ${section.paragraphs.map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`).join("")}
            </section>
          `).join("")}

          <div class="article-takeaways">
            <h3>${icon("sparkles", 15)} O que levar daqui</h3>
            <ul>
              ${article.takeaways.map((item) => `<li>${icon("check", 14)}<span>${escapeHTML(item)}</span></li>`).join("")}
            </ul>
          </div>
        </div>

        <div class="article-detail__footer">
          <span>${icon("shield", 13)} Conteúdo educativo · revisão pendente</span>
          <div class="btn-group">
            <button class="btn btn--secondary btn--sm" type="button" data-fav-article>
              ${icon("heart", 14)} <span>${isFav ? "Nos favoritos" : "Favoritar"}</span>
            </button>
            <button class="btn btn--primary btn--sm" type="button" data-complete ${isCompleted ? "disabled" : ""}>
              ${icon("check", 14)} ${isCompleted ? "Concluído" : "Marcar concluído"}
            </button>
          </div>
        </div>

        ${more.length ? `
          <div class="article-more">
            ${more.map((item) => `
              <a class="article-more__item" href="#/aprender/artigo/${item.id}">
                <img src="${item.cover}" alt="" loading="lazy" width="55" height="46">
                <span><span>${escapeHTML(item.category)}</span><strong>${escapeHTML(item.title)}</strong></span>
              </a>
            `).join("")}
          </div>
        ` : ""}
      </div>
    </div>
  `;

  const content = appView.querySelector("[data-article-content]");
  const bar = appView.querySelector("[data-reading-bar]");
  const controller = new AbortController();

  function updateReadingBar() {
    if (!content || !bar) return;
    const rect = content.getBoundingClientRect();
    const viewport = window.innerHeight;
    const total = content.offsetHeight - viewport * 0.6;
    const scrolled = Math.min(Math.max(-rect.top + 120, 0), Math.max(1, total));
    const percent = Math.min(100, Math.max(0, (scrolled / Math.max(1, total)) * 100));
    bar.style.width = `${percent}%`;
  }
  window.addEventListener("scroll", updateReadingBar, { passive: true, signal: controller.signal });
  window.addEventListener("resize", updateReadingBar, { signal: controller.signal });
  updateReadingBar();
  appView._cleanup = () => controller.abort();

  function bindComplete(button) {
    if (!button || button.disabled) return;
    button.addEventListener("click", () => {
      completeArticle(article.id, true);
      appView.querySelectorAll("[data-complete]").forEach((node) => {
        node.disabled = true;
        node.innerHTML = `${icon("checkCircle", 16)} Conteúdo concluído`;
        node.classList.remove("btn--primary");
        node.classList.add("btn--secondary");
      });
      toast({
        title: "Conteúdo concluído",
        message: "Seu progresso na Academy foi atualizado.",
        iconName: "bookOpen"
      });
    });
  }
  appView.querySelectorAll("[data-complete]").forEach(bindComplete);

  appView.querySelectorAll("[data-fav-article]").forEach((button) => {
    button.addEventListener("click", () => {
      const added = toggleFavorite(article.id);
      appView.querySelectorAll("[data-fav-article]").forEach((node) => {
        node.setAttribute("aria-pressed", String(added));
        const label = node.querySelector("span");
        if (label) label.textContent = added ? "Nos favoritos" : "Favoritar";
      });
      toast({
        title: added ? "Adicionado aos favoritos" : "Removido dos favoritos",
        message: added ? "Encontre este conteúdo no filtro Favoritos." : "O conteúdo continua disponível na biblioteca.",
        iconName: "heart",
        duration: 2600
      });
    });
  });
}
