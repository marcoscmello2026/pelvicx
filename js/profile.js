/**
 * PelvicX · Perfil, preferências e dados
 */
import {
  ACCESS_LABELS,
  brl,
  escapeHTML,
  formatDateBR,
  getInitials
} from "./config.js";
import { icon } from "./icons.js";
import {
  applyPreferences,
  confirmDialog,
  hydrateIcons,
  openModal,
  toast
} from "./ui.js";
import {
  deleteAllData,
  exportData,
  getAccess,
  getPayments,
  getPlanInfo,
  getPreferences,
  getUser,
  isDemo,
  savePreference,
  saveUser,
  signOut
} from "./storage.js";

function paymentMarkup(payments) {
  if (!payments.length) {
    return `
      <div class="empty-state" style="padding:28px 10px">
        <div class="empty-state__icon">${icon("creditCard", 22)}</div>
        <h4>Nenhum pagamento registrado.</h4>
        <p>Quando uma compra demonstrativa for concluída, ela aparecerá aqui.</p>
      </div>
    `;
  }
  return `
    <div class="payment-list">
      ${payments.map((payment) => `
        <div class="payment-item">
          <span class="payment-item__icon">${icon(payment.type === "plan" ? "sparkles" : "fileText", 13)}</span>
          <span class="payment-item__copy">
            <strong>${escapeHTML(payment.name)}</strong>
            <span>${formatDateBR(payment.createdAt)}${payment.creditCents ? ` · crédito ${brl(payment.creditCents)}` : ""}</span>
          </span>
          <span class="payment-item__value">${brl(payment.amountCents)}</span>
          <span class="payment-item__status">${icon("check", 9)} simulado</span>
        </div>
      `).join("")}
    </div>
  `;
}

function planMarkup(access, planInfo) {
  if (!access.active) {
    return `
      <div class="plan-profile-card">
        <span class="plan-profile-card__label">Seu acesso</span>
        <h3>Sem plano ativo</h3>
        <p>Escolha um plano para liberar a plataforma completa. O relatório educativo, se já foi comprado, continua disponível.</p>
        <div class="plan-profile-card__meta">
          <span>${icon("fileText", 12)} ${planInfo.report.purchased ? "Relatório liberado" : "Relatório não comprado"}</span>
          <span>${icon("refresh", 12)} Sem renovação automática</span>
        </div>
        <a class="btn btn--primary btn--sm" href="planos.html">Conhecer os planos ${icon("arrowRight", 15)}</a>
      </div>
    `;
  }
  const isTrial = access.tier === "report";
  return `
    <div class="plan-profile-card">
      <span class="plan-profile-card__label">Seu acesso</span>
      <h3>${escapeHTML(ACCESS_LABELS[access.tier] || "Acesso ativo")}</h3>
      <p>${isTrial
        ? "Experiência introdutória de 3 dias. Ao final, você decide com calma se quer continuar."
        : "Acesso completo à jornada, ao Trainer e à Academy durante o período contratado."
      }</p>
      <div class="plan-profile-card__meta">
        <span>${icon("calendar", 12)} Até ${formatDateBR(access.expiresAt)}</span>
        <span>${icon("clock", 12)} ${access.daysLeft} dia${access.daysLeft === 1 ? "" : "s"} restante${access.daysLeft === 1 ? "" : "s"}</span>
        <span>${icon("fileText", 12)} ${planInfo.report.purchased ? "Relatório comprado" : "Relatório não comprado"}</span>
      </div>
      <a class="btn btn--secondary btn--sm" href="planos.html">${isTrial ? "Continuar com um plano" : "Ver planos"} ${icon("arrowRight", 15)}</a>
    </div>
  `;
}

function openEditProfile(ctx) {
  const user = getUser() || {};
  const modal = openModal({
    title: "Editar perfil",
    subtitle: "Estes dados ficam somente neste navegador. Não há autenticação real.",
    content: `
      <form class="edit-profile-form" data-edit-form>
        <div class="field">
          <label class="field__label" for="edit-name">Nome</label>
          <input class="input" id="edit-name" name="name" type="text" maxlength="60" value="${escapeHTML(user.name || "")}" required>
        </div>
        <div class="field">
          <label class="field__label" for="edit-email">E-mail</label>
          <input class="input" id="edit-email" name="email" type="email" maxlength="120" value="${escapeHTML(user.email || "")}" required>
          <span class="field__hint">Usado apenas para identificar a conta nesta demonstração.</span>
        </div>
        <p class="field__hint" data-edit-error style="color:#FCA5A5" hidden></p>
      </form>
    `,
    footer: `
      <button class="btn btn--secondary" type="button" data-edit-cancel>Cancelar</button>
      <button class="btn btn--primary" type="button" data-edit-save>Salvar alterações</button>
    `,
    size: "450"
  });

  const name = modal.modal.querySelector("#edit-name");
  const email = modal.modal.querySelector("#edit-email");
  const error = modal.modal.querySelector("[data-edit-error]");

  const save = () => {
    const nameValue = name.value.trim();
    const emailValue = email.value.trim();
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailValue);
    if (nameValue.length < 2) {
      error.hidden = false;
      error.textContent = "Informe um nome com pelo menos 2 caracteres.";
      name.focus();
      return;
    }
    if (!validEmail) {
      error.hidden = false;
      error.textContent = "Informe um e-mail válido.";
      email.focus();
      return;
    }
    saveUser({ name: nameValue, email: emailValue, guest: false });
    modal.close();
    toast({ title: "Perfil atualizado", message: "Seus dados locais foram salvos.", iconName: "user" });
    ctx.refresh({ scroll: false });
  };

  modal.modal.querySelector("[data-edit-save]").addEventListener("click", save);
  modal.modal.querySelector("[data-edit-cancel]").addEventListener("click", () => modal.close());
  modal.modal.querySelector("[data-edit-form]").addEventListener("submit", (event) => {
    event.preventDefault();
    save();
  });
  [name, email].forEach((input) => {
    input.addEventListener("input", () => {
      error.hidden = true;
      input.removeAttribute("aria-invalid");
    });
  });
  name.focus();
}

function bindSwitch(appView, key, prefs, ctx) {
  const input = appView.querySelector(`[data-pref="${key}"]`);
  if (!input) return;
  input.checked = Boolean(prefs[key]);
  input.addEventListener("change", () => {
    savePreference(key, input.checked);
    if (key === "reducedMotion") {
      applyPreferences(getPreferences());
    }
    toast({
      title: "Preferência salva",
      message: input.checked ? "A opção foi ativada." : "A opção foi desativada.",
      iconName: "settings",
      duration: 2200
    });
  });
}

export function renderProfile(appView, ctx) {
  const user = getUser() || { name: "Visitante", email: "", createdAt: new Date().toISOString() };
  const preferences = getPreferences();
  const access = getAccess();
  const planInfo = getPlanInfo();
  const payments = getPayments();
  const vibrationSupported = typeof navigator.vibrate === "function";
  const initials = getInitials(user.name || "PX");

  appView.innerHTML = `
    <div class="profile-view">
      <div class="page-head">
        <div class="page-head__copy">
          <span class="page-head__kicker">${icon("user", 13)} Perfil</span>
          <h2>Seu perfil e configurações.</h2>
          <p>Conta, preferências e controle dos seus dados nesta demonstração.</p>
        </div>
      </div>

      <div class="profile-hero">
        <span class="avatar">${escapeHTML(initials)}</span>
        <div class="profile-hero__copy">
          <h2>${escapeHTML(user.name || "Visitante")}</h2>
          <p>${escapeHTML(user.email || "Conta demonstrativa sem e-mail")}</p>
          <div class="profile-hero__badges">
            <span class="badge badge--neutral">${icon("calendar", 10)} Desde ${formatDateBR(user.createdAt)}</span>
            ${isDemo() ? `<span class="badge badge--demo">dados de exemplo</span>` : `<span class="badge badge--neutral">conta local</span>`}
            <span class="badge ${access.active ? "badge--success" : "badge--neutral"}"><span class="dot"></span>${access.active ? "acesso ativo" : "sem acesso ativo"}</span>
          </div>
        </div>
        <div class="profile-hero__actions">
          <button class="btn btn--secondary btn--sm" type="button" data-edit-profile>${icon("edit", 14)} Editar</button>
        </div>
      </div>

      <div class="settings-grid">
        <div class="settings-stack">
          ${planMarkup(access, planInfo)}

          <div class="app-card settings-card">
            <div class="settings-card__head">
              <div><h3>Preferências de notificações</h3><p>Aplicadas apenas dentro desta demonstração.</p></div>
              ${icon("bell", 16)}
            </div>
            <div class="settings-row">
              <div class="settings-row__copy"><strong>Lembretes de aprendizado</strong><span>Prefere receber lembretes no app. Nenhum push real é enviado nesta versão.</span></div>
              <label class="switch"><input type="checkbox" data-pref="reminders"><span class="switch__track"></span><span class="sr-only">Ativar lembretes</span></label>
            </div>
            <div class="settings-row">
              <div class="settings-row__copy"><strong>Notificações discretas</strong><span>Evita textos íntimos em notificações. Na demonstração, a preferência fica salva localmente.</span></div>
              <label class="switch"><input type="checkbox" data-pref="discreetNotifications"><span class="switch__track"></span><span class="sr-only">Ativar notificações discretas</span></label>
            </div>
          </div>

          <div class="app-card settings-card">
            <div class="settings-card__head">
              <div><h3>Áudio e acessibilidade</h3><p>Controle a experiência de som, movimento e leitura.</p></div>
              ${icon("sliders", 16)}
            </div>
            <div class="settings-row">
              <div class="settings-row__copy"><strong>Sons de fase</strong><span>Usa a Web Audio API durante o Trainer. Você também pode controlar no próprio treino.</span></div>
              <label class="switch"><input type="checkbox" data-pref="audio"><span class="switch__track"></span><span class="sr-only">Ativar sons</span></label>
            </div>
            <div class="settings-row">
              <div class="settings-row__copy"><strong>Vibração</strong><span>${vibrationSupported ? "Disponível neste dispositivo. Aplicada apenas nas sessões." : "Não suportada neste navegador ou dispositivo."}</span></div>
              <label class="switch"><input type="checkbox" data-pref="vibration" ${vibrationSupported ? "" : "disabled"}><span class="switch__track"></span><span class="sr-only">Ativar vibração</span></label>
            </div>
            <div class="settings-row">
              <div class="settings-row__copy"><strong>Reduzir movimento</strong><span>Diminui animações e transições não essenciais.</span></div>
              <label class="switch"><input type="checkbox" data-pref="reducedMotion"><span class="switch__track"></span><span class="sr-only">Reduzir movimento</span></label>
            </div>
            <div class="settings-row">
              <div class="settings-row__copy"><strong>Tamanho do texto</strong><span>Ajusta a escala da interface para melhor leitura.</span></div>
              <div class="segmented" role="group" aria-label="Tamanho do texto">
                <button type="button" data-textsize="normal" class="${preferences.textSize === "large" ? "" : "is-active"}">Padrão</button>
                <button type="button" data-textsize="large" class="${preferences.textSize === "large" ? "is-active" : ""}">Maior</button>
              </div>
            </div>
          </div>
        </div>

        <div class="settings-stack">
          <div class="app-card settings-card">
            <div class="settings-card__head">
              <div><h3>Histórico de pagamentos</h3><p>Demonstração local, sem cobranças reais.</p></div>
              <span class="badge badge--demo">simulado</span>
            </div>
            ${paymentMarkup(payments)}
          </div>

          <div class="app-card settings-card">
            <div class="settings-card__head">
              <div><h3>Privacidade e dados</h3><p>Transparência e controle sobre o que fica neste navegador.</p></div>
              ${icon("shield", 16)}
            </div>
            <div class="privacy-mini">
              <strong>Minimização de dados.</strong> Respostas brutas do quiz e da triagem não são gravadas no localStorage.
              A conta, preferências, atividades e o resumo educativo mínimo ficam neste navegador.
            </div>
            <div class="data-actions">
              <a class="data-action" href="privacidade.html">${icon("fileText", 15)} Política de privacidade ${icon("arrowUpRight", 13)}</a>
              <a class="data-action" href="termos.html">${icon("fileText", 15)} Termos de uso ${icon("arrowUpRight", 13)}</a>
              <button class="data-action" type="button" data-export>${icon("download", 15)} Exportar meus dados</button>
              <button class="data-action data-action--danger" type="button" data-delete>${icon("trash", 15)} Solicitar exclusão dos dados</button>
            </div>
            <p class="field__hint" style="margin-top:10px">Em produção, a exclusão deve ser processada no servidor e abranger todos os registros da conta.</p>
          </div>

          <div class="app-card settings-card">
            <div class="settings-card__head">
              <div><h3>Sessão demonstrativa</h3><p>Idioma, versão e encerramento.</p></div>
              ${icon("info", 16)}
            </div>
            <div class="settings-row">
              <div class="settings-row__copy"><strong>Idioma</strong><span>Português do Brasil</span></div>
              <span class="badge badge--neutral">pt-BR</span>
            </div>
            <div class="settings-row">
              <div class="settings-row__copy"><strong>Versão</strong><span>PelvicX v1.0 · demonstração</span></div>
              <span class="badge badge--demo">demo</span>
            </div>
            <div class="logout-row">
              <button class="btn btn--ghost btn--sm" type="button" data-logout>${icon("logout", 15)} Sair da conta</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  bindSwitch(appView, "reminders", preferences, ctx);
  bindSwitch(appView, "discreetNotifications", preferences, ctx);
  bindSwitch(appView, "audio", preferences, ctx);
  bindSwitch(appView, "vibration", preferences, ctx);
  bindSwitch(appView, "reducedMotion", preferences, ctx);

  appView.querySelectorAll("[data-textsize]").forEach((button) => {
    button.addEventListener("click", () => {
      const size = button.dataset.textsize;
      savePreference("textSize", size);
      applyPreferences(getPreferences());
      appView.querySelectorAll("[data-textsize]").forEach((node) => {
        node.classList.toggle("is-active", node.dataset.textsize === size);
      });
      toast({
        title: "Tamanho do texto atualizado",
        message: size === "large" ? "A interface usa agora uma escala maior." : "A interface voltou ao tamanho padrão.",
        iconName: "eye",
        duration: 2200
      });
    });
  });

  appView.querySelectorAll("[data-edit-profile]").forEach((button) => {
    button.addEventListener("click", () => openEditProfile(ctx));
  });

  appView.querySelector("[data-export]")?.addEventListener("click", () => {
    const payload = exportData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    anchor.href = url;
    anchor.download = `pelvicx-dados-${date}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast({ title: "Exportação preparada", message: "O arquivo JSON foi baixado neste navegador.", iconName: "download" });
  });

  appView.querySelector("[data-delete]")?.addEventListener("click", async () => {
    const confirmed = await confirmDialog({
      title: "Solicitar exclusão dos dados?",
      message:
        "Nesta demonstração, isso apaga imediatamente a conta local, o plano, as atividades, os pagamentos simulados e as preferências deste navegador. A ação não pode ser desfeita. Em produção, a solicitação seria registrada e processada no servidor.",
      confirmLabel: "Apagar meus dados",
      danger: true
    });
    if (!confirmed) return;
    deleteAllData();
    toast({ title: "Dados apagados", message: "Você será direcionado ao acesso.", iconName: "trash" });
    window.setTimeout(() => {
      window.location.href = "login.html";
    }, 600);
  });

  appView.querySelector("[data-logout]")?.addEventListener("click", async () => {
    const confirmed = await confirmDialog({
      title: "Sair da conta?",
      message:
        "Seus dados continuam neste navegador para que você possa voltar. Em uma versão de produção, a sessão e as permissões seriam validadas no servidor.",
      confirmLabel: "Sair"
    });
    if (!confirmed) return;
    signOut();
    window.location.href = "login.html";
  });
}
