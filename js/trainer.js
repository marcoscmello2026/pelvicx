/**
 * PelvicX Trainer · motor de sessão demonstrativo
 *
 * Os tempos e sequências vêm de data/programs.json e são explicitamente
 * demonstrativos. Não representam protocolo clínico individual.
 */
import {
  escapeHTML,
  formatDuration,
  sessionDurationSeconds,
  sessionMinutesLabel,
  toISODate
} from "./config.js";
import { icon } from "./icons.js";
import { toast } from "./ui.js";
import {
  getCompletedSessions,
  getPreferences,
  savePreference,
  saveSession
} from "./storage.js";

let activeOverlay = null;
let activeCleanup = null;

function getNextSession(ctx) {
  const program = ctx.data.programs.program;
  const sessions = ctx.data.programs.sessions;
  const completedCount = getCompletedSessions().length;
  const sequence = program.sessionSequence || sessions.map((item) => item.id);
  const id = sequence[completedCount % sequence.length] || sessions[0].id;
  return sessions.find((item) => item.id === id) || sessions[0];
}

function getAccessWall(ctx) {
  return `
    <div class="access-wall">
      <span class="icon-tile icon-tile--red">${icon("lock", 25)}</span>
      <span class="eyebrow eyebrow--plain">PelvicX Trainer</span>
      <h2 style="margin-top:12px">O Trainer faz parte do acesso completo.</h2>
      <p>Ative um plano para liberar sessões guiadas, pausar quando precisar e acompanhar suas atividades. Seu relatório e a experiência introdutória podem já estar disponíveis.</p>
      <div class="access-wall__actions">
        <a class="btn btn--primary" href="planos.html">Conhecer os planos ${icon("arrowRight", 17, "icon--arrow")}</a>
        <a class="btn btn--secondary" href="relatorio.html">Abrir meu relatório</a>
      </div>
      <p class="access-wall__note">Pagamento simulado nesta demonstração. Nenhuma cobrança real é realizada.</p>
    </div>
  `;
}

function getSafetyWall() {
  return `
    <div class="app-alert app-alert--red">
      ${icon("alert", 16)}
      <span><strong>Sessões de fortalecimento bloqueadas por segurança.</strong> Sua triagem indicou uma situação que pede avaliação profissional antes de exercícios de contração.</span>
    </div>
    <div class="access-wall">
      <span class="icon-tile icon-tile--red">${icon("shield", 25)}</span>
      <span class="eyebrow eyebrow--plain">Cuidado antes de prática</span>
      <h2 style="margin-top:12px">O conteúdo educativo continua disponível.</h2>
      <p>Não inicie exercícios de fortalecimento para testar ou compensar. Procure um fisioterapeuta pélvico ou outro profissional de saúde para uma avaliação. Enquanto isso, você pode revisar os fundamentos e as orientações de segurança.</p>
      <div class="access-wall__actions">
        <a class="btn btn--primary" href="#/aprender/artigo/guided-sessions">Ler orientações de segurança ${icon("arrowRight", 17, "icon--arrow")}</a>
        <a class="btn btn--secondary" href="#/aprender/jornada">Voltar à jornada</a>
      </div>
      <p class="access-wall__note">Esta é uma barreira educativa, não um diagnóstico. A avaliação profissional é o próximo passo adequado.</p>
    </div>
  `;
}

export function renderTrainer(appView, ctx, sessionId = null) {
  if (!ctx.access.active) {
    appView.innerHTML = `
      <div class="trainer-view">
        <div class="page-head">
          <div class="page-head__copy">
            <span class="page-head__kicker">${icon("train", 13)} PelvicX Trainer</span>
            <h2>Prática guiada, no seu ritmo.</h2>
            <p>Um cronômetro circular acompanha cada fase. Você controla início, pausa e encerramento.</p>
          </div>
        </div>
        ${getAccessWall(ctx)}
      </div>
    `;
    return;
  }

  if (ctx.safetyFlag) {
    appView.innerHTML = `
      <div class="trainer-view">
        <div class="page-head">
          <div class="page-head__copy">
            <span class="page-head__kicker">${icon("shield", 13)} PelvicX Trainer</span>
            <h2>Segurança primeiro.</h2>
            <p>As sessões de contração permanecem indisponíveis enquanto sua triagem indicar necessidade de avaliação.</p>
          </div>
        </div>
        ${getSafetyWall()}
      </div>
    `;
    return;
  }

  const next = getNextSession(ctx);
  const sessions = ctx.data.programs.sessions;
  const program = ctx.data.programs.program;
  const completedCount = getCompletedSessions().length;

  appView.innerHTML = `
    <div class="trainer-view">
      <div class="page-head">
        <div class="page-head__copy">
          <span class="page-head__kicker">${icon("train", 13)} PelvicX Trainer</span>
          <h2>Prática guiada, no seu ritmo.</h2>
          <p>Escolha uma sessão demonstrativa. Tempos, séries e repetições são configuráveis e não substituem avaliação profissional.</p>
        </div>
        <div class="page-head__actions">
          <span class="badge badge--warning"><span class="dot"></span> protocolo demonstrativo</span>
          <a class="btn btn--secondary btn--sm" href="#/aprender/artigo/guided-sessions">${icon("bookOpen", 14)} Como funciona</a>
        </div>
      </div>

      <div class="app-alert">
        ${icon("info", 16)}
        <span><strong>Antes de começar:</strong> pare imediatamente se sentir dor, pressão incomum, tontura ou desconforto. A sessão pode ser encerrada a qualquer momento.</span>
      </div>

      <section class="trainer-next">
        <div class="trainer-next__copy">
          <span class="session-hero__badge"><span class="dot"></span> Próxima sessão do ciclo</span>
          <h2>${escapeHTML(next.title)}</h2>
          <p>${escapeHTML(next.description)}</p>
          <div class="trainer-next__meta">
            <span>${icon("clock", 13)} ${sessionMinutesLabel(next)}</span>
            <span>${icon("layers", 13)} ${next.sets} séries</span>
            <span>${icon("target", 13)} ${next.reps} repetições</span>
            <span>${icon("activity", 13)} ${escapeHTML(next.level)}</span>
          </div>
          <div class="trainer-next__actions">
            <button class="btn btn--primary" type="button" data-open-session="${next.id}">
              ${icon("play", 17)} Iniciar esta sessão
            </button>
            <span class="text-xs text-muted">Você poderá pausar e encerrar quando quiser.</span>
          </div>
        </div>
        <div class="trainer-next__visual" aria-hidden="true">
          <div class="trainer-preview-ring">
            <span>Sessão</span>
            <strong>${sessionMinutesLabel(next).replace(" min", "")}<small style="font-size:.8rem"> min</small></strong>
            <small>${next.sets} × ${next.reps}</small>
          </div>
        </div>
      </section>

      <div class="section-subhead">
        <div>
          <h3>Sessões demonstrativas</h3>
          <p>${completedCount} de ${program.totalSessions} sessões registradas no ciclo.</p>
        </div>
        <span class="badge badge--neutral">${sessions.length} opções · dados ilustrativos</span>
      </div>
      <div class="session-grid">
        ${sessions.map((session) => `
          <article class="session-tile ${session.id === next.id ? "is-next" : ""}" ${session.id === sessionId ? "data-highlighted" : ""}>
            <div class="session-tile__top">
              <span class="session-tile__icon">${icon(session.icon, 18)}</span>
              <span class="session-tile__duration">${sessionMinutesLabel(session)} · ${escapeHTML(session.level)}</span>
            </div>
            <h4>${escapeHTML(session.title)}</h4>
            <p>${escapeHTML(session.description)}</p>
            <div class="session-tile__meta">
              <span>${icon("layers", 11)} ${session.sets} séries</span>
              <span>${icon("target", 11)} ${session.reps} reps</span>
              <span>${icon("clock", 11)} ${session.holdSeconds}s contração</span>
            </div>
            <div class="session-tile__actions">
              <button class="btn ${session.id === next.id ? "btn--primary" : "btn--secondary"} btn--sm" type="button" data-open-session="${session.id}">
                ${icon("play", 13)} Iniciar
              </button>
              <a class="btn btn--ghost btn--sm" href="#/aprender/artigo/guided-sessions">Orientação</a>
            </div>
          </article>
        `).join("")}
      </div>

      <div class="trainer-about">
        <div class="app-card trainer-about__card">
          <h3>As fases da sessão</h3>
          <p>Cada fase aparece na tela com instrução e tempo. A animação do círculo é uma referência visual, não uma medida de força ou desempenho.</p>
          <div class="phase-legend">
            <span><i></i> Preparação</span>
            <span><i></i> Contração suave</span>
            <span><i></i> Relaxamento</span>
            <span><i></i> Descanso</span>
            <span><i></i> Finalização</span>
          </div>
        </div>
        <div class="app-card trainer-about__card">
          <h3>Controle e áudio</h3>
          <p>Áudio e vibração são opcionais. Ao pausar, o cronômetro para. Ao finalizar, você vê um resumo e pode repetir ou sair. Nenhuma sessão parcial é registrada como concluída.</p>
          <div class="phase-legend">
            <span>${icon("pause", 11)} Pausar</span>
            <span>${icon("volume", 11)} Áudio</span>
            <span>${icon("vibration", 11)} Vibração</span>
            <span>${icon("stop", 11)} Encerrar</span>
          </div>
        </div>
      </div>
    </div>
  `;

  appView.querySelectorAll("[data-open-session]").forEach((button) => {
    button.addEventListener("click", () => openTrainerSession(button.dataset.openSession, ctx));
  });
}

/* ------------------------------------------------------------------ */
/* Session engine + fullscreen overlay                                */
/* ------------------------------------------------------------------ */
function buildSequence(session) {
  const sequence = [
    {
      phase: "prepare",
      duration: session.prepSeconds,
      set: 1,
      rep: 0
    }
  ];
  for (let set = 1; set <= session.sets; set += 1) {
    for (let rep = 1; rep <= session.reps; rep += 1) {
      sequence.push({ phase: "contract", duration: session.holdSeconds, set, rep });
      sequence.push({ phase: "relax", duration: session.relaxSeconds, set, rep });
    }
    if (set < session.sets) {
      sequence.push({
        phase: "rest",
        duration: session.setRestSeconds,
        set,
        rep: session.reps
      });
    }
  }
  sequence.push({
    phase: "finish",
    duration: session.finishSeconds,
    set: session.sets,
    rep: session.reps
  });
  return sequence;
}

function speakTone(frequency, context, duration = 0.16) {
  if (!context) return;
  try {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.055, context.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration + 0.02);
  } catch {
    /* Áudio indisponível */
  }
}

export function openTrainerSession(sessionId, ctx) {
  if (!ctx.access.active) {
    toast({ title: "Acesso necessário", message: "Ative um plano para usar o Trainer.", iconName: "lock" });
    ctx.navigate("planos");
    return;
  }
  if (ctx.safetyFlag) {
    toast({
      title: "Sessão não liberada",
      message: "Sua triagem indica necessidade de avaliação profissional antes de exercícios de fortalecimento.",
      iconName: "shield",
      duration: 6000
    });
    ctx.navigate("treinar");
    return;
  }

  const sessions = ctx.data.programs.sessions;
  const session = sessions.find((item) => item.id === sessionId) || sessions[0];
  const phases = ctx.data.programs.phases;
  if (!session) return;

  if (activeOverlay) {
    activeCleanup?.();
  }

  const preferences = getPreferences();
  const sequence = buildSequence(session);
  const totalSeconds = sequence.reduce((sum, item) => sum + item.duration, 0);
  const startedAtIso = new Date().toISOString();
  const previousFocus = document.activeElement;

  let index = 0;
  let remaining = sequence[0].duration;
  let started = false;
  let running = false;
  let paused = false;
  let finished = false;
  let completed = false;
  let activeAccum = 0;
  let activeStartedAt = null;
  let phaseEndsAt = null;
  let timer = null;
  let audioEnabled = Boolean(preferences.audio);
  let vibrationEnabled = Boolean(preferences.vibration);
  let audioContext = null;
  let resultMode = null;

  const vibrationSupported = typeof navigator.vibrate === "function";
  const audioSupported = Boolean(window.AudioContext || window.webkitAudioContext);

  const root = document.querySelector("[data-trainer-root]");
  root.innerHTML = `
    <div class="trainer-overlay" role="dialog" aria-modal="true" aria-label="Sessão guiada ${escapeHTML(session.title)}">
      <header class="trainer-overlay__top">
        <div class="trainer-overlay__brand">
          <span class="brand">
            <span class="brand__mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round"><path d="M4 16.5 9.2 4l5.6 16L20 8.5"/></svg></span>
            <span>Pelvic<span class="brand__x">X</span></span>
          </span>
          <span class="trainer-overlay__divider"></span>
          <span class="trainer-overlay__session">${escapeHTML(session.title)}</span>
        </div>
        <div class="trainer-overlay__actions">
          <span class="badge badge--warning" style="font-size:.5rem"><span class="dot"></span> demonstrativo</span>
          <button class="trainer-overlay__exit" type="button" data-trainer-close>
            ${icon("x", 15)} Sair
          </button>
        </div>
      </header>
      <div class="trainer-overlay__main">
        <div class="trainer-stage-layout">
          <div class="trainer-stage">
            <span class="trainer-stage__status" data-stage-status><span class="dot"></span> Pronta para começar</span>
            <div class="trainer-orb-wrap">
              <svg class="trainer-phase-ring" viewBox="0 0 390 390" aria-hidden="true">
                <circle cx="195" cy="195" r="182" fill="none" stroke="rgba(255,255,255,.045)" stroke-width="1.5"/>
                <circle data-phase-ring cx="195" cy="195" r="182" fill="none" stroke="#EF4444" stroke-opacity=".6" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="1143" stroke-dashoffset="1143" transform="rotate(-90 195 195)"/>
              </svg>
              <div class="trainer-orb" data-trainer-orb>
                <span class="trainer-orb__phase" data-orb-phase aria-live="polite">Preparação</span>
                <strong class="trainer-orb__count" data-orb-count>${sequence[0].duration}</strong>
                <span class="trainer-orb__unit">segundos</span>
              </div>
            </div>
            <p class="trainer-orb__instruction" data-orb-instruction>${escapeHTML(phases[sequence[0].phase].instruction)}</p>
            <div class="trainer-controls">
              <button class="btn btn--primary" type="button" data-primary>
                ${icon("play", 17)} <span data-primary-label>Iniciar sessão</span>
              </button>
              <button class="btn btn--secondary" type="button" data-finish disabled title="Finalizar sessão">
                ${icon("stop", 17)} <span>Finalizar</span>
              </button>
            </div>
            <div class="trainer-progress-line">
              <div class="trainer-progress-line__meta">
                <span data-progress-label>Progresso da sessão</span>
                <span data-progress-value>0%</span>
              </div>
              <div class="progress progress--thin"><div class="progress__bar" data-overall-bar style="width:0%"></div></div>
            </div>
            <button class="trainer-stage__safety" type="button" data-stop-now>
              ${icon("alert", 13)} Desconforto? Encerrar agora
            </button>
          </div>

          <aside class="trainer-side">
            <div class="trainer-meta-card">
              <span class="trainer-meta-card__label">Sessão em andamento</span>
              <div class="trainer-meta-grid">
                <div class="trainer-meta-item"><span>Série</span><strong data-meta-set>—</strong></div>
                <div class="trainer-meta-item"><span>Repetição</span><strong data-meta-rep>—</strong></div>
                <div class="trainer-meta-item"><span>Restante</span><strong data-meta-remaining>--:--</strong></div>
              </div>
            </div>
            <div class="trainer-meta-card">
              <span class="trainer-meta-card__label">Sequência de fases</span>
              <div class="trainer-phase-list">
                ${["prepare", "contract", "relax", "rest", "finish"].map((key) => `
                  <div class="trainer-phase-row" data-phase-row="${key}">
                    <i></i> ${escapeHTML(phases[key].label)}
                  </div>
                `).join("")}
              </div>
            </div>
            <div class="trainer-meta-card">
              <span class="trainer-meta-card__label">Conforto da sessão</span>
              <div class="trainer-audio-row">
                <button class="trainer-toggle ${audioEnabled ? "is-on" : ""}" type="button" data-audio ${audioSupported ? "" : "disabled"}>
                  ${icon(audioEnabled ? "volume" : "volumeOff", 13)} <span data-audio-label>${audioEnabled ? "Áudio ligado" : "Sem áudio"}</span>
                </button>
                <button class="trainer-toggle ${vibrationEnabled ? "is-on" : ""}" type="button" data-vibration ${vibrationSupported ? "" : "disabled"}>
                  ${icon(vibrationEnabled && vibrationSupported ? "vibration" : "vibrationOff", 13)} <span data-vibration-label>${vibrationSupported ? (vibrationEnabled ? "Vibração" : "Sem vibrar") : "Não suportado"}</span>
                </button>
              </div>
            </div>
            <p class="trainer-note">Tempos demonstrativos. Interrompa se sentir dor, tontura ou desconforto. Esta sessão não mede força ou desempenho.</p>
          </aside>
        </div>
      </div>
    </div>
  `;
  document.body.classList.add("no-scroll");

  const overlay = root.querySelector(".trainer-overlay");
  const orb = overlay.querySelector("[data-trainer-orb]");
  const orbPhase = overlay.querySelector("[data-orb-phase]");
  const orbCount = overlay.querySelector("[data-orb-count]");
  const orbInstruction = overlay.querySelector("[data-orb-instruction]");
  const stageStatus = overlay.querySelector("[data-stage-status]");
  const primary = overlay.querySelector("[data-primary]");
  const primaryLabel = overlay.querySelector("[data-primary-label]");
  const finishButton = overlay.querySelector("[data-finish]");
  const stopNow = overlay.querySelector("[data-stop-now]");
  const closeButton = overlay.querySelector("[data-trainer-close]");
  const overallBar = overlay.querySelector("[data-overall-bar]");
  const progressValue = overlay.querySelector("[data-progress-value]");
  const metaSet = overlay.querySelector("[data-meta-set]");
  const metaRep = overlay.querySelector("[data-meta-rep]");
  const metaRemaining = overlay.querySelector("[data-meta-remaining]");
  const phaseRing = overlay.querySelector("[data-phase-ring]");
  const audioButton = overlay.querySelector("[data-audio]");
  const vibrationButton = overlay.querySelector("[data-vibration]");
  const audioLabel = overlay.querySelector("[data-audio-label]");
  const vibrationLabel = overlay.querySelector("[data-vibration-label]");
  const phaseRows = [...overlay.querySelectorAll("[data-phase-row]")];

  const phaseConfig = (key) => phases[key] || phases.prepare;

  function currentItem() {
    return sequence[index];
  }

  function activeElapsedMs() {
    return activeAccum + (activeStartedAt ? performance.now() - activeStartedAt : 0);
  }

  function remainingTotalSeconds() {
    const currentRemaining = Math.max(0, remaining);
    let after = 0;
    for (let i = index + 1; i < sequence.length; i += 1) after += sequence[i].duration;
    return currentRemaining + after;
  }

  function updateUI() {
    const item = currentItem();
    const config = phaseConfig(item.phase);
    const phaseSeconds = Math.max(0.1, item.duration);
    const phaseRatio = Math.min(1, Math.max(0, 1 - remaining / phaseSeconds));
    const totalRemaining = remainingTotalSeconds();
    const overall = Math.min(100, Math.max(0, ((totalSeconds - totalRemaining) / totalSeconds) * 100));

    orb.className = `trainer-orb phase-${item.phase}`;
    orbPhase.textContent = config.label;
    orbCount.textContent = String(Math.max(1, Math.ceil(remaining)));
    orbInstruction.textContent = config.instruction;

    if (item.phase === "prepare" || item.phase === "finish") {
      metaSet.textContent = item.phase === "finish" ? `${session.sets}/${session.sets}` : "—";
      metaRep.textContent = item.phase === "finish" ? `${session.reps}/${session.reps}` : "—";
    } else {
      metaSet.textContent = `${item.set}/${session.sets}`;
      metaRep.textContent = `${item.rep}/${session.reps}`;
    }
    metaRemaining.textContent = formatDuration(totalRemaining);
    overallBar.style.width = `${overall}%`;
    progressValue.textContent = `${Math.round(overall)}%`;

    if (phaseRing) {
      const radius = 182;
      const circumference = 2 * Math.PI * radius;
      phaseRing.style.strokeDasharray = String(circumference);
      phaseRing.style.strokeDashoffset = String(circumference * (1 - phaseRatio));
    }

    phaseRows.forEach((row) => {
      const key = row.dataset.phaseRow;
      const active = key === item.phase;
      const order = ["prepare", "contract", "relax", "rest", "finish"];
      const rowIndex = order.indexOf(key);
      const currentIndex = order.indexOf(item.phase);
      row.classList.toggle("is-active", active);
      row.classList.toggle("is-done", !active && rowIndex < currentIndex && item.phase !== "prepare");
    });

    if (finished) {
      stageStatus.className = "trainer-stage__status";
      stageStatus.innerHTML = `<span class="dot"></span> ${completed ? "Concluída" : "Encerrada"}`;
    } else if (running) {
      stageStatus.className = "trainer-stage__status is-live";
      stageStatus.innerHTML = `<span class="dot"></span> Em andamento`;
    } else if (paused) {
      stageStatus.className = "trainer-stage__status is-paused";
      stageStatus.innerHTML = `<span class="dot"></span> Pausada`;
    } else if (started) {
      stageStatus.className = "trainer-stage__status";
      stageStatus.innerHTML = `<span class="dot"></span> Pronta para continuar`;
    } else {
      stageStatus.className = "trainer-stage__status";
      stageStatus.innerHTML = `<span class="dot"></span> Pronta para começar`;
    }

    if (!started) {
      primary.innerHTML = `${icon("play", 17)} <span data-primary-label>Iniciar sessão</span>`;
      finishButton.disabled = true;
    } else if (running) {
      primary.innerHTML = `${icon("pause", 17)} <span data-primary-label>Pausar</span>`;
      finishButton.disabled = false;
    } else if (paused) {
      primary.innerHTML = `${icon("play", 17)} <span data-primary-label>Continuar</span>`;
      finishButton.disabled = false;
    }
  }

  function playPhaseFeedback(phaseKey) {
    if (audioEnabled && audioSupported && audioContext) {
      const frequencies = {
        prepare: 440,
        contract: 660,
        relax: 392,
        rest: 330,
        finish: 523
      };
      speakTone(frequencies[phaseKey] || 440, audioContext);
    }
    if (vibrationEnabled && vibrationSupported) {
      const pattern = phaseConfig(phaseKey).vibration;
      if (Array.isArray(pattern)) navigator.vibrate(pattern);
    }
  }

  function ensureAudio() {
    if (!audioSupported) return;
    try {
      if (!audioContext) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        audioContext = new AudioCtor();
      }
      if (audioContext.state === "suspended") audioContext.resume();
    } catch {
      audioContext = null;
    }
  }

  function tick() {
    if (!running) return;
    const now = performance.now();
    const msLeft = phaseEndsAt - now;
    if (msLeft <= 0) {
      remaining = 0;
      // Repassa fases mesmo se o navegador atrasar o timer.
      let guard = 0;
      while (msLeft <= 0 && guard < 6) {
        index += 1;
        if (index >= sequence.length) {
          completeNaturally();
          return;
        }
        const item = currentItem();
        const overrun = Math.min(Math.abs(msLeft), item.duration * 1000);
        remaining = Math.max(0, item.duration - overrun / 1000);
        phaseEndsAt = now + remaining * 1000;
        playPhaseFeedback(item.phase);
        if (remaining > 0) break;
        guard += 1;
      }
      updateUI();
      return;
    }
    remaining = msLeft / 1000;
    updateUI();
  }

  function startTimer() {
    clearInterval(timer);
    timer = window.setInterval(tick, 150);
  }

  function startSession() {
    if (finished) return;
    ensureAudio();
    if (!started) {
      started = true;
      paused = false;
    }
    running = true;
    activeStartedAt = performance.now();
    phaseEndsAt = performance.now() + remaining * 1000;
    playPhaseFeedback(currentItem().phase);
    startTimer();
    updateUI();
  }

  function pauseSession() {
    if (!running) return;
    activeAccum += performance.now() - activeStartedAt;
    activeStartedAt = null;
    running = false;
    paused = true;
    remaining = Math.max(0, (phaseEndsAt - performance.now()) / 1000);
    clearInterval(timer);
    timer = null;
    updateUI();
  }

  function stopTimers() {
    clearInterval(timer);
    timer = null;
    if (activeStartedAt) {
      activeAccum += performance.now() - activeStartedAt;
      activeStartedAt = null;
    }
    running = false;
  }

  function resultsMarkup({ completed: wasCompleted, elapsedSeconds }) {
    const completedReps = sequence
      .slice(0, Math.min(index, sequence.length))
      .filter((item) => item.phase === "relax").length;
    const durationLabel = formatDuration(elapsedSeconds);
    return `
      <div class="trainer-result">
        <div class="trainer-result__mark ${wasCompleted ? "" : "is-neutral"}">
          ${icon(wasCompleted ? "check" : "stop", 30)}
        </div>
        <span class="eyebrow eyebrow--plain">${wasCompleted ? "Sessão concluída" : "Sessão encerrada"}</span>
        <h2>${wasCompleted ? "Você concluiu esta sessão." : "Você escolheu parar."}</h2>
        <p>${wasCompleted
          ? "O registro foi adicionado ao seu histórico de atividades. Esses números representam uso da plataforma, não evolução clínica."
          : "Nenhuma sessão concluída foi registrada. Parar quando algo não está confortável é uma decisão importante."
        }</p>
        <div class="trainer-result__stats">
          <div class="trainer-result__stat"><span>Tempo ativo</span><strong>${durationLabel}</strong></div>
          <div class="trainer-result__stat"><span>${wasCompleted ? "Séries" : "Repetições"}</span><strong>${wasCompleted ? `${session.sets} de ${session.sets}` : `${completedReps}`}</strong></div>
          <div class="trainer-result__stat"><span>Registro</span><strong>${wasCompleted ? "Concluído" : "Parcial"}</strong></div>
        </div>
        <div class="trainer-result__actions">
          <button class="btn btn--primary" type="button" data-result-home>Voltar ao início ${icon("arrowRight", 16, "icon--arrow")}</button>
          <button class="btn btn--secondary" type="button" data-result-repeat>${wasCompleted ? "Fazer outra sessão" : "Recomeçar"}</button>
        </div>
        <p class="trainer-note" style="margin-top:16px">Se houve desconforto, não repita agora. Procure avaliação profissional se os sintomas persistirem.</p>
      </div>
    `;
  }

  function showResult(wasCompleted, elapsedSeconds) {
    finished = true;
    completed = wasCompleted;
    stopTimers();
    overlay.querySelector(".trainer-overlay__main").innerHTML = resultsMarkup({
      completed: wasCompleted,
      elapsedSeconds
    });
    overlay.querySelector("[data-result-home]").addEventListener("click", () => {
      closeOverlay({ refresh: true, goHome: true });
    });
    overlay.querySelector("[data-result-repeat]").addEventListener("click", () => {
      closeOverlay({ refresh: true });
      window.setTimeout(() => openTrainerSession(session.id, ctx), 160);
    });
    overlay.querySelector("[data-result-home]").focus({ preventScroll: true });
    if (audioEnabled && audioSupported && audioContext) {
      speakTone(523, audioContext, 0.22);
      window.setTimeout(() => speakTone(659, audioContext, 0.24), 180);
    }
    if (wasCompleted && vibrationEnabled && vibrationSupported) {
      navigator.vibrate([45, 50, 45]);
    }
  }

  function completeNaturally() {
    if (finished) return;
    const elapsed = Math.round(activeElapsedMs() / 1000);
    const total = sessionDurationSeconds(session);
    const duration = Math.max(elapsed, Math.min(total, sequence.reduce((sum, i) => sum + i.duration, 0)));
    saveSession({
      sessionId: session.id,
      title: session.title,
      focus: session.focus,
      durationSeconds: duration,
      completed: true,
      date: toISODate(),
      startedAt: startedAtIso
    });
    showResult(true, duration);
  }

  function finishEarly() {
    if (finished) return;
    if (!started) {
      closeOverlay({ refresh: false });
      return;
    }
    const elapsed = Math.round(activeElapsedMs() / 1000);
    showResult(false, Math.max(1, elapsed));
  }

  function completeFromFinishPhase() {
    finishEarly();
  }

  function closeOverlay({ refresh = false, goHome = false } = {}) {
    if (!activeOverlay) return;
    stopTimers();
    finished = true;
    document.removeEventListener("keydown", onKeydown);
    document.removeEventListener("visibilitychange", onVisibility);
    document.body.classList.remove("no-scroll");
    if (audioContext) {
      audioContext.close().catch(() => {});
      audioContext = null;
    }
    overlay.classList.add("is-closing");
    const node = overlay;
    window.setTimeout(() => node.remove(), 270);
    activeOverlay = null;
    activeCleanup = null;
    if (previousFocus instanceof HTMLElement) previousFocus.focus({ preventScroll: true });
    if (goHome) {
      ctx.navigate("inicio");
    }
    if (refresh) {
      window.setTimeout(() => ctx.refresh({ scroll: false }), 120);
    }
  }

  function onKeydown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      if (started && !finished) finishEarly();
      else closeOverlay({ refresh: false });
      return;
    }
    if (event.key === "Tab") {
      const focusables = [...overlay.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )].filter((node) => node.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    if (event.key === " " && !["INPUT", "TEXTAREA", "BUTTON"].includes(document.activeElement?.tagName)) {
      event.preventDefault();
      primary.click();
    }
  }

  function onVisibility() {
    if (document.hidden && running) {
      pauseSession();
    }
  }

  primary.addEventListener("click", () => {
    if (!started) {
      startSession();
    } else if (running) {
      pauseSession();
    } else if (paused) {
      startSession();
    }
  });

  finishButton.addEventListener("click", () => {
    finishEarly();
  });

  stopNow.addEventListener("click", () => {
    finishEarly();
  });

  closeButton.addEventListener("click", () => {
    if (started && !finished) finishEarly();
    else closeOverlay({ refresh: false });
  });

  audioButton.addEventListener("click", () => {
    if (!audioSupported) return;
    audioEnabled = !audioEnabled;
    savePreference("audio", audioEnabled);
    audioButton.classList.toggle("is-on", audioEnabled);
    audioLabel.textContent = audioEnabled ? "Áudio ligado" : "Sem áudio";
    audioButton.innerHTML = `${icon(audioEnabled ? "volume" : "volumeOff", 13)} <span data-audio-label>${audioEnabled ? "Áudio ligado" : "Sem áudio"}</span>`;
    if (audioEnabled) {
      ensureAudio();
      speakTone(440, audioContext);
    }
  });

  vibrationButton.addEventListener("click", () => {
    if (!vibrationSupported) return;
    vibrationEnabled = !vibrationEnabled;
    savePreference("vibration", vibrationEnabled);
    vibrationButton.classList.toggle("is-on", vibrationEnabled);
    vibrationButton.innerHTML = `${icon(vibrationEnabled ? "vibration" : "vibrationOff", 13)} <span data-vibration-label>${vibrationEnabled ? "Vibração" : "Sem vibrar"}</span>`;
    if (vibrationEnabled) navigator.vibrate(25);
  });

  document.addEventListener("keydown", onKeydown);
  document.addEventListener("visibilitychange", onVisibility);

  activeOverlay = overlay;
  activeCleanup = () => closeOverlay({ refresh: false });

  updateUI();
  primary.focus({ preventScroll: true });
}
