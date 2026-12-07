/**
 * PelvicX · Pagamentos (DEMONSTRAÇÃO)
 *
 * Nenhuma cobrança real é realizada. Não há coleta de cartão, chave secreta ou
 * token. Em produção, a criação do checkout, a confirmação do pagamento e a
 * liberação de acesso devem ocorrer no servidor, com webhooks assinados.
 */
import {
  PLAN_BY_ID,
  REPORT_PRODUCT,
  brl,
  wait,
  uid,
  formatDateBR,
  addDays
} from "./config.js";
import { icon } from "./icons.js";
import { openModal, setButtonLoading, toast } from "./ui.js";
import {
  getAvailableCredit,
  grantReportAccess,
  activatePlan,
  isReportPurchased,
  getAccess
} from "./storage.js";

const DEMO_LABEL = "Ambiente de demonstração · nenhuma cobrança será realizada";

export function getCheckoutSummary({ kind = "report", planId = null } = {}) {
  if (kind === "report") {
    return {
      kind,
      productId: REPORT_PRODUCT.id,
      name: REPORT_PRODUCT.name,
      description: "Relatório educativo completo + 3 dias de experiência na plataforma.",
      fullCents: REPORT_PRODUCT.priceCents,
      creditCents: 0,
      totalCents: REPORT_PRODUCT.priceCents,
      plan: null
    };
  }
  const plan = PLAN_BY_ID[planId];
  if (!plan) throw new Error("Plano inválido.");
  const creditCents = getAvailableCredit();
  return {
    kind: "plan",
    productId: `plan-${plan.id}`,
    name: `Plano ${plan.name} · ${plan.durationMonths} meses`,
    description: "Acesso completo à plataforma pelo período do plano.",
    fullCents: plan.totalCents,
    creditCents,
    totalCents: Math.max(0, plan.totalCents - creditCents),
    plan
  };
}

/**
 * Prévia de upgrade/troca de plano usada pela oferta.
 * Em produção, a prévia deve vir de um endpoint autenticado para que preço,
 * crédito e período restante não sejam manipuláveis no cliente.
 */
export function preparePlanUpgrade(planId) {
  const summary = getCheckoutSummary({ kind: "plan", planId });
  return {
    currentAccess: getAccess(),
    targetPlan: summary.plan,
    creditCents: summary.creditCents,
    amountDueCents: summary.totalCents,
    demo: true
  };
}

/**
 * Contrato preparado para integração real com gateway/backend.
 * Em produção, esta função chamaria uma API autenticada e retornaria a URL
 * de checkout, sem manipular preços ou créditos no navegador.
 */
export function createCheckoutIntent(summary, { source = "" } = {}) {
  return {
    id: uid("checkout"),
    environment: "demo",
    status: "created",
    source,
    productId: summary.productId,
    productType: summary.kind,
    planId: summary.plan?.id || null,
    displayName: summary.name,
    amountCents: summary.totalCents,
    creditCents: summary.creditCents,
    currency: "BRL",
    createdAt: new Date().toISOString()
  };
}

export async function simulatePayment(intent) {
  const startedAt = performance.now();
  await wait(1350);
  return {
    ...intent,
    status: "demo_approved",
    approvedAt: new Date().toISOString(),
    processingMs: Math.round(performance.now() - startedAt),
    provider: "simulador-local"
  };
}

export function fulfillCheckout(intent) {
  if (intent.productType === "report") {
    if (isReportPurchased()) {
      return { alreadyPurchased: true, access: getAccess() };
    }
    const payment = {
      id: uid("pay"),
      productId: intent.productId,
      type: "report",
      name: intent.displayName,
      amountCents: intent.amountCents,
      creditCents: 0,
      status: "demo_approved",
      environment: "demo",
      createdAt: new Date().toISOString()
    };
    const result = grantReportAccess({ payment });
    document.dispatchEvent(
      new CustomEvent("pelvicx:payment", {
        detail: { intent, payment, result, demo: true }
      })
    );
    return { ...result, payment };
  }

  const plan = PLAN_BY_ID[intent.planId];
  if (!plan) throw new Error("Plano inválido.");
  const creditCents = getAvailableCredit();
  const finalAmount = Math.max(0, plan.totalCents - creditCents);
  const payment = {
    id: uid("pay"),
    productId: `plan-${plan.id}`,
    type: "plan",
    name: `Plano ${plan.name} · ${plan.durationMonths} meses`,
    amountCents: finalAmount,
    creditCents,
    status: "demo_approved",
    environment: "demo",
    createdAt: new Date().toISOString()
  };
  const result = activatePlan(plan, { payment, creditCents });
  document.dispatchEvent(
    new CustomEvent("pelvicx:payment", {
      detail: { intent, payment, result, demo: true }
    })
  );
  return { ...result, payment, creditCents, amountCents: finalAmount };
}

function summaryMarkup(summary) {
  return `
    <div class="checkout-summary" aria-label="Resumo do pedido">
      <div class="checkout-summary__product">
        <span class="icon-tile icon-tile--red">${icon(summary.kind === "report" ? "fileText" : "sparkles", 20)}</span>
        <div>
          <strong>${summary.name}</strong>
          <span>${summary.description}</span>
        </div>
      </div>
      <dl class="checkout-lines">
        <div><dt>Valor do produto</dt><dd>${brl(summary.fullCents)}</dd></div>
        ${
          summary.creditCents
            ? `<div class="is-credit"><dt>Crédito do relatório</dt><dd>− ${brl(summary.creditCents)}</dd></div>`
            : ""
        }
        <div class="checkout-total"><dt>Total ${summary.creditCents ? "adicional" : ""}</dt><dd>${brl(summary.totalCents)}</dd></div>
      </dl>
      <p class="checkout-payment-note">${icon("creditCard", 14)} Pagamento único, sem renovação automática.</p>
    </div>
  `;
}

function demoNoticeMarkup() {
  return `
    <div class="checkout-demo">
      <span class="badge badge--demo"><span class="dot"></span> demonstração</span>
      <p>${DEMO_LABEL}. Em produção, o checkout e a confirmação serão processados no servidor.</p>
    </div>
  `;
}

function successMarkup({ kind, result, summary }) {
  const isPlan = kind === "plan";
  const expires = isPlan ? result.expiresAt : addDays(new Date(), 3).toISOString();
  return `
    <div class="checkout-success">
      <div class="checkout-success__mark">${icon("check", 30)}</div>
      <p class="eyebrow eyebrow--plain">${isPlan ? "Acesso liberado" : "Relatório liberado"}</p>
      <h3>${isPlan ? "Seu plano está ativo." : "Tudo pronto para começar."}</h3>
      <p>${isPlan
        ? `O plano ${summary.plan.name} foi ativado na demonstração. Nenhuma cobrança real foi feita.`
        : "O relatório educativo completo e a experiência introdutória de 3 dias foram liberados nesta demonstração."}</p>
      <div class="checkout-success__receipt">
        <div><span>Produto</span><strong>${summary.name}</strong></div>
        <div><span>Valor simulado</span><strong>${brl(result.payment?.amountCents ?? summary.totalCents)}</strong></div>
        <div><span>Acesso até</span><strong>${formatDateBR(expires)}</strong></div>
      </div>
      <p class="checkout-success__tiny">${icon("info", 14)} Pagamento simulado. Nenhum valor foi cobrado e nenhum dado de cartão foi solicitado.</p>
    </div>
  `;
}

function processingMarkup(summary) {
  return `
    <div class="checkout-processing" role="status" aria-live="polite">
      <div class="checkout-processing__ring"><span></span></div>
      <h3>Confirmando a simulação…</h3>
      <p>Estamos liberando ${summary.kind === "report" ? "seu relatório" : "seu acesso"} no ambiente de demonstração.</p>
    </div>
  `;
}

/**
 * Abre o checkout demonstrativo.
 * @returns {Promise<{purchased:boolean, result?:object}>}
 */
export function openCheckout({ kind = "report", planId = null, source = "" } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    let summary;
    try {
      summary = getCheckoutSummary({ kind, planId });
    } catch (error) {
      toast({ title: "Não foi possível abrir o checkout", message: error.message, iconName: "alert" });
      resolve({ purchased: false });
      return;
    }

    if (kind === "report" && isReportPurchased()) {
      toast({
        title: "Seu relatório já está liberado",
        message: "Você pode acessá-lo novamente quando quiser.",
        iconName: "unlock"
      });
      resolve({ purchased: false, alreadyPurchased: true });
      return;
    }

    const finish = (payload) => {
      if (settled) return;
      settled = true;
      resolve(payload);
    };

    const content = `
      ${demoNoticeMarkup()}
      ${summaryMarkup(summary)}
      <label class="checkbox checkout-consent" for="checkout-consent">
        <input type="checkbox" id="checkout-consent" required>
        <span>Entendo que este é um pagamento simulado, sem cobrança real, e aceito os
        <a href="termos.html" target="_blank" rel="noopener">termos de uso</a> desta demonstração.</span>
      </label>
    `;

    const modal = openModal({
      title: kind === "report" ? "Desbloquear relatório" : "Ativar plano",
      subtitle: kind === "report"
        ? "Relatório educativo completo e 3 dias de experiência."
        : "Pagamento único. O crédito do relatório é aplicado automaticamente.",
      content,
      footer: `
        <button type="button" class="btn btn--secondary" data-checkout-cancel>Cancelar</button>
        <button type="button" class="btn btn--primary" data-checkout-confirm disabled>
          ${icon("lock", 17)} Confirmar simulação · ${brl(summary.totalCents)}
        </button>
      `,
      onClose: () => finish({ purchased: false })
    });

    const consent = modal.modal.querySelector("#checkout-consent");
    const confirm = modal.modal.querySelector("[data-checkout-confirm]");
    const cancel = modal.modal.querySelector("[data-checkout-cancel]");
    consent.addEventListener("change", () => {
      confirm.disabled = !consent.checked;
    });
    cancel.addEventListener("click", () => modal.close());

    confirm.addEventListener("click", async () => {
      if (!consent.checked) return;
      setButtonLoading(confirm, true);
      cancel.disabled = true;
      const intent = createCheckoutIntent(summary, { source });
      modal.setContent(processingMarkup(summary));
      modal.setFooter("");
      try {
        const approved = await simulatePayment(intent);
        const result = fulfillCheckout(approved);
        const titleNode = modal.modal.querySelector("#modal-title");
        const subNode = modal.modal.querySelector(".modal__sub");
        if (titleNode) titleNode.textContent = kind === "report" ? "Relatório liberado" : "Plano ativado";
        if (subNode) subNode.textContent = "Compra demonstrativa concluída com sucesso.";
        modal.setContent(successMarkup({ kind, result, summary }));
        modal.setFooter(
          kind === "report"
            ? `<a class="btn btn--primary" href="relatorio.html">Abrir relatório ${icon("arrowRight", 17, "icon--arrow")}</a>
               <a class="btn btn--secondary" href="planos.html">Ver planos</a>`
            : `<a class="btn btn--primary" href="app.html?welcome=1">Entrar na plataforma ${icon("arrowRight", 17, "icon--arrow")}</a>
               <a class="btn btn--secondary" href="app.html#perfil">Ver meu plano</a>`
        );
        const successPrimary = modal.modal.querySelector(".modal__footer a");
        if (successPrimary) successPrimary.focus();
        document.dispatchEvent(
          new CustomEvent("pelvicx:payment-success", { detail: { kind, result, summary } })
        );
        settlePurchased();
      } catch (error) {
        modal.setContent(`
          <div class="checkout-error" role="alert">
            <span class="icon-tile icon-tile--red">${icon("alert", 22)}</span>
            <h3>Não foi possível concluir a simulação</h3>
            <p>${error?.message || "Tente novamente em instantes."}</p>
          </div>
        `);
        modal.setFooter(`<button type="button" class="btn btn--primary" data-checkout-retry>Voltar</button>`);
        modal.modal.querySelector("[data-checkout-retry]").addEventListener("click", () => modal.close());
      }
    });

    // Resolve o Promise apenas quando o modal for fechado, mantendo a
    // navegação success view disponível para o usuário.
    function settlePurchased() {
      if (settled) return;
      settled = true;
      resolve({ purchased: true, summary });
    }
  });
}

export function initCheckoutButtons() {
  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-checkout]");
    if (!trigger) return;
    event.preventDefault();
    const kind = trigger.dataset.checkout || "report";
    const planId = trigger.dataset.planId || null;
    openCheckout({ kind, planId, source: trigger.dataset.source || "" });
  });
}


