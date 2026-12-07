# PelvicX · Web App V1.0 (demonstração)

Plataforma web educativa de consciência corporal e treinamento guiado do assoalho pélvico masculino. A V1.0 é uma demonstração navegável, funcional e responsiva, preparada para evoluir para um produto comercial com backend, autenticação real e pagamentos validados no servidor.

> **Aviso:** conteúdo educativo demonstrativo, pendente de revisão por profissional de fisioterapia pélvica. A PelvicX não realiza diagnóstico, não estima força muscular e não promete resultados clínicos, urinários ou sexuais.

---

## 1. Stack e decisões de arquitetura

- **HTML5 semântico**, **CSS3** e **JavaScript Vanilla** com ES Modules nativos.
- **SVG** para ícones, ilustrações e gráficos.
- **Web Audio API** para tons de fase no Trainer; **Vibration API** quando suportada.
- **sessionStorage** para respostas brutas do quiz e da triagem.
- **localStorage** apenas para conta demonstrativa, preferências, plano, atividades e resumo educativo mínimo.
- **Nenhum framework de UI** (sem React, Vue, Angular, Bootstrap, Tailwind etc.).
- **Manifest PWA** e ícones maskable presentes. O service worker/offline completo fica como próxima etapa de PWA.
- **Vercel-ready**: site estático, sem build, com cabeçalhos de segurança em `vercel.json`.

### Estrutura de páginas

O funil é composto por páginas estáticas:

```
Landing → Quiz → Resultado → Relatório → Experiência → Planos → App
```

O aplicativo usa rotas em hash para manter a navegação fluida sem servidor:

- `#/inicio`
- `#/treinar`
- `#/aprender/jornada`
- `#/aprender/biblioteca`
- `#/aprender/artigo/:id`
- `#/evolucao`
- `#/perfil`

---

## 2. Como executar

Não há dependências de runtime nem etapa de build.

### Opção A — Python

```bash
cd pelvicx
python -m http.server 4173
```

Abra `http://127.0.0.1:4173`.

### Opção B — qualquer servidor estático

```bash
cd pelvicx
npx serve .
```

> Abrir os arquivos diretamente com `file://` não funciona para o quiz e a plataforma, porque os módulos ES e os JSONs são carregados via `fetch`. Use um servidor local ou a Vercel.

### Deploy na Vercel

1. Importe a pasta `pelvicx/` como projeto estático na Vercel.
2. Framework preset: **Other**.
3. Build command: vazio.
4. Output directory: `.` (ou a raiz do projeto importado).
5. O arquivo `vercel.json` já define cabeçalhos de segurança e cache.

---

## 3. Fluxo de demonstração

### Fluxo comercial completo

1. Landing → **Descobrir meu perfil gratuito**.
2. Quiz de 12 perguntas, com opção de pular perguntas sensíveis.
3. Triagem de segurança separada.
4. Processamento visual curto (sem simular IA ou análise clínica).
5. Resultado gratuito com resumo, segurança e prévia premium bloqueada.
6. **Desbloquear relatório** por R$ 9,90 — checkout explicitamente simulado.
7. Relatório educativo completo + acesso introdutório de 3 dias.
8. Planos completos com crédito automático de R$ 9,90:
   - Essencial: R$ 100,00 / 3 meses — R$ 90,10 após crédito.
   - Evolução: R$ 156,00 / 6 meses — R$ 146,10 após crédito.
   - Performance: R$ 199,00 / 12 meses — R$ 189,10 após crédito.
9. Plataforma com dashboard, Trainer, Jornada, Academy, Evolução e Perfil.

### Entrada rápida para avaliação

Na página de login, use **Explorar com dados de exemplo** para carregar um perfil fictício com plano ativo, 16 sessões, conquistas e conteúdos concluídos. Isso permite avaliar todas as telas rapidamente.

### Pagamentos

- O checkout é **simulado**. Não há coleta de cartão, cobrança real ou validade fiscal.
- A confirmação e liberação ocorrem localmente, apenas para demonstração.
- Em produção, criar checkout, calcular crédito, confirmar pagamento, aplicar upgrade e expirar acesso devem ser operações de servidor, com webhooks assinados e idempotência.
- O código está isolado em `js/payments.js` e documenta o contrato esperado.

---

## 4. Privacidade por desenho

- Respostas cruas do quiz e da triagem **não são gravadas no localStorage**. Ficam apenas em `sessionStorage` e desaparecem ao fechar a aba.
- Dor, sintomas urinários e dificuldade de relaxamento **não são persistidos**.
- O `localStorage` guarda somente:
  - conta local demonstrativa (nome, e-mail);
  - resumo educativo derivado (objetivo, familiaridade autodeclarada, disponibilidade, preferências);
  - plano, relatório, pagamentos simulados e expiração;
  - sessões concluídas, artigos concluídos, favoritos e conquistas;
  - preferências de áudio, vibração, notificações e acessibilidade.
- Nenhuma resposta sensível é inserida em URL, parâmetro de consulta ou evento de anúncio.
- Não há Meta Pixel, Google Ads, analytics ou pílulas de rastreamento nesta demonstração.
- Fontes são auto-hospedadas em `assets/fonts` para evitar requisições a CDNs de terceiros.
- Exportação e exclusão de dados estão disponíveis no Perfil.
- Em produção, autenticação, permissões, criptografia, logs e exclusão precisam ser implementados no servidor.

Consulte `privacidade.html` e `termos.html`.

---

## 5. Estrutura de arquivos

```
pelvicx/
├── index.html
├── quiz.html
├── resultado.html
├── relatorio.html
├── planos.html
├── login.html
├── app.html
├── privacidade.html
├── termos.html
├── manifest.webmanifest
├── vercel.json
├── robots.txt
├── sitemap.xml
├── assets/
│   ├── fonts/               # Inter e Montserrat auto-hospedadas + licenças OFL
│   ├── icons/               # favicon, ícones PWA
│   ├── images/              # capas SVG, OG image
│   └── audio/               # README: áudio sintetizado via Web Audio API
├── css/
│   ├── variables.css        # tokens, font-face, espaçamento, cores
│   ├── global.css           # reset, tipografia, utilitários, acessibilidade
│   ├── components.css       # botões, cards, modais, switches, toasts
│   ├── landing.css          # landing page e chrome público
│   ├── quiz.css             # quiz, triagem e processamento
│   ├── pages.css            # resultado, relatório, planos, login e legal
│   └── app.css              # shell do app, dashboard, trainer, academy,
│                            # evolução, perfil e responsividade
├── js/
│   ├── config.js            # planos, jornada, conquistas, helpers
│   ├── icons.js             # sistema de ícones SVG
│   ├── storage.js           # persistência e regras de acesso
│   ├── payments.js          # checkout simulado e preparado para gateway
│   ├── ui.js                # modais, toasts, preferências, utilidades
│   ├── main.js              # landing e interações
│   ├── quiz.js              # quiz + triagem + processamento
│   ├── result.js            # resultado gratuito
│   ├── report.js            # relatório e gate de acesso
│   ├── plans.js             # planos e crédito
│   ├── auth.js              # login demonstrativo
│   ├── app.js               # shell, rotas e estado do app
│   ├── dashboard.js         # dashboard e progresso do ciclo
│   ├── trainer.js           # motor do PelvicX Trainer
│   ├── journey.js           # etapas educativas
│   ├── academy.js           # biblioteca e leitura
│   ├── progress.js          # evolução, gráficos e conquistas
│   ├── profile.js           # conta, preferências e dados
│   └── legal.js             # páginas legais
└── data/
    ├── questions.json       # 12 perguntas + triagem de segurança
    ├── programs.json        # programa, fases e sessões demonstrativas
    └── articles.json        # 16 artigos educativos e categorias
```

---

## 6. Qualidade de interface e acessibilidade

- Mobile-first, com bottom navigation fixa em cinco seções.
- Sidebar no desktop e transição para bottom nav em telas menores.
- Foco visível, skip links, rótulos ARIA, modais com foco gerenciado e fechamento por `Esc`.
- Preferência de **movimento reduzido** e **tamanho de texto maior** no Perfil.
- Suporte a `prefers-reduced-motion`.
- Estados de carregamento, erro, vazio, seleção, bloqueio e sucesso.
- Áudio e vibração opcionais, com fallback quando a API não é suportada.
- Nenhum botão decorativo: todos os controles implementados têm ação.

---

## 7. Conteúdo e limites clínicos

- Todos os textos educativos estão identificados como demonstrativos e pendentes de revisão por fisioterapeuta pélvico.
- O quiz não faz diagnóstico, não estima força e não atribui doenças.
- A triagem de segurança não é um serviço de emergência e não libera o usuário para exercícios.
- Se a triagem indicar atenção, o Trainer bloqueia sessões de fortalecimento naquela sessão do navegador e orienta avaliação profissional.
- Nenhuma tela exibe percentual de força pélvica, melhora sexual ou resultado clínico.
- Os gráficos representam apenas atividades registradas na plataforma.
- Os tempos e sequências do Trainer estão em `data/programs.json` e são explicitamente demonstrativos.

### Antes de produção

1. Revisão clínica completa por fisioterapeuta pélvico.
2. Revisão jurídica de termos, privacidade e consentimento.
3. Definição de público, contraindicações e fluxo de encaminhamento.
4. Implementação de backend (Supabase ou equivalente), autenticação, RLS e exclusão.
5. Integração real de pagamentos em servidor, com webhooks, idempotência e crédito.
6. Política de retenção, logs e resposta a incidentes.
7. Testes de acessibilidade com usuários e ferramentas especializadas.

---

## 8. Próximos passos técnicos

- **Supabase**: tabelas de conta, perfil mínimo, atividade, conteúdo concluído e pagamentos; RLS por usuário; separar dados de saúde de dados comerciais.
- **Gateway**: criar `POST /api/checkout`, validar preço no servidor, processar webhook, liberar acesso e registrar crédito.
- **PWA**: adicionar service worker com cache versionado, tela offline e estratégia de atualização.
- **Observabilidade**: erros e métricas sem dados sensíveis.
- **Testes**: unitários para motor do Trainer e regras de acesso, E2E para funil e checkout.
- **Notificações**: push real apenas com consentimento explícito e conteúdo discreto.

---

## 9. Validação realizada

- Console sem erros de JavaScript nos fluxos principais.
- Landing, quiz, processamento, resultado, relatório, planos, login, dashboard, Trainer, jornada, Academy, artigo, evolução e perfil navegáveis.
- Layout verificado em desktop (1440px) e mobile (390px).
- Responsividade sem overflow horizontal.
- Checkout simulado, crédito do relatório e liberação de acesso implementados.
- Áudio, vibração, pausa, retomada e encerramento do Trainer implementados.

---

© 2026 PelvicX. Demonstração de produto. Todos os direitos reservados.
