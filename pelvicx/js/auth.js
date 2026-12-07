/**
 * PelvicX · Login demonstrativo
 * Não há autenticação real. Apenas identificação local para a demonstração.
 */
import { wait, getInitials, escapeHTML } from "./config.js";
import { icon } from "./icons.js";
import {
  applyPreferences,
  confirmDialog,
  hydrateIcons,
  initGlobalUI,
  setButtonLoading,
  toast
} from "./ui.js";
import {
  getUser,
  saveUser,
  seedDemo,
  deleteAllData,
  getPreferences,
  isDemo,
  clearSignedOut
} from "./storage.js";

const form = document.querySelector("[data-auth-form]");
const submit = document.querySelector("[data-auth-submit]");
const consent = document.querySelector("#auth-consent");
const nameInput = document.querySelector("#auth-name");
const emailInput = document.querySelector("#auth-email");
const existingRoot = document.querySelector("[data-existing-user]");
let submitting = false;

function renderExistingUser() {
  const user = getUser();
  if (!user) {
    existingRoot.hidden = true;
    return;
  }
  nameInput.value = user.name || "";
  emailInput.value = user.email || "";
  existingRoot.hidden = false;
  existingRoot.innerHTML = `
    <div class="auth-existing">
      <div class="auth-existing__row">
        <span class="avatar">${escapeHTML(getInitials(user.name))}</span>
        <div>
          <strong>${escapeHTML(user.name || "Conta local")}</strong>
          <span>${isDemo() ? "Perfil de demonstração" : escapeHTML(user.email || "Conta demonstrativa")}</span>
        </div>
      </div>
      <button class="btn btn--secondary btn--sm" type="button" data-continue-existing>
        Continuar como ${escapeHTML(user.name || "esta conta")} ${icon("arrowRight", 14)}
      </button>
      <button class="btn btn--ghost btn--sm" type="button" data-reset-local style="width:100%;margin-top:4px;color:var(--text-dim)">Apagar dados locais e começar do zero</button>
    </div>
  `;
  hydrateIcons(existingRoot);
  existingRoot.querySelector("[data-continue-existing]").addEventListener("click", () => {
    clearSignedOut();
    window.location.href = "app.html";
  });
  existingRoot.querySelector("[data-reset-local]").addEventListener("click", async () => {
    const ok = await confirmDialog({
      title: "Apagar dados locais?",
      message:
        "Isso remove a conta demonstrativa, o plano, as atividades e as preferências salvas neste navegador. A ação não pode ser desfeita.",
      confirmLabel: "Apagar dados",
      danger: true
    });
    if (!ok) return;
    deleteAllData();
    toast({ title: "Dados apagados", message: "Você pode começar novamente.", iconName: "trash" });
    window.setTimeout(() => window.location.reload(), 500);
  });
}

function validate() {
  let valid = true;
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);

  nameInput.setAttribute("aria-invalid", String(!name));
  emailInput.setAttribute("aria-invalid", String(!emailOk));

  if (name.length < 2) {
    toast({ title: "Informe seu nome", message: "Use pelo menos 2 caracteres.", iconName: "alert" });
    valid = false;
  } else if (!emailOk) {
    toast({ title: "Confira o e-mail", message: "Digite um endereço de e-mail válido.", iconName: "alert" });
    valid = false;
  } else if (!consent.checked) {
    toast({ title: "Consentimento necessário", message: "Aceite os termos e a política de privacidade para continuar.", iconName: "shield" });
    valid = false;
  }
  return valid;
}

async function handleSubmit(event) {
  event.preventDefault();
  if (submitting || !validate()) return;
  submitting = true;
  setButtonLoading(submit, true);
  clearSignedOut();
  saveUser({
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    guest: false,
    consentAt: new Date().toISOString()
  });
  await wait(520);
  window.location.href = "app.html";
}

async function handleDemoLogin() {
  const existing = getUser();
  if (existing) {
    const ok = await confirmDialog({
      title: "Entrar com dados de exemplo?",
      message:
        "O perfil demonstrativo de Rafael substituirá os dados locais atuais neste navegador. Você poderá apagar esses dados depois na área de perfil.",
      confirmLabel: "Usar demonstração"
    });
    if (!ok) return;
  }
  clearSignedOut();
  seedDemo();
  toast({
    title: "Demonstração carregada",
    message: "Perfil, histórico e plano de exemplo foram criados localmente.",
    iconName: "sparkles"
  });
  window.setTimeout(() => {
    window.location.href = "app.html?welcome=1";
  }, 500);
}

function init() {
  hydrateIcons();
  initGlobalUI();
  applyPreferences(getPreferences());
  renderExistingUser();

  consent.addEventListener("change", () => {
    submit.disabled = !consent.checked;
  });

  form.addEventListener("submit", handleSubmit);
  document.querySelector("[data-demo-login]").addEventListener("click", handleDemoLogin);

  [nameInput, emailInput].forEach((input) => {
    input.addEventListener("input", () => input.removeAttribute("aria-invalid"));
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
