/**
 * ADBRAS Piracicaba Caruaru — Core Application & Stealth Admin Manager
 * Arquitetura modular, zero dependências externas, renderização via DocumentFragment.
 */

(() => {
  'use strict';

  const STORAGE_KEY = 'adbras_piracicaba_state_v1';
  const SESSION_AUTH_KEY = 'adbras_admin_unlocked';
  // Hash SHA-256 correspondente à senha "4321"
  const EXPECTED_PIN_HASH = 'fe2592b42a727e977f055947385b709cc82b16b9a87f88c6abf3900d65d0cdc3';

  const ICONS = {
    prayer: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4M4.93 4.93l2.83 2.83M19.07 4.93l-2.83 2.83M12 11a4 4 0 0 1 4 4v5H8v-5a4 4 0 0 1 4-4z"/></svg>',
    video: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
    heart: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    bible: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M12 7v6M9.5 9.5h5"/></svg>',
    pin: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    link: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>'
  };

  const DEFAULT_DATA = {
    links: [
      {
        id: 'lk-1',
        title: 'Pedido de Oração',
        desc: 'Envie seu pedido para nossa equipe de intercessão orar por sua família.',
        btnText: 'Enviar Pedido',
        url: '#congregacoes',
        icon: 'prayer'
      },
      {
        id: 'lk-2',
        title: 'Cultos ao Vivo',
        desc: 'Acompanhe nossas transmissões e mensagens edificantes online.',
        btnText: 'Acessar Canal',
        url: '#eventos',
        icon: 'video'
      },
      {
        id: 'lk-3',
        title: 'Dízimos e Ofertas',
        desc: 'Contribua com a obra missionária e manutenção da Casa do Senhor.',
        btnText: 'Contribuir',
        url: '#cultos',
        icon: 'heart'
      },
      {
        id: 'lk-4',
        title: 'Localização',
        desc: 'Veja os endereços do Templo Sede e das congregações em Caruaru.',
        btnText: 'Ver Unidades',
        url: '#congregacoes',
        icon: 'pin'
      }
    ],
    events: [
      {
        id: 'ev-1',
        title: 'Santa Ceia do Senhor',
        date: '1º Domingo',
        time: '18h30',
        tag: 'Culto Solene',
        location: 'Templo Sede — Piracicaba',
        desc: 'Momento de comunhão, renovação espiritual e celebração em família.'
      },
      {
        id: 'ev-2',
        title: 'Culto de Missões',
        date: '2º Domingo',
        time: '18h30',
        tag: 'SEMAD',
        location: 'Templo Sede — Piracicaba',
        desc: 'Intercessão pelos campos missionários e ministração da Palavra.'
      },
      {
        id: 'ev-3',
        title: 'Encontro de Jovens e Adolescentes',
        date: 'Sábado',
        time: '19h00',
        tag: 'Juventude',
        location: 'Templo Sede — Piracicaba',
        desc: 'Louvor, comunhão e palavra direcionada à juventude.'
      }
    ],
    agenda: [
      {
        id: 'ag-1',
        day: '1ª Semana • Dom',
        time: '18h30',
        title: 'Culto de Santa Ceia',
        dept: 'Toda a Igreja • Templo Sede'
      },
      {
        id: 'ag-2',
        day: '2ª Semana • Qua',
        time: '19h30',
        title: 'Culto de Ensino e Doutrina',
        dept: 'Ministério • Templo Sede'
      },
      {
        id: 'ag-3',
        day: '3ª Semana • Sex',
        time: '19h30',
        title: 'Vigília e Círculo de Oração',
        dept: 'CIBEN / Intercessão • Templo Sede'
      },
      {
        id: 'ag-4',
        day: '4ª Semana • Dom',
        time: '18h30',
        title: 'Culto da Família',
        dept: 'Toda a Igreja • Templo Sede'
      }
    ]
  };

  // Estado reativo em memória
  let state = loadState();
  let toastTimer = null;

  function cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      return {
        links: Array.isArray(parsed.links) ? parsed.links : cloneDefaults().links,
        events: Array.isArray(parsed.events) ? parsed.events : cloneDefaults().events,
        agenda: Array.isArray(parsed.agenda) ? parsed.agenda : cloneDefaults().agenda
      };
    } catch {
      return cloneDefaults();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      showToast('Aviso: armazenamento local indisponível.');
    }
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function sanitizeUrl(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return '#';
    if (trimmed.startsWith('#') || trimmed.startsWith('/')) return trimmed;
    if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  }

  function showToast(message) {
    const toast = document.getElementById('appToast');
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  /* ========================================================================
     Renderização Pública (Batch DOM via DocumentFragment)
     ======================================================================== */

  function renderPublicLinks() {
    const container = document.getElementById('linksGrid');
    if (!container) return;

    if (!state.links.length) {
      container.innerHTML = '<div class="empty-state" style="grid-column:1/-1">Nenhum link cadastrado no momento.</div>';
      return;
    }

    const frag = document.createDocumentFragment();
    state.links.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'card';
      card.setAttribute('role', 'listitem');

      const iconWrap = document.createElement('div');
      iconWrap.className = 'card-icon';
      iconWrap.setAttribute('aria-hidden', 'true');
      iconWrap.innerHTML = ICONS[item.icon] || ICONS.link;

      const title = document.createElement('h3');
      title.textContent = item.title;

      const desc = document.createElement('p');
      desc.textContent = item.desc;

      const link = document.createElement('a');
      link.className = 'btn btn-outline';
      const safeHref = sanitizeUrl(item.url);
      link.href = safeHref;
      link.textContent = item.btnText || 'Acessar';
      if (/^https?:/i.test(safeHref)) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }

      card.append(iconWrap, title, desc, link);
      frag.appendChild(card);
    });

    container.replaceChildren(frag);
  }

  function renderPublicEvents() {
    const container = document.getElementById('upcomingGrid');
    if (!container) return;

    if (!state.events.length) {
      container.innerHTML = '<div class="empty-state" style="grid-column:1/-1">Nenhum próximo evento programado no momento.</div>';
      return;
    }

    const frag = document.createDocumentFragment();
    state.events.forEach((ev) => {
      const article = document.createElement('article');
      article.className = 'event-card';
      article.setAttribute('role', 'listitem');

      const top = document.createElement('div');
      top.className = 'event-top';

      const dateBadge = document.createElement('span');
      dateBadge.className = 'event-date';
      dateBadge.textContent = ev.date;

      const tag = document.createElement('span');
      tag.className = 'event-tag';
      tag.textContent = ev.tag || 'Evento';

      top.append(dateBadge, tag);

      const title = document.createElement('h3');
      title.textContent = ev.title;

      const desc = document.createElement('p');
      desc.className = 'event-desc';
      desc.textContent = ev.desc || 'Participe conosco deste momento especial.';

      const meta = document.createElement('div');
      meta.className = 'event-meta';

      const timeLine = document.createElement('strong');
      timeLine.textContent = `Horário: ${ev.time}`;

      const locLine = document.createElement('span');
      locLine.textContent = ev.location || 'Templo Sede — Piracicaba';

      meta.append(timeLine, locLine);
      article.append(top, title, desc, meta);
      frag.appendChild(article);
    });

    container.replaceChildren(frag);
  }

  function renderPublicAgenda() {
    const list = document.getElementById('agendaList');
    if (!list) return;

    if (!state.agenda.length) {
      list.innerHTML = '<li class="empty-state">Nenhum item registrado na agenda mensal.</li>';
      return;
    }

    const frag = document.createDocumentFragment();
    state.agenda.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'agenda-item';

      const day = document.createElement('span');
      day.className = 'agenda-day';
      day.textContent = item.day;

      const info = document.createElement('div');
      info.className = 'agenda-info';
      const title = document.createElement('strong');
      title.textContent = item.title;
      const dept = document.createElement('span');
      dept.textContent = item.dept || 'Templo Sede';
      info.append(title, dept);

      const time = document.createElement('span');
      time.className = 'agenda-time';
      time.textContent = item.time;

      li.append(day, info, time);
      frag.appendChild(li);
    });

    list.replaceChildren(frag);
  }

  function renderAllPublic() {
    renderPublicLinks();
    renderPublicEvents();
    renderPublicAgenda();
  }

  /* ========================================================================
     Renderização das Listas no Painel Administrativo
     ======================================================================== */

  function createAdminRow(primaryText, secondaryText, type, id) {
    const li = document.createElement('li');
    li.className = 'admin-item-row';

    const info = document.createElement('div');
    info.className = 'admin-item-info';

    const strong = document.createElement('strong');
    strong.textContent = primaryText;

    const span = document.createElement('span');
    span.textContent = secondaryText;

    info.append(strong, span);

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger btn-sm';
    delBtn.textContent = 'Apagar';
    delBtn.dataset.deleteType = type;
    delBtn.dataset.deleteId = id;

    li.append(info, delBtn);
    return li;
  }

  function renderAdminLists() {
    const evList = document.getElementById('adminEventsList');
    const lkList = document.getElementById('adminLinksList');
    const agList = document.getElementById('adminAgendaList');

    if (evList) {
      if (!state.events.length) {
        evList.innerHTML = '<li class="empty-state">Nenhum evento cadastrado.</li>';
      } else {
        const frag = document.createDocumentFragment();
        state.events.forEach((ev) => {
          frag.appendChild(
            createAdminRow(ev.title, `${ev.date} • ${ev.time} — ${ev.location || 'Templo Sede'}`, 'events', ev.id)
          );
        });
        evList.replaceChildren(frag);
      }
    }

    if (lkList) {
      if (!state.links.length) {
        lkList.innerHTML = '<li class="empty-state">Nenhum link cadastrado.</li>';
      } else {
        const frag = document.createDocumentFragment();
        state.links.forEach((lk) => {
          frag.appendChild(
            createAdminRow(lk.title, `${lk.btnText} → ${lk.url}`, 'links', lk.id)
          );
        });
        lkList.replaceChildren(frag);
      }
    }

    if (agList) {
      if (!state.agenda.length) {
        agList.innerHTML = '<li class="empty-state">Agenda mensal vazia.</li>';
      } else {
        const frag = document.createDocumentFragment();
        state.agenda.forEach((ag) => {
          frag.appendChild(
            createAdminRow(`${ag.day} — ${ag.title}`, `${ag.time} • ${ag.dept || 'Templo Sede'}`, 'agenda', ag.id)
          );
        });
        agList.replaceChildren(frag);
      }
    }
  }

  /* ========================================================================
     Autenticação Discreta (Senha "4321") e Controle de Modais
     ======================================================================== */

  async function verifyPin(pin) {
    if (window.crypto && window.crypto.subtle) {
      const encoder = new TextEncoder();
      const buffer = await window.crypto.subtle.digest('SHA-256', encoder.encode(pin));
      const hashHex = Array.from(new Uint8Array(buffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return hashHex === EXPECTED_PIN_HASH;
    }
    // Fallback para contextos sem HTTPS/WebCrypto (ex: abertura direta file://)
    return pin === '4321';
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = true;
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function triggerAdminAccess() {
    if (sessionStorage.getItem(SESSION_AUTH_KEY) === '1') {
      renderAdminLists();
      openModal('adminModal');
      return;
    }
    const authError = document.getElementById('authError');
    const pinInput = document.getElementById('adminPinInput');
    if (authError) authError.hidden = true;
    if (pinInput) pinInput.value = '';
    openModal('authModal');
    setTimeout(() => pinInput && pinInput.focus(), 60);
  }

  function setupStealthTrigger() {
    const secretEl = document.getElementById('secretAdminTrigger');
    let tapCount = 0;
    let tapResetTimer = null;

    if (secretEl) {
      secretEl.addEventListener('click', () => {
        tapCount += 1;
        clearTimeout(tapResetTimer);
        if (tapCount >= 5) {
          tapCount = 0;
          triggerAdminAccess();
          return;
        }
        tapResetTimer = setTimeout(() => {
          tapCount = 0;
        }, 2200);
      });
    }

    // Atalho discreto no teclado (Alt + Shift + A)
    document.addEventListener('keydown', (e) => {
      if (e.altKey && e.shiftKey && e.code === 'KeyA') {
        e.preventDefault();
        triggerAdminAccess();
      }
      if (e.key === 'Escape') {
        closeModal('authModal');
        closeModal('adminModal');
      }
    });
  }

  function setupAdminEvents() {
    // Submissão da senha
    const authForm = document.getElementById('authForm');
    const pinInput = document.getElementById('adminPinInput');
    const authError = document.getElementById('authError');

    if (authForm && pinInput) {
      authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const isValid = await verifyPin(pinInput.value.trim());
        if (isValid) {
          sessionStorage.setItem(SESSION_AUTH_KEY, '1');
          closeModal('authModal');
          renderAdminLists();
          openModal('adminModal');
          showToast('Painel desbloqueado.');
        } else {
          if (authError) authError.hidden = false;
          pinInput.value = '';
          pinInput.classList.remove('is-shaking');
          void pinInput.offsetWidth;
          pinInput.classList.add('is-shaking');
          pinInput.focus();
        }
      });
    }

    // Bloquear sessão
    const logoutBtn = document.getElementById('adminLogoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        sessionStorage.removeItem(SESSION_AUTH_KEY);
        closeModal('adminModal');
        showToast('Painel bloqueado.');
      });
    }

    // Fechar modais via botão ou clique no backdrop
    document.addEventListener('click', (e) => {
      const closeTarget = e.target.closest('[data-close-modal]');
      if (closeTarget) {
        closeModal(closeTarget.dataset.closeModal);
        return;
      }
      if (e.target.classList.contains('modal-backdrop')) {
        closeModal(e.target.id);
      }
    });

    // Alternância de Abas
    const tabButtons = document.querySelectorAll('.admin-tab');
    const tabPanes = document.querySelectorAll('.admin-pane');
    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.tab;
        tabButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        tabPanes.forEach((pane) => {
          const active = pane.id === targetId;
          pane.classList.toggle('is-active', active);
          pane.hidden = !active;
        });
      });
    });

    // Adicionar Evento
    const formAddEvent = document.getElementById('formAddEvent');
    if (formAddEvent) {
      formAddEvent.addEventListener('submit', (e) => {
        e.preventDefault();
        state.events.unshift({
          id: uid('ev'),
          title: document.getElementById('evTitle').value.trim(),
          date: document.getElementById('evDate').value.trim(),
          time: document.getElementById('evTime').value.trim(),
          tag: document.getElementById('evTag').value.trim() || 'Evento',
          location: document.getElementById('evLocation').value.trim() || 'Templo Sede — Piracicaba',
          desc: document.getElementById('evDesc').value.trim()
        });
        saveState();
        renderPublicEvents();
        renderAdminLists();
        formAddEvent.reset();
        showToast('Evento adicionado!');
      });
    }

    // Adicionar Link
    const formAddLink = document.getElementById('formAddLink');
    if (formAddLink) {
      formAddLink.addEventListener('submit', (e) => {
        e.preventDefault();
        state.links.push({
          id: uid('lk'),
          title: document.getElementById('lkTitle').value.trim(),
          btnText: document.getElementById('lkBtnText').value.trim(),
          url: document.getElementById('lkUrl').value.trim(),
          icon: document.getElementById('lkIcon').value,
          desc: document.getElementById('lkDesc').value.trim()
        });
        saveState();
        renderPublicLinks();
        renderAdminLists();
        formAddLink.reset();
        showToast('Link adicionado!');
      });
    }

    // Adicionar Item na Agenda Mensal
    const formAddAgenda = document.getElementById('formAddAgenda');
    if (formAddAgenda) {
      formAddAgenda.addEventListener('submit', (e) => {
        e.preventDefault();
        state.agenda.push({
          id: uid('ag'),
          day: document.getElementById('agDay').value.trim(),
          time: document.getElementById('agTime').value.trim(),
          title: document.getElementById('agTitle').value.trim(),
          dept: document.getElementById('agDept').value.trim() || 'Templo Sede'
        });
        saveState();
        renderPublicAgenda();
        renderAdminLists();
        formAddAgenda.reset();
        showToast('Item adicionado à agenda!');
      });
    }

    // Delegação para Apagar Itens Individuais (Eventos, Links ou Agenda)
    const adminModal = document.getElementById('adminModal');
    if (adminModal) {
      adminModal.addEventListener('click', (e) => {
        const delBtn = e.target.closest('[data-delete-type]');
        if (!delBtn) return;

        const { deleteType, deleteId } = delBtn.dataset;
        if (!Array.isArray(state[deleteType])) return;

        state[deleteType] = state[deleteType].filter((item) => item.id !== deleteId);
        saveState();
        renderAllPublic();
        renderAdminLists();
        showToast('Item removido.');
      });
    }

    // Apagar Toda a Agenda Mensal
    const clearAllAgendaBtn = document.getElementById('clearAllAgendaBtn');
    if (clearAllAgendaBtn) {
      clearAllAgendaBtn.addEventListener('click', () => {
        if (!state.agenda.length) return;
        if (!confirm('Deseja apagar todos os itens da Agenda Mensal?')) return;
        state.agenda = [];
        saveState();
        renderPublicAgenda();
        renderAdminLists();
        showToast('Agenda mensal limpa.');
      });
    }

    // Exportar Backup JSON
    const exportDataBtn = document.getElementById('exportDataBtn');
    if (exportDataBtn) {
      exportDataBtn.addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'adbras-backup.json';
        a.click();
        URL.revokeObjectURL(url);
        showToast('Backup exportado!');
      });
    }

    // Restaurar Dados Padrão
    const resetDefaultBtn = document.getElementById('resetDefaultBtn');
    if (resetDefaultBtn) {
      resetDefaultBtn.addEventListener('click', () => {
        if (!confirm('Restaurar os eventos, links e agenda padrão iniciais?')) return;
        state = cloneDefaults();
        saveState();
        renderAllPublic();
        renderAdminLists();
        showToast('Dados padrão restaurados.');
      });
    }
  }

  /* ========================================================================
     Menu Mobile Acessível
     ======================================================================== */

  function setupMobileMenu() {
    const menuBtn = document.getElementById('menuToggle');
    const nav = document.getElementById('primaryNav');
    if (!menuBtn || !nav) return;

    function toggleMenu(forceState) {
      const isOpen = typeof forceState === 'boolean' ? forceState : !nav.classList.contains('is-open');
      nav.classList.toggle('is-open', isOpen);
      menuBtn.setAttribute('aria-expanded', String(isOpen));
      menuBtn.setAttribute('aria-label', isOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação');
    }

    menuBtn.addEventListener('click', () => toggleMenu());

    nav.addEventListener('click', (e) => {
      if (e.target.tagName === 'A') toggleMenu(false);
    });
  }

  /* ========================================================================
     Inicialização
     ======================================================================== */

  document.addEventListener('DOMContentLoaded', () => {
    renderAllPublic();
    setupMobileMenu();
    setupStealthTrigger();
    setupAdminEvents();
  });
})();
