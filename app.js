/**
 * Lógica Interativa da Aplicação
 * Pesquisa: Normativos e padrões de lançamento e reúso de esgotos sanitários tratados
 * Autora: Katryne Karla Dutra Lopes
 * Universidade Federal de Juiz de Fora (UFJF) - Engenharia Sanitária e Ambiental (ESA)
 */

document.addEventListener("DOMContentLoaded", () => {
  // Estado da Aplicação
  const appState = {
    selectedUF: null, // No primeiro momento: nenhum estado selecionado
    selectedCategory: "lancamento" // 'lancamento' | 'infiltracao' | 'reuso'
  };

  // Elementos do DOM
  const workspaceEl = document.getElementById("workspace");
  const brazilSvgEl = document.getElementById("brazil-svg");
  const hoverOverlayLayer = document.getElementById("hover-overlay-layer");
  const activeOverlayLayer = document.getElementById("active-overlay-layer");
  const mapTooltipEl = document.getElementById("map-tooltip");
  const searchInputEl = document.getElementById("state-search");

  // Modais
  const infoModalEl = document.getElementById("info-modal");
  const openInfoBtn = document.getElementById("open-info-btn");
  const closeInfoBtn = document.getElementById("close-info-btn");

  const usageModalEl = document.getElementById("usage-modal");
  const openUsageBtn = document.getElementById("open-usage-btn");
  const closeUsageBtn = document.getElementById("close-usage-btn");

  const feedbackModalEl = document.getElementById("feedback-modal");
  const openFeedbackBtn = document.getElementById("open-feedback-btn");
  const closeFeedbackBtn = document.getElementById("close-feedback-btn");

  // Formulário de Feedback
  const feedbackFormEl = document.getElementById("feedback-form");
  const feedbackTypeEl = document.getElementById("feedback-type");
  const feedbackStateEl = document.getElementById("feedback-state");
  const feedbackNameEl = document.getElementById("feedback-name");
  const feedbackEmailEl = document.getElementById("feedback-email");
  const feedbackMessageEl = document.getElementById("feedback-message");
  const feedbackSubmitBtn = document.getElementById("feedback-submit-btn");
  const mailtoFeedbackBtn = document.getElementById("mailto-feedback-btn");
  const copyFeedbackBtn = document.getElementById("copy-feedback-btn");
  const feedbackStatusEl = document.getElementById("feedback-status");

  // Elementos internos do Painel Direito
  const panelUfBadge = document.getElementById("panel-uf-badge");
  const panelStateTitle = document.getElementById("panel-state-title");
  const panelRegionBadge = document.getElementById("panel-region-badge");
  const closePanelBtn = document.getElementById("close-panel-btn");

  // Abas de Categorias
  const catTabBtns = document.querySelectorAll(".cat-tab-btn");

  // Elementos da Tabela de Análise
  const thStateName = document.getElementById("th-state-name");
  const normStateLink = document.getElementById("norm-state-link");
  const normBrasilLink = document.getElementById("norm-brasil-link");
  const normTableBody = document.getElementById("norm-table-body");

  // Elementos do SINISA (Mostrados ao final do painel)
  const sinisaStateTitle = document.getElementById("sinisa-state-title");
  const ies0001StateLabel = document.getElementById("ies0001-state-label");
  const ies0001StateBar = document.getElementById("ies0001-state-bar");
  const ies0001StateVal = document.getElementById("ies0001-state-val");
  const ies0001BrasilBar = document.getElementById("ies0001-brasil-bar");
  const ies0001BrasilVal = document.getElementById("ies0001-brasil-val");

  const ies2004StateLabel = document.getElementById("ies2004-state-label");
  const ies2004StateBar = document.getElementById("ies2004-state-bar");
  const ies2004StateVal = document.getElementById("ies2004-state-val");
  const ies2004BrasilBar = document.getElementById("ies2004-brasil-bar");
  const ies2004BrasilVal = document.getElementById("ies2004-brasil-val");

  // Renderiza a lista verticalizada de estados ao lado do mapa separados por região
  renderVerticalRegionsList();

  // Inicializa eventos do Mapa SVG e Legenda Regional
  initSvgMapEvents();
  initLegendHighlightEvents();

  // Inicializa eventos das Abas de Categorias
  initCategoryTabEvents();

  // Inicializa Busca Rápida
  initSearch();

  // Inicializa Modais (Informações, Modo de Uso, Feedback)
  initAllModals();
  initFeedbackForm();

  // Fecha o painel direito e volta à visão inicial
  if (closePanelBtn) {
    closePanelBtn.addEventListener("click", () => {
      resetStateSelection();
    });
  }

  /**
   * Renderiza um estado na camada de destaque (hover ou seleção) para garantir borda 100% visível
   */
  function renderStateHoverOverlay(uf) {
    if (!uf || uf === appState.selectedUF) return;
    clearStateHoverOverlay();
    const group = document.getElementById(`state-${uf}`);
    if (group) group.classList.add("hovered");
  }

  function clearStateHoverOverlay() {
    document.querySelectorAll(".state-group.hovered").forEach(el => {
      el.classList.remove("hovered");
    });
    if (hoverOverlayLayer) hoverOverlayLayer.innerHTML = "";
  }

  function renderStateActiveOverlay(uf) {
    if (!activeOverlayLayer) return;
    activeOverlayLayer.innerHTML = "";
    if (!uf) return;

    const group = document.getElementById(`state-${uf}`);
    if (!group) return;

    const textEl = group.querySelector("text");
    if (textEl) {
      const textClone = textEl.cloneNode(true);
      textClone.style.fill = "#ffffff";
      textClone.style.filter = "drop-shadow(0 1px 2px rgba(0,0,0,0.5))";
      activeOverlayLayer.appendChild(textClone);
    }
  }

  /**
   * Eventos nos elementos do Mapa SVG
   */
  function initSvgMapEvents() {
    const stateGroups = document.querySelectorAll(".state-group");

    stateGroups.forEach(group => {
      const uf = group.getAttribute("data-uf");
      const name = group.getAttribute("data-name");
      const region = group.getAttribute("data-region");

      group.addEventListener("mouseenter", (e) => {
        renderStateHoverOverlay(uf);
        showTooltip(e, uf, name, region);
      });

      group.addEventListener("mousemove", (e) => {
        moveTooltip(e);
      });

      group.addEventListener("mouseleave", () => {
        clearStateHoverOverlay();
        hideTooltip();
      });

      group.addEventListener("click", () => {
        selectState(uf);
      });

      group.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectState(uf);
        }
      });
    });
  }

  /**
   * Destaca toda uma região geográfica no mapa ao passar o mouse na legenda ou no card da região
   */
  function highlightRegionOnMap(regionName) {
    if (!brazilSvgEl) return;
    clearRegionHighlight();

    brazilSvgEl.classList.add("region-highlight-active");
    document.querySelectorAll(`.state-group[data-region="${regionName}"]`).forEach(el => {
      el.classList.add("region-highlighted");
    });
  }

  function clearRegionHighlight() {
    if (!brazilSvgEl) return;
    brazilSvgEl.classList.remove("region-highlight-active");
    document.querySelectorAll(".state-group.region-highlighted").forEach(el => {
      el.classList.remove("region-highlighted");
    });
  }

  function initLegendHighlightEvents() {
    const legendItems = document.querySelectorAll(".legend-item[data-region]");
    legendItems.forEach(item => {
      const region = item.getAttribute("data-region");
      item.addEventListener("mouseenter", () => highlightRegionOnMap(region));
      item.addEventListener("mouseleave", clearRegionHighlight);
    });
  }

  function showTooltip(e, uf, name, region) {
    mapTooltipEl.innerHTML = `<span class="tooltip-uf">${uf}</span> ${name} (${region})`;
    mapTooltipEl.classList.add("visible");
    moveTooltip(e);
  }

  function moveTooltip(e) {
    const mapCanvasContainer = document.querySelector(".map-canvas-container");
    const rect = mapCanvasContainer.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    mapTooltipEl.style.left = `${x}px`;
    mapTooltipEl.style.top = `${y}px`;
  }

  function hideTooltip() {
    mapTooltipEl.classList.remove("visible");
  }

  /**
   * Renderiza a Lista Verticalizada ao Lado do Mapa (Separada por Região Geográfica)
   */
  function renderVerticalRegionsList() {
    const regionsListEl = document.getElementById("regions-vertical-list");
    if (!regionsListEl) return;

    const regionsMap = {
      "Norte": [],
      "Nordeste": [],
      "Centro-Oeste": [],
      "Sudeste": [],
      "Sul": []
    };

    Object.values(STATES_DATABASE).forEach(state => {
      if (regionsMap[state.regiao]) {
        regionsMap[state.regiao].push(state);
      }
    });

    Object.keys(regionsMap).forEach(reg => {
      regionsMap[reg].sort((a, b) => a.nome.localeCompare(b.nome));
    });

    regionsListEl.innerHTML = "";

    Object.entries(regionsMap).forEach(([regName, states]) => {
      const card = document.createElement("div");
      card.className = "region-card";
      card.setAttribute("data-region", regName);

      card.innerHTML = `
        <div class="region-card-title">
          <span class="region-title-left">
            <span class="region-dot" data-region="${regName}"></span>
            <span>${regName}</span>
          </span>
          <span class="region-count-badge">${states.length}</span>
        </div>
        <div class="states-pills-wrap">
          ${states.map(st => `
            <button type="button" class="state-pill-btn" data-uf="${st.uf}" id="pill-${st.uf}" aria-label="Selecionar ${st.nome}">
              <span class="pill-uf">${st.uf}</span>
              <span class="pill-name">${st.nome}</span>
            </button>
          `).join("")}
        </div>
      `;

      // Hover no título da região destaca toda a região no mapa
      const titleEl = card.querySelector(".region-card-title");
      titleEl.addEventListener("mouseenter", () => highlightRegionOnMap(regName));
      titleEl.addEventListener("mouseleave", clearRegionHighlight);

      regionsListEl.appendChild(card);
    });

    // Ouvintes dos botões na lista lateral
    const pillBtns = document.querySelectorAll(".state-pill-btn");
    pillBtns.forEach(btn => {
      const uf = btn.getAttribute("data-uf");

      btn.addEventListener("click", () => {
        selectState(uf);
      });

      btn.addEventListener("mouseenter", () => {
        renderStateHoverOverlay(uf);
      });

      btn.addEventListener("mouseleave", () => {
        clearStateHoverOverlay();
      });
    });
  }

  /**
   * Seleciona um Estado — busca dados frescos do servidor a cada clique
   */
  function selectState(uf) {
    fetch('https://raw.githubusercontent.com/lucassarchis/mapa-saneamento-ufjf/main/data.js?t=' + Date.now(), { cache: 'no-store' })
      .then(r => r.text())
      .then(js => {
        // Avalia o data.js em um escopo isolado e extrai os dados atualizados
        const fn = new Function(js + '\nreturn { STATES_DATABASE, BRASIL_DATA, PARAM_DEFINITIONS };');
        const fresh = fn();
        const stateData = fresh.STATES_DATABASE[uf];
        if (!stateData) return;

        // Atualiza as variáveis globais em memória com os dados frescos
        Object.assign(STATES_DATABASE, fresh.STATES_DATABASE);
        Object.assign(BRASIL_DATA, fresh.BRASIL_DATA);
        Object.assign(PARAM_DEFINITIONS, fresh.PARAM_DEFINITIONS);

        _renderState(uf, stateData);
      })
      .catch(() => {
        // Fallback: usa dados já em memória se o fetch falhar
        const stateData = STATES_DATABASE[uf];
        if (stateData) _renderState(uf, stateData);
      });
  }

  function _renderState(uf, stateData) {
    appState.selectedUF = uf;
    clearStateHoverOverlay();

    // Atualiza classes ativas no SVG
    document.querySelectorAll(".state-group").forEach(el => {
      el.classList.remove("active");
    });
    const targetGroup = document.getElementById(`state-${uf}`);
    if (targetGroup) {
      targetGroup.classList.add("active");
    }
    renderStateActiveOverlay(uf);

    // Atualiza classes ativas na lista lateral
    document.querySelectorAll(".state-pill-btn").forEach(el => el.classList.remove("active"));
    const targetPill = document.getElementById(`pill-${uf}`);
    if (targetPill) {
      targetPill.classList.add("active");
    }

    // Abre o layout com o painel lateral na DIREITA
    workspaceEl.classList.add("has-state-selected");

    // Preenche o cabeçalho do estado
    panelUfBadge.textContent = stateData.uf;
    panelStateTitle.textContent = stateData.nome;
    panelRegionBadge.textContent = `Região ${stateData.regiao}`;

    // Atualiza a tabela com a categoria ativa
    renderCategoryData();

    // Atualiza os dados do SINISA ao final do painel
    renderSinisaCharts(stateData);
  }

  /**
   * Desfaz a seleção e retorna à visão inicial
   */
  function resetStateSelection() {
    appState.selectedUF = null;
    clearStateHoverOverlay();
    renderStateActiveOverlay(null);

    document.querySelectorAll(".state-group").forEach(el => {
      el.classList.remove("active");
    });
    document.querySelectorAll(".state-pill-btn").forEach(el => el.classList.remove("active"));

    workspaceEl.classList.remove("has-state-selected");
  }

  /**
   * Inicializa as Abas das 3 Opções de Dados
   */
  function initCategoryTabEvents() {
    catTabBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        const cat = btn.getAttribute("data-category");
        appState.selectedCategory = cat;

        catTabBtns.forEach(b => {
          b.classList.remove("active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");

        renderCategoryData();
      });
    });
  }

  /**
   * Renderiza a Tabela de Dados Alinhados (Valores Diretos + Unidade)
   */
  function renderCategoryData() {
    if (!appState.selectedUF) return;

    const state = STATES_DATABASE[appState.selectedUF];
    const cat = appState.selectedCategory;

    const stateCatData = state[cat];
    const brasilCatData = BRASIL_DATA[cat];

    if (!stateCatData || !brasilCatData) return;

    thStateName.textContent = state.nome;

    normStateLink.textContent = `${stateCatData.norma} [LINK]`;
    normStateLink.href = stateCatData.link || "#";

    normBrasilLink.textContent = `${brasilCatData.norma} [LINK]`;
    normBrasilLink.href = brasilCatData.link || "#";

    normTableBody.innerHTML = "";

    const paramKeys = Object.keys(stateCatData.parametros);

    paramKeys.forEach(paramKey => {
      const meta = PARAM_DEFINITIONS[paramKey] || { sigla: paramKey, nome: paramKey, descricao: "" };
      const stateVal = stateCatData.parametros[paramKey] || "-";
      const brasilVal = brasilCatData.parametros[paramKey] || "-";

      const tooltipText = meta.descricao ? `${meta.nome}: ${meta.descricao}` : meta.nome;

      // Converte \n em <br> para preservar formatação multilinha
      function fmt(v) {
        return String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/\n/g,"<br>");
      }

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="td-param" title="${tooltipText}">
          • ${meta.sigla}
        </td>
        <td class="td-state">${fmt(stateVal)}</td>
        <td class="td-brasil">${fmt(brasilVal)}</td>
      `;
      normTableBody.appendChild(tr);
    });
  }

  /**
   * Renderiza os Gráficos Comparativos do SINISA ao Final da Tela
   */
  function renderSinisaCharts(state) {
    const br = BRASIL_DATA.sinisa;
    const st = state.sinisa;

    if (sinisaStateTitle) {
      sinisaStateTitle.textContent = state.nome;
    }

    ies0001StateLabel.textContent = state.nome;
    ies0001StateVal.textContent = `${st.ies0001.toFixed(0)}%`;
    ies0001StateBar.style.width = `${Math.min(st.ies0001, 100)}%`;

    ies0001BrasilVal.textContent = `${br.ies0001.toFixed(0)}%`;
    ies0001BrasilBar.style.width = `${Math.min(br.ies0001, 100)}%`;

    ies2004StateLabel.textContent = state.nome;
    ies2004StateVal.textContent = `${st.ies2004.toFixed(0)}%`;
    ies2004StateBar.style.width = `${Math.min(st.ies2004, 100)}%`;

    ies2004BrasilVal.textContent = `${br.ies2004.toFixed(0)}%`;
    ies2004BrasilBar.style.width = `${Math.min(br.ies2004, 100)}%`;
  }

  /**
   * Busca Rápida de Estados
   */
  function initSearch() {
    if (!searchInputEl) return;

    searchInputEl.addEventListener("input", (e) => {
      const q = e.target.value.trim().toLowerCase();
      if (!q) return;

      const matchedState = Object.values(STATES_DATABASE).find(st =>
        st.uf.toLowerCase() === q ||
        st.nome.toLowerCase().includes(q)
      );

      if (matchedState && q.length >= 2) {
        if (matchedState.uf.toLowerCase() === q || matchedState.nome.toLowerCase() === q) {
          selectState(matchedState.uf);
        }
      }
    });

    searchInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const q = searchInputEl.value.trim().toLowerCase();
        const matchedState = Object.values(STATES_DATABASE).find(st =>
          st.uf.toLowerCase() === q ||
          st.nome.toLowerCase().includes(q)
        );
        if (matchedState) {
          selectState(matchedState.uf);
          searchInputEl.blur();
        }
      }
    });
  }

  /**
   * Controle Unificado de Modais
   */
  function setupModal(modalEl, openBtn, closeBtn, onOpen) {
    if (!modalEl || !openBtn || !closeBtn) return;

    openBtn.addEventListener("click", () => {
      if (typeof onOpen === "function") onOpen();
      modalEl.classList.add("open");
    });

    closeBtn.addEventListener("click", () => {
      modalEl.classList.remove("open");
    });

    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) {
        modalEl.classList.remove("open");
      }
    });
  }

  function initAllModals() {
    setupModal(infoModalEl, openInfoBtn, closeInfoBtn);
    setupModal(usageModalEl, openUsageBtn, closeUsageBtn);
    setupModal(feedbackModalEl, openFeedbackBtn, closeFeedbackBtn, () => {
      if (feedbackStateEl && appState.selectedUF) {
        feedbackStateEl.value = appState.selectedUF;
      }
      if (feedbackStatusEl) {
        feedbackStatusEl.classList.remove("visible");
      }
    });

    // Fecha qualquer modal aberto com a tecla Escape
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        [infoModalEl, usageModalEl, feedbackModalEl].forEach(m => {
          if (m) m.classList.remove("open");
        });
      }
    });
  }

  /**
   * Formulário de Feedback & Perguntas (Envio direto para e-mail)
   */
  function initFeedbackForm() {
    if (!feedbackFormEl || !feedbackStateEl) return;

    const DEST_EMAIL = "lucas.sarchis@gmail.com";

    // Preenche a lista de estados no select
    const sortedStates = Object.values(STATES_DATABASE).sort((a, b) => a.nome.localeCompare(b.nome));
    sortedStates.forEach(st => {
      const opt = document.createElement("option");
      opt.value = st.uf;
      opt.textContent = `${st.nome} (${st.uf})`;
      feedbackStateEl.appendChild(opt);
    });

    function buildFormattedPayload() {
      const tipo = feedbackTypeEl?.value || "Feedback";
      const ufVal = feedbackStateEl?.value || "Geral";
      const ufLabel = ufVal === "Geral" ? "Brasil (Geral)" : `${STATES_DATABASE[ufVal]?.nome || ufVal} (${ufVal})`;
      const nome = feedbackNameEl?.value.trim() || "Visitante / Anônimo";
      const email = feedbackEmailEl?.value.trim() || "";
      const msg = feedbackMessageEl?.value.trim() || "";

      const subject = `[Mapa Saneamento UFJF] ${tipo} - ${ufLabel}`;
      const bodyText = [
        `Assunto: ${tipo}`,
        `Estado/Região: ${ufLabel}`,
        `Nome: ${nome}`,
        email ? `E-mail para resposta: ${email}` : null,
        "",
        "Mensagem / Pergunta:",
        msg
      ].filter(Boolean).join("\n");

      return { tipo, ufLabel, nome, email, msg, subject, bodyText };
    }

    function showStatus(text) {
      if (!feedbackStatusEl) return;
      feedbackStatusEl.textContent = text;
      feedbackStatusEl.classList.add("visible");
    }

    function openMailto(subject, bodyText) {
      const mailtoUrl = `mailto:${DEST_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
      window.location.href = mailtoUrl;
    }

    // Envio direto por e-mail via FormSubmit.co (com fallback para mailto:)
    feedbackFormEl.addEventListener("submit", async (e) => {
      e.preventDefault();
      const { tipo, ufLabel, nome, email, msg, subject, bodyText } = buildFormattedPayload();
      if (!msg) {
        feedbackMessageEl?.focus();
        return;
      }

      // Em arquivo local (file://), usa diretamente o app de e-mail
      if (window.location.protocol === "file:") {
        openMailto(subject, bodyText);
        showStatus(`Abrindo seu aplicativo de e-mail para enviar para ${DEST_EMAIL}...`);
        return;
      }

      const originalBtnHtml = feedbackSubmitBtn ? feedbackSubmitBtn.innerHTML : "";
      if (feedbackSubmitBtn) {
        feedbackSubmitBtn.disabled = true;
        feedbackSubmitBtn.innerHTML = "<span>⏳ Enviando...</span>";
      }

      try {
        const payload = {
          _subject: subject,
          _template: "table",
          _captcha: "false",
          Assunto: tipo,
          Estado: ufLabel,
          Nome: nome,
          Mensagem: msg
        };
        if (email) {
          payload.Email = email;
          payload._replyto = email;
        }

        const res = await fetch(`https://formsubmit.co/ajax/${DEST_EMAIL}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify(payload)
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok && (data.success === "true" || data.success === true || !data.message)) {
          showStatus(`✓ Mensagem enviada diretamente para ${DEST_EMAIL}! Obrigado pela participação.`);
          if (feedbackMessageEl) feedbackMessageEl.value = "";
        } else {
          throw new Error(data.message || "Falha no envio automático");
        }
      } catch {
        openMailto(subject, bodyText);
        showStatus(`Não foi possível enviar automaticamente; abrimos seu aplicativo de e-mail para enviar para ${DEST_EMAIL}.`);
      } finally {
        if (feedbackSubmitBtn) {
          feedbackSubmitBtn.disabled = false;
          feedbackSubmitBtn.innerHTML = originalBtnHtml;
        }
      }
    });

    // Botão opcional para abrir diretamente no app de e-mail padrão
    if (mailtoFeedbackBtn) {
      mailtoFeedbackBtn.addEventListener("click", () => {
        const { msg, subject, bodyText } = buildFormattedPayload();
        if (!msg) {
          feedbackMessageEl?.focus();
          return;
        }
        openMailto(subject, bodyText);
        showStatus(`Abrindo seu aplicativo de e-mail para enviar para ${DEST_EMAIL}.`);
      });
    }

    // Copiar mensagem formatada para área de transferência
    if (copyFeedbackBtn) {
      copyFeedbackBtn.addEventListener("click", async () => {
        const { msg, subject, bodyText } = buildFormattedPayload();
        if (!msg) {
          feedbackMessageEl?.focus();
          return;
        }
        const fullText = `${subject}\n\n${bodyText}`;
        try {
          await navigator.clipboard.writeText(fullText);
          showStatus(`✓ Mensagem copiada! Você pode colá-la para enviar para ${DEST_EMAIL}.`);
        } catch {
          showStatus("Selecione e copie o texto da mensagem acima para enviar.");
        }
      });
    }
  }
});
