/**
 * ADBRAS Piracicaba Caruaru — Regional 13
 * Script principal modular (v2.0.0)
 * - Renderização dinâmica dos dados (Agenda, Eventos, Congregações, Fotos, Localização)
 * - Menu lateral deslizante (Drawer) acessível
 * - Área da Mídia com senha provisória, troca obrigatória no 1º acesso e hash SHA-256 com salt
 * - CRUD completo, backup JSON, cópia do defaultData e integração opcional com Supabase
 */
(function () {
  'use strict';

  const CFG = window.SITE_CONFIG;
  if (!CFG || !CFG.defaultData) {
    console.error('[ADBRAS R13] Configuração js/config.js não carregada.');
    return;
  }

  /* ========================================================================
     Ícones SVG padronizados (sem emojis)
     ======================================================================== */
  const ICONS = {
    instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    photoBig: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="8" width="36" height="32" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="17" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="m10 34 9-9 7 7 5-5 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="9.8" r="2.6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    arrowUpRight: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6A2.9 2.9 0 0 0 13.4 13.4M6.6 6.8C4.4 8.3 2.5 12 2.5 12s3.5 6.5 9.5 6.5a9.4 9.4 0 0 0 4.8-1.3M9.9 5.8A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16.8 16.8 0 0 1-2.5 3.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.2a1.8 1.8 0 0 0 1.8 1.6h6.4a1.8 1.8 0 0 0 1.8-1.6L18 7M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m8.2 12.3 2.5 2.5 5.1-5.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    alert: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8v4.8M12 16.2h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 10.8v5.2M12 7.6h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  /* ========================================================================
     Estado em memória
     ======================================================================== */
  const state = {
    data: null,
    activeTab: 'eventos',
    editing: {
      eventId: null,
      scheduleId: null,
      albumId: null,
      congId: null
    },
    pendingFirstLogin: false,
    lastFocusedEl: null,
    lockoutTimer: null,
    revealObserver: null
  };

  const MAX_FAILED_ATTEMPTS = 5;
  const LOCKOUT_MS = 30 * 1000;

  /* ========================================================================
     Utilitários seguros
     ======================================================================== */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function makeId(prefix) {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return `${prefix}-${window.crypto.randomUUID().slice(0, 8)}`;
    }
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function escapeHtml(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(raw, fallback = '#') {
    const str = String(raw || '').trim();
    if (!str) return fallback;
    if (str.startsWith('#')) {
      return /^#[a-zA-Z0-9_-]*$/.test(str) ? str : fallback;
    }
    if (str.startsWith('./') || str.startsWith('../') || str.startsWith('/')) {
      return str.startsWith('//') ? fallback : str;
    }
    try {
      const parsed = new URL(str, window.location.origin);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (_) {
      return fallback;
    }
    return fallback;
  }

  function isExternalHttpUrl(url) {
    return /^https?:\/\//i.test(url);
  }

  function isSupabaseActive() {
    return Boolean(
      CFG.supabase &&
      CFG.supabase.enabled &&
      CFG.supabase.url &&
      CFG.supabase.anonKey
    );
  }

  function storageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (_) {
      return false;
    }
  }

  function storageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (_) {
      /* noop */
    }
  }

  function sessionGet(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function sessionSet(key, value) {
    try {
      window.sessionStorage.setItem(key, value);
    } catch (_) {
      /* noop */
    }
  }

  function sessionRemove(key) {
    try {
      window.sessionStorage.removeItem(key);
    } catch (_) {
      /* noop */
    }
  }

  function normalizeData(input) {
    const def = clone(CFG.defaultData);
    if (!input || typeof input !== 'object') return def;

    const links = input.links && typeof input.links === 'object' ? input.links : {};
    const schedule = Array.isArray(input.schedule)
      ? input.schedule
          .filter((d) => d && typeof d === 'object' && String(d.day || '').trim())
          .map((d) => ({
            id: String(d.id || makeId('sch')),
            day: String(d.day).trim(),
            items: Array.isArray(d.items)
              ? d.items.map((x) => String(x || '').trim()).filter(Boolean)
              : []
          }))
      : def.schedule;

    const events = Array.isArray(input.events)
      ? input.events
          .filter((e) => e && typeof e === 'object' && String(e.title || '').trim())
          .map((e) => ({
            id: String(e.id || makeId('evt')),
            date: String(e.date || '').trim(),
            title: String(e.title).trim(),
            description: String(e.description || '').trim()
          }))
      : def.events;

    const congregations = Array.isArray(input.congregations)
      ? input.congregations
          .filter((c) => c && typeof c === 'object' && String(c.name || '').trim())
          .map((c) => ({
            id: String(c.id || makeId('cg')),
            name: String(c.name).trim(),
            instagram: sanitizeUrl(c.instagram, '')
          }))
      : def.congregations;

    const rawPhotos = input.photos && typeof input.photos === 'object' ? input.photos : {};
    const rawMain = rawPhotos.main && typeof rawPhotos.main === 'object' ? rawPhotos.main : {};
    const extras = Array.isArray(rawPhotos.extras)
      ? rawPhotos.extras
          .filter((a) => a && typeof a === 'object' && String(a.title || '').trim())
          .map((a) => ({
            id: String(a.id || makeId('alb')),
            badge: String(a.badge || 'Álbum').trim(),
            title: String(a.title).trim(),
            buttonLabel: String(a.buttonLabel || 'Acessar fotos').trim(),
            url: sanitizeUrl(a.url, '#fotos')
          }))
      : def.photos.extras;

    const loc = input.location && typeof input.location === 'object' ? input.location : {};

    return {
      links: {
        instagramOfficial: sanitizeUrl(links.instagramOfficial, def.links.instagramOfficial),
        calendarUrl: sanitizeUrl(links.calendarUrl, def.links.calendarUrl)
      },
      schedule,
      events,
      congregations,
      photos: {
        main: {
          kicker: String(rawMain.kicker || def.photos.main.kicker).trim(),
          title: String(rawMain.title || def.photos.main.title).trim(),
          description: String(rawMain.description || def.photos.main.description).trim(),
          buttonLabel: String(rawMain.buttonLabel || def.photos.main.buttonLabel).trim(),
          url: sanitizeUrl(rawMain.url, def.photos.main.url)
        },
        extras
      },
      location: {
        heading: String(loc.heading || def.location.heading).trim(),
        address: String(loc.address || def.location.address).trim(),
        note: String(loc.note || def.location.note).trim(),
        mapsUrl: sanitizeUrl(loc.mapsUrl, def.location.mapsUrl),
        cardTitle: String(loc.cardTitle || def.location.cardTitle).trim(),
        cardSubtitle: String(loc.cardSubtitle || def.location.cardSubtitle).trim()
      }
    };
  }

  /* ========================================================================
     Criptografia (SHA-256 com salt + fallback puro JS para file://)
     ======================================================================== */
  function pureSha256Hex(str) {
    function rrot(v, n) {
      return (v >>> n) | (v << (32 - n));
    }
    const bytes = new TextEncoder().encode(str);
    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const buf = new Uint8Array(paddedLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);

    const K = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let i = 0; i < paddedLen; i += 64) {
      for (let t = 0; t < 16; t++) w[t] = view.getUint32(i + t * 4, false);
      for (let t = 16; t < 64; t++) {
        const s0 = rrot(w[t - 15], 7) ^ rrot(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        const s1 = rrot(w[t - 2], 17) ^ rrot(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let t = 0; t < 64; t++) {
        const S1 = rrot(e, 6) ^ rrot(e, 11) ^ rrot(e, 25);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        const S0 = rrot(a, 2) ^ rrot(a, 13) ^ rrot(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    return [h0, h1, h2, h3, h4, h5, h6, h7]
      .map((n) => n.toString(16).padStart(8, '0'))
      .join('');
  }

  async function sha256Hex(text) {
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      try {
        const buf = new TextEncoder().encode(text);
        const digest = await window.crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(digest))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      } catch (_) {
        /* fallback abaixo */
      }
    }
    return pureSha256Hex(text);
  }

  function randomSalt() {
    const arr = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(arr).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  function timingSafeEqual(a, b) {
    const sa = String(a || '');
    const sb = String(b || '');
    if (sa.length !== sb.length) return false;
    let diff = 0;
    for (let i = 0; i < sa.length; i++) {
      diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
    }
    return diff === 0;
  }

  function getAuthRecord() {
    try {
      const raw = storageGet(CFG.authStorageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.salt && parsed.hash) return parsed;
    } catch (_) {
      /* noop */
    }
    return null;
  }

  async function saveNewPassword(plain) {
    const salt = randomSalt();
    const hash = await sha256Hex(`${salt}:${plain}`);
    const record = {
      version: 1,
      salt,
      hash,
      mustChange: false,
      updatedAt: new Date().toISOString()
    };
    storageSet(CFG.authStorageKey, JSON.stringify(record));
    return record;
  }

  async function verifyPassword(plain) {
    const rec = getAuthRecord();
    if (!rec) {
      // Primeiro acesso: compara com a senha inicial provisória do config.js
      const expected = await sha256Hex(`init:${String(CFG.initialMediaPassword || '')}`);
      const provided = await sha256Hex(`init:${String(plain || '')}`);
      return {
        ok: timingSafeEqual(expected, provided),
        mustChange: true
      };
    }
    const candidate = await sha256Hex(`${rec.salt}:${String(plain || '')}`);
    return {
      ok: timingSafeEqual(rec.hash, candidate),
      mustChange: Boolean(rec.mustChange)
    };
  }

  function isAuthenticated() {
    return sessionGet(CFG.sessionStorageKey) === '1';
  }

  function getLockoutState() {
    try {
      const raw = storageGet(CFG.lockoutStorageKey);
      if (!raw) return { attempts: 0, lockedUntil: 0 };
      const parsed = JSON.parse(raw);
      return {
        attempts: Number(parsed.attempts) || 0,
        lockedUntil: Number(parsed.lockedUntil) || 0
      };
    } catch (_) {
      return { attempts: 0, lockedUntil: 0 };
    }
  }

  function setLockoutState(obj) {
    storageSet(CFG.lockoutStorageKey, JSON.stringify(obj));
  }

  function clearLockout() {
    storageRemove(CFG.lockoutStorageKey);
  }

  function passwordStrength(pw) {
    const s = String(pw || '');
    let score = 0;
    if (s.length >= 6) score += 1;
    if (s.length >= 10) score += 1;
    if (/[A-Z]/.test(s) && /[a-z]/.test(s)) score += 1;
    if (/\d/.test(s) || /[^A-Za-z0-9]/.test(s)) score += 1;
    if (score <= 1) return { pct: 25, color: '#ef4444', label: 'Fraca — adicione mais caracteres, números ou maiúsculas.' };
    if (score === 2) return { pct: 55, color: '#f59e0b', label: 'Razoável — misture letras e números.' };
    if (score === 3) return { pct: 80, color: '#ff8a3d', label: 'Boa senha.' };
    return { pct: 100, color: '#22c55e', label: 'Senha forte.' };
  }

  /* ========================================================================
     Persistência local & sincronização opcional com Supabase
     ======================================================================== */
  function loadLocalData() {
    try {
      const raw = storageGet(CFG.storageKey);
      if (raw) return normalizeData(JSON.parse(raw));
    } catch (_) {
      /* fallback padrão */
    }
    return clone(CFG.defaultData);
  }

  async function fetchWithTimeout(url, options = {}, ms = 9000) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), ms);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function pullFromSupabase(silent = true) {
    if (!isSupabaseActive()) return false;
    const base = CFG.supabase.url.replace(/\/+$/, '');
    const table = encodeURIComponent(CFG.supabase.table || 'site_content');
    const rowId = encodeURIComponent(CFG.supabase.rowId || 'regional13');
    const url = `${base}/rest/v1/${table}?id=eq.${rowId}&select=data,updated_at`;
    try {
      const res = await fetchWithTimeout(url, {
        headers: {
          apikey: CFG.supabase.anonKey,
          Authorization: `Bearer ${CFG.supabase.anonKey}`,
          Accept: 'application/json'
        }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rows = await res.json();
      if (Array.isArray(rows) && rows[0] && rows[0].data) {
        state.data = normalizeData(rows[0].data);
        storageSet(CFG.storageKey, JSON.stringify(state.data));
        renderAll();
        if (!silent) showToast('Dados atualizados do servidor Supabase.', 'success');
        return true;
      }
      if (!silent) showToast('Nenhum registro encontrado no Supabase ainda.', 'info');
      return false;
    } catch (err) {
      if (!silent) showToast('Não foi possível consultar o Supabase agora.', 'error');
      console.warn('[ADBRAS R13] Falha ao ler Supabase:', err);
      return false;
    }
  }

  async function pushToSupabase() {
    if (!isSupabaseActive()) return false;
    const base = CFG.supabase.url.replace(/\/+$/, '');
    const table = encodeURIComponent(CFG.supabase.table || 'site_content');
    const url = `${base}/rest/v1/${table}`;
    try {
      const res = await fetchWithTimeout(url, {
        method: 'POST',
        headers: {
          apikey: CFG.supabase.anonKey,
          Authorization: `Bearer ${CFG.supabase.anonKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal'
        },
        body: JSON.stringify({
          id: CFG.supabase.rowId || 'regional13',
          data: state.data,
          updated_at: new Date().toISOString()
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return true;
    } catch (err) {
      console.warn('[ADBRAS R13] Falha ao salvar no Supabase:', err);
      showToast('Salvo neste aparelho, mas o envio ao Supabase falhou (verifique conexão/RLS).', 'error');
      return false;
    }
  }

  async function persistData(toastMsg) {
    const okLocal = storageSet(CFG.storageKey, JSON.stringify(state.data));
    renderAll();
    if (!okLocal) {
      showToast('Atenção: não foi possível salvar no navegador (armazenamento cheio ou bloqueado).', 'error');
      return false;
    }
    if (isSupabaseActive()) {
      const synced = await pushToSupabase();
      if (toastMsg) {
        showToast(synced ? `${toastMsg} (sincronizado online)` : toastMsg, synced ? 'success' : 'info');
      }
      return synced;
    }
    if (toastMsg) showToast(toastMsg, 'success');
    return true;
  }

  /* ========================================================================
     Toasts & Diálogo de confirmação
     ======================================================================== */
  function showToast(message, type = 'info') {
    const stack = $('#toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast ${type === 'error' ? 'is-error' : type === 'success' ? 'is-success' : ''}`;
    const icon = type === 'error' ? ICONS.alert : type === 'success' ? ICONS.check : ICONS.info;
    el.innerHTML = `${icon}<span>${escapeHtml(message)}</span>`;
    stack.appendChild(el);
    window.requestAnimationFrame(() => el.classList.add('is-show'));
    window.setTimeout(() => {
      el.classList.remove('is-show');
      window.setTimeout(() => el.remove(), 280);
    }, 3600);
  }

  function askConfirm(title, message, okLabel = 'Confirmar') {
    return new Promise((resolve) => {
      const modal = $('#confirmModal');
      const titleEl = $('#confirmTitle');
      const msgEl = $('#confirmMessage');
      const okBtn = $('#confirmOkBtn');
      const cancelBtn = $('#confirmCancelBtn');
      if (!modal || !okBtn || !cancelBtn) {
        resolve(false);
        return;
      }

      titleEl.textContent = title;
      msgEl.textContent = message;
      okBtn.textContent = okLabel;
      openModalElement(modal);

      const cleanup = (result) => {
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        modal.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKey);
        closeModalElement(modal);
        resolve(result);
      };

      const onOk = () => cleanup(true);
      const onCancel = () => cleanup(false);
      const onBackdrop = (e) => {
        if (e.target === modal) cleanup(false);
      };
      const onKey = (e) => {
        if (e.key === 'Escape') cleanup(false);
      };

      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      modal.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKey);
      window.setTimeout(() => cancelBtn.focus(), 40);
    });
  }

  /* ========================================================================
     Renderização do site público
     ======================================================================== */
  function renderSchedule() {
    const host = $('#agendaList');
    if (!host) return;
    const list = state.data.schedule || [];
    if (!list.length) {
      host.innerHTML = '<div class="empty-state">Nenhum horário cadastrado no momento.</div>';
      return;
    }
    host.innerHTML = list.map((block) => {
      const itemsHtml = (block.items || [])
        .map((line) => `<div>${escapeHtml(line)}</div>`)
        .join('');
      return `
        <div class="day">
          <strong>${escapeHtml(block.day)}</strong>
          ${itemsHtml}
        </div>
      `;
    }).join('');
  }

  function renderEvents() {
    const grid = $('#upcomingGrid');
    if (!grid) return;
    const events = state.data.events || [];
    if (!events.length) {
      grid.innerHTML = '<div class="empty-state">Nenhum evento próximo cadastrado. Em breve divulgaremos a nova programação.</div>';
    } else {
      grid.innerHTML = events.map((ev) => `
        <article class="event-card">
          ${ev.date ? `<div class="event-date">${escapeHtml(ev.date)}</div>` : ''}
          <h4>${escapeHtml(ev.title)}</h4>
          ${ev.description ? `<p>${escapeHtml(ev.description)}</p>` : ''}
        </article>
      `).join('');
    }

    const calBtn = $('#calendarBtn');
    if (calBtn) {
      const calUrl = sanitizeUrl(state.data.links.calendarUrl, '#proximos-eventos');
      calBtn.setAttribute('href', calUrl);
      if (isExternalHttpUrl(calUrl)) {
        calBtn.setAttribute('target', '_blank');
        calBtn.setAttribute('rel', 'noopener noreferrer');
      } else {
        calBtn.removeAttribute('target');
        calBtn.removeAttribute('rel');
      }
    }
  }

  function renderCongregations() {
    const host = $('#congregationsList');
    const countEl = $('#congCountText');
    const list = state.data.congregations || [];
    if (countEl) countEl.textContent = String(list.length);
    if (!host) return;
    if (!list.length) {
      host.innerHTML = '<div class="empty-state">Nenhuma congregação cadastrada.</div>';
      return;
    }
    host.innerHTML = list.map((cg) => {
      const safeUrl = sanitizeUrl(cg.instagram, '');
      const hasLink = Boolean(safeUrl && isExternalHttpUrl(safeUrl));
      const linkHtml = hasLink
        ? `<a class="insta" target="_blank" rel="noopener noreferrer" href="${escapeHtml(safeUrl)}" aria-label="Instagram de ${escapeHtml(cg.name)}">${ICONS.instagram}</a>`
        : `<span class="insta" style="opacity:.4" aria-hidden="true">${ICONS.instagram}</span>`;
      return `
        <article class="cong">
          <div>
            <h3>${escapeHtml(cg.name)}</h3>
            <small>${hasLink ? 'Instagram oficial' : 'Link em breve'}</small>
          </div>
          ${linkHtml}
        </article>
      `;
    }).join('');
  }

  function renderPhotos() {
    const box = $('#photoBox');
    if (!box) return;
    const main = state.data.photos.main;
    const extras = state.data.photos.extras || [];
    const mainUrl = sanitizeUrl(main.url, '#fotos');

    const extrasHtml = extras.length
      ? `
        <div class="extra-albums">
          ${extras.map((alb) => {
            const u = sanitizeUrl(alb.url, '#fotos');
            const extAttrs = isExternalHttpUrl(u) ? 'target="_blank" rel="noopener noreferrer"' : '';
            return `
              <div class="extra-album-item">
                <div class="kicker kicker-sm">${escapeHtml(alb.badge || 'Álbum')}</div>
                <h4>${escapeHtml(alb.title)}</h4>
                <a class="btn" ${extAttrs} href="${escapeHtml(u)}">
                  ${escapeHtml(alb.buttonLabel || 'Acessar fotos')}
                  <span class="btn-arrow" aria-hidden="true">${ICONS.arrowUpRight}</span>
                </a>
              </div>
            `;
          }).join('')}
        </div>
      `
      : '';

    const mainExtAttrs = isExternalHttpUrl(mainUrl) ? 'target="_blank" rel="noopener noreferrer"' : '';
    box.innerHTML = `
      <div class="big-icon" aria-hidden="true">${ICONS.photoBig}</div>
      <div class="kicker">${escapeHtml(main.kicker)}</div>
      <h3>${escapeHtml(main.title)}</h3>
      <p>${escapeHtml(main.description)}</p>
      <a class="btn primary" ${mainExtAttrs} href="${escapeHtml(mainUrl)}">
        ${escapeHtml(main.buttonLabel)}
        <span class="btn-arrow" aria-hidden="true">${ICONS.arrowUpRight}</span>
      </a>
      ${extrasHtml}
    `;
  }

  function renderLocation() {
    const loc = state.data.location;
    const panel = $('#locationPanel');
    const mapCard = $('#mapCard');
    const safeMaps = sanitizeUrl(loc.mapsUrl, '#localizacao');
    const extAttrs = isExternalHttpUrl(safeMaps) ? 'target="_blank" rel="noopener noreferrer"' : '';

    if (panel) {
      panel.innerHTML = `
        <h3>${escapeHtml(loc.heading)}</h3>
        <p class="address">${escapeHtml(loc.address)}</p>
        <p class="location-note">${escapeHtml(loc.note)}</p>
        <div class="location-cta">
          <a class="btn primary" ${extAttrs} href="${escapeHtml(safeMaps)}">
            Abrir no Google Maps
            <span class="btn-arrow" aria-hidden="true">${ICONS.arrowUpRight}</span>
          </a>
        </div>
      `;
    }
    if (mapCard) {
      mapCard.innerHTML = `
        <div>
          <div class="pin" aria-hidden="true">${ICONS.pin}</div>
          <h3>${escapeHtml(loc.cardTitle)}</h3>
          <p>${escapeHtml(loc.cardSubtitle)}</p>
        </div>
      `;
    }
  }

  function renderOfficialLinks() {
    const insta = sanitizeUrl(state.data.links.instagramOfficial, CFG.defaultData.links.instagramOfficial);
    ['#officialInstaBtn', '#officialInstaCardBtn', '#drawerInstaLink'].forEach((sel) => {
      const el = $(sel);
      if (el) el.setAttribute('href', insta);
    });
  }

  function renderAll() {
    renderSchedule();
    renderEvents();
    renderCongregations();
    renderPhotos();
    renderLocation();
    renderOfficialLinks();
  }

  /* ========================================================================
     Menu Lateral Deslizante (Drawer)
     ======================================================================== */
  const drawer = $('#sideDrawer');
  const drawerBackdrop = $('#drawerBackdrop');
  const menuOpenBtn = $('#menuOpenBtn');
  const menuCloseBtn = $('#menuCloseBtn');

  function isDrawerOpen() {
    return Boolean(drawer && drawer.classList.contains('is-open'));
  }

  function openDrawer() {
    if (!drawer || !drawerBackdrop) return;
    drawerBackdrop.hidden = false;
    drawer.removeAttribute('inert');
    drawer.setAttribute('aria-hidden', 'false');
    if (menuOpenBtn) menuOpenBtn.setAttribute('aria-expanded', 'true');
    document.body.classList.add('no-scroll');
    window.requestAnimationFrame(() => {
      drawerBackdrop.classList.add('is-open');
      drawer.classList.add('is-open');
    });
    window.setTimeout(() => {
      if (menuCloseBtn) menuCloseBtn.focus();
    }, 60);
  }

  function closeDrawer(restoreFocus = true) {
    if (!drawer || !drawerBackdrop || !isDrawerOpen()) return;
    drawerBackdrop.classList.remove('is-open');
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('inert', '');
    if (menuOpenBtn) menuOpenBtn.setAttribute('aria-expanded', 'false');
    if (!hasOpenModal()) document.body.classList.remove('no-scroll');
    window.setTimeout(() => {
      if (!isDrawerOpen()) drawerBackdrop.hidden = true;
    }, 300);
    if (restoreFocus && menuOpenBtn && window.innerWidth <= 960) {
      menuOpenBtn.focus();
    }
  }

  /* ========================================================================
     Controle genérico de modais
     ======================================================================== */
  function hasOpenModal() {
    return $$('.modal-backdrop').some((m) => !m.hidden);
  }

  function openModalElement(modal) {
    if (!modal) return;
    modal.hidden = false;
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
    window.requestAnimationFrame(() => modal.classList.add('is-open'));
  }

  function closeModalElement(modal) {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    window.setTimeout(() => {
      if (!modal.classList.contains('is-open')) {
        modal.hidden = true;
        if (!hasOpenModal() && !isDrawerOpen()) {
          document.body.classList.remove('no-scroll');
        }
      }
    }, 240);
  }

  function initPasswordToggles(root = document) {
    $$('[data-toggle-pass]', root).forEach((btn) => {
      btn.innerHTML = ICONS.eye;
      if (btn.dataset.bound === '1') return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.togglePass);
        if (!target) return;
        const showing = target.type === 'text';
        target.type = showing ? 'password' : 'text';
        btn.innerHTML = showing ? ICONS.eye : ICONS.eyeOff;
        btn.setAttribute('aria-label', showing ? 'Mostrar senha' : 'Ocultar senha');
        btn.setAttribute('aria-pressed', String(!showing));
      });
    });
  }

  /* ========================================================================
     Fluxo de Autenticação (com troca obrigatória no 1º acesso)
     ======================================================================== */
  function stopLockoutCountdown() {
    if (state.lockoutTimer) {
      window.clearInterval(state.lockoutTimer);
      state.lockoutTimer = null;
    }
  }

  function syncLockoutUI() {
    const errEl = $('#loginError');
    const submitBtn = $('#loginSubmitBtn');
    const input = $('#loginPassword');
    stopLockoutCountdown();

    const update = () => {
      const { lockedUntil } = getLockoutState();
      const remaining = lockedUntil - Date.now();
      if (remaining > 0) {
        const secs = Math.ceil(remaining / 1000);
        if (errEl) {
          errEl.hidden = false;
          errEl.textContent = `Muitas tentativas incorretas. Aguarde ${secs}s para tentar novamente.`;
        }
        if (submitBtn) submitBtn.disabled = true;
        if (input) input.disabled = true;
        return true;
      }
      if (submitBtn) submitBtn.disabled = false;
      if (input) input.disabled = false;
      if (errEl && errEl.textContent.startsWith('Muitas tentativas')) {
        errEl.hidden = true;
        errEl.textContent = '';
      }
      stopLockoutCountdown();
      return false;
    };

    if (update()) {
      state.lockoutTimer = window.setInterval(update, 500);
    }
  }

  function showAuthView(mode) {
    const loginForm = $('#loginForm');
    const forceForm = $('#forceChangeForm');
    const titleEl = $('#authModalTitle');
    if (mode === 'force') {
      loginForm.hidden = true;
      forceForm.hidden = false;
      titleEl.textContent = 'Criar senha definitiva';
      $('#forceChangeError').hidden = true;
      $('#newPassFirst').value = '';
      $('#confirmPassFirst').value = '';
      updateStrengthMeter('newPassFirst', 'firstStrengthFill', 'firstStrengthLabel');
      window.setTimeout(() => $('#newPassFirst').focus(), 60);
    } else {
      forceForm.hidden = true;
      loginForm.hidden = false;
      titleEl.textContent = 'Área da Mídia';
      $('#loginError').hidden = true;
      $('#loginPassword').value = '';
      syncLockoutUI();
      window.setTimeout(() => {
        if (!$('#loginPassword').disabled) $('#loginPassword').focus();
      }, 60);
    }
  }

  function updateStrengthMeter(inputId, fillId, labelId) {
    const input = document.getElementById(inputId);
    const fill = document.getElementById(fillId);
    const label = document.getElementById(labelId);
    if (!input || !fill || !label) return;
    if (!input.value) {
      fill.style.width = '0%';
      label.textContent = 'Use pelo menos 6 caracteres (evite a senha provisória).';
      return;
    }
    const res = passwordStrength(input.value);
    fill.style.width = `${res.pct}%`;
    fill.style.background = res.color;
    label.textContent = res.label;
  }

  function openMediaEntry(triggerEl) {
    state.lastFocusedEl = triggerEl || document.activeElement;
    closeDrawer(false);
    if (isAuthenticated()) {
      openMediaPanel();
    } else {
      state.pendingFirstLogin = false;
      showAuthView('login');
      openModalElement($('#authModal'));
    }
  }

  function closeAuthModal() {
    stopLockoutCountdown();
    state.pendingFirstLogin = false;
    closeModalElement($('#authModal'));
    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
  }

  /* ========================================================================
     Painel Principal da Área da Mídia
     ======================================================================== */
  function openMediaPanel() {
    const modal = $('#mediaModal');
    const badge = $('#syncBadge');
    const notice = $('#storageNotice');
    if (isSupabaseActive()) {
      badge.textContent = 'Supabase ativo';
      badge.classList.add('is-cloud');
      notice.innerHTML = '<strong>Sincronização online ativa:</strong> as alterações salvas aqui são enviadas ao Supabase para toda a igreja (e também guardadas em cache neste navegador).';
    } else {
      badge.textContent = 'Modo local';
      badge.classList.remove('is-cloud');
      notice.innerHTML = '<strong>Salvo neste navegador:</strong> sem backend configurado, as edições aparecem apenas neste aparelho. Para publicar para toda a igreja no GitHub Pages, use <strong>Config &amp; Segurança → Copiar defaultData</strong> ou ative o Supabase.';
    }
    renderPanelTab(state.activeTab);
    openModalElement(modal);
  }

  function moveItem(arr, index, delta) {
    const target = index + delta;
    if (target < 0 || target >= arr.length) return false;
    const tmp = arr[index];
    arr[index] = arr[target];
    arr[target] = tmp;
    return true;
  }

  function setActiveTab(tabName) {
    state.activeTab = tabName;
    $$('.tab-btn').forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    renderPanelTab(tabName);
  }

  function renderPanelTab(tabName) {
    const body = $('#panelTabContent');
    if (!body) return;
    if (tabName === 'eventos') renderTabEventos(body);
    else if (tabName === 'agenda') renderTabAgenda(body);
    else if (tabName === 'fotos') renderTabFotos(body);
    else if (tabName === 'congregacoes') renderTabCongregacoes(body);
    else if (tabName === 'config') renderTabConfig(body);
  }

  /* ---- Aba 1: Eventos ---- */
  function renderTabEventos(body) {
    const editingEv = state.editing.eventId
      ? state.data.events.find((e) => e.id === state.editing.eventId)
      : null;

    const listHtml = state.data.events.length
      ? state.data.events.map((ev, i) => `
          <div class="admin-item">
            <div class="admin-item-info">
              <div class="admin-item-meta">${escapeHtml(ev.date || 'Sem data')}</div>
              <div class="admin-item-title">${escapeHtml(ev.title)}</div>
              ${ev.description ? `<div class="admin-item-sub">${escapeHtml(ev.description)}</div>` : ''}
            </div>
            <div class="admin-item-actions">
              <button type="button" class="mini-btn" data-action="ev-up" data-idx="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Mover para cima">${ICONS.up}</button>
              <button type="button" class="mini-btn" data-action="ev-down" data-idx="${i}" ${i === state.data.events.length - 1 ? 'disabled' : ''} aria-label="Mover para baixo">${ICONS.down}</button>
              <button type="button" class="mini-btn" data-action="ev-edit" data-id="${escapeHtml(ev.id)}" aria-label="Editar evento">${ICONS.edit}<span>Editar</span></button>
              <button type="button" class="mini-btn mini-btn-danger" data-action="ev-del" data-id="${escapeHtml(ev.id)}" aria-label="Remover evento">${ICONS.trash}</button>
            </div>
          </div>
        `).join('')
      : '<div class="empty-state">Nenhum evento cadastrado. Use o formulário acima para adicionar o primeiro.</div>';

    body.innerHTML = `
      <div class="admin-box">
        <h3>${editingEv ? 'Editar evento' : 'Adicionar próximo evento'}</h3>
        <p>Os cartões aparecem na seção “Próximos eventos da nossa igreja”.</p>
        <form id="eventForm">
          <div class="admin-grid-2">
            <div class="field">
              <label for="evDate">Data ou período</label>
              <input type="text" id="evDate" placeholder="Ex.: 17 de setembro" value="${escapeHtml(editingEv ? editingEv.date : '')}" required>
            </div>
            <div class="field">
              <label for="evTitle">Título do evento</label>
              <input type="text" id="evTitle" placeholder="Ex.: Congresso de Varões" value="${escapeHtml(editingEv ? editingEv.title : '')}" required>
            </div>
          </div>
          <div class="field">
            <label for="evDesc">Local ou descrição</label>
            <input type="text" id="evDesc" placeholder="Ex.: Na Sede" value="${escapeHtml(editingEv ? editingEv.description : '')}">
          </div>
          <div class="form-actions-row">
            <button type="submit" class="btn primary btn-sm">${editingEv ? 'Salvar alterações' : 'Adicionar evento'}</button>
            ${editingEv ? '<button type="button" class="btn btn-ghost btn-sm" id="evCancelEdit">Cancelar edição</button>' : ''}
          </div>
        </form>
      </div>

      <div class="admin-box">
        <h3>Eventos cadastrados (${state.data.events.length})</h3>
        <div class="admin-list">${listHtml}</div>
      </div>

      <div class="admin-box">
        <h3>Link do botão “Acessar calendário da igreja”</h3>
        <p>Use um link externo (Google Agenda, PDF, etc.) ou mantenha <code>#proximos-eventos</code>.</p>
        <form id="calendarLinkForm">
          <div class="field">
            <label for="calUrlInput">URL do calendário</label>
            <input type="text" id="calUrlInput" value="${escapeHtml(state.data.links.calendarUrl)}" placeholder="#proximos-eventos ou https://...">
          </div>
          <button type="submit" class="btn btn-sm">Salvar link</button>
        </form>
      </div>
    `;

    $('#eventForm', body).addEventListener('submit', async (e) => {
      e.preventDefault();
      const date = $('#evDate', body).value.trim();
      const title = $('#evTitle', body).value.trim();
      const description = $('#evDesc', body).value.trim();
      if (!date || !title) {
        showToast('Preencha a data e o título do evento.', 'error');
        return;
      }
      if (state.editing.eventId) {
        const idx = state.data.events.findIndex((x) => x.id === state.editing.eventId);
        if (idx >= 0) {
          state.data.events[idx] = { ...state.data.events[idx], date, title, description };
        }
        state.editing.eventId = null;
        await persistData('Evento atualizado.');
      } else {
        state.data.events.push({ id: makeId('evt'), date, title, description });
        await persistData('Novo evento adicionado.');
      }
      renderTabEventos(body);
    });

    const cancelEdit = $('#evCancelEdit', body);
    if (cancelEdit) {
      cancelEdit.addEventListener('click', () => {
        state.editing.eventId = null;
        renderTabEventos(body);
      });
    }

    $('#calendarLinkForm', body).addEventListener('submit', async (e) => {
      e.preventDefault();
      const raw = $('#calUrlInput', body).value.trim();
      const safe = sanitizeUrl(raw, '');
      if (!safe) {
        showToast('Informe um link válido (https://... ou #secao).', 'error');
        return;
      }
      state.data.links.calendarUrl = safe;
      await persistData('Link do calendário salvo.');
    });
  }

  /* ---- Aba 2: Agenda / Cultos ---- */
  function renderTabAgenda(body) {
    const editingSch = state.editing.scheduleId
      ? state.data.schedule.find((s) => s.id === state.editing.scheduleId)
      : null;

    const listHtml = state.data.schedule.length
      ? state.data.schedule.map((item, i) => `
          <div class="admin-item">
            <div class="admin-item-info">
              <div class="admin-item-title">${escapeHtml(item.day)}</div>
              <div class="admin-item-sub">${escapeHtml((item.items || []).join(' • '))}</div>
            </div>
            <div class="admin-item-actions">
              <button type="button" class="mini-btn" data-action="sch-up" data-idx="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Mover para cima">${ICONS.up}</button>
              <button type="button" class="mini-btn" data-action="sch-down" data-idx="${i}" ${i === state.data.schedule.length - 1 ? 'disabled' : ''} aria-label="Mover para baixo">${ICONS.down}</button>
              <button type="button" class="mini-btn" data-action="sch-edit" data-id="${escapeHtml(item.id)}" aria-label="Editar dia">${ICONS.edit}<span>Editar</span></button>
              <button type="button" class="mini-btn mini-btn-danger" data-action="sch-del" data-id="${escapeHtml(item.id)}" aria-label="Remover dia">${ICONS.trash}</button>
            </div>
          </div>
        `).join('')
      : '<div class="empty-state">Nenhum dia cadastrado na agenda mensal.</div>';

    body.innerHTML = `
      <div class="admin-box">
        <h3>${editingSch ? 'Editar dia / cultos' : 'Adicionar dia na agenda mensal'}</h3>
        <p>Informe um horário ou atividade por linha no campo abaixo.</p>
        <form id="scheduleForm">
          <div class="field">
            <label for="schDay">Dia ou título do bloco</label>
            <input type="text" id="schDay" placeholder="Ex.: Sexta-feira" value="${escapeHtml(editingSch ? editingSch.day : '')}" required>
          </div>
          <div class="field">
            <label for="schItems">Horários e cultos (um por linha)</label>
            <textarea id="schItems" rows="4" placeholder="19:30 — Culto de Libertação" required>${escapeHtml(editingSch ? (editingSch.items || []).join('\n') : '')}</textarea>
          </div>
          <div class="form-actions-row">
            <button type="submit" class="btn primary btn-sm">${editingSch ? 'Salvar alterações' : 'Adicionar dia'}</button>
            ${editingSch ? '<button type="button" class="btn btn-ghost btn-sm" id="schCancelEdit">Cancelar edição</button>' : ''}
          </div>
        </form>
      </div>

      <div class="admin-box">
        <h3>Programação cadastrada (${state.data.schedule.length})</h3>
        <div class="admin-list">${listHtml}</div>
      </div>
    `;

    $('#scheduleForm', body).addEventListener('submit', async (e) => {
      e.preventDefault();
      const day = $('#schDay', body).value.trim();
      const items = $('#schItems', body).value
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (!day || !items.length) {
        showToast('Informe o dia e pelo menos um horário.', 'error');
        return;
      }
      if (state.editing.scheduleId) {
        const idx = state.data.schedule.findIndex((s) => s.id === state.editing.scheduleId);
        if (idx >= 0) state.data.schedule[idx] = { ...state.data.schedule[idx], day, items };
        state.editing.scheduleId = null;
        await persistData('Agenda atualizada.');
      } else {
        state.data.schedule.push({ id: makeId('sch'), day, items });
        await persistData('Dia adicionado à agenda.');
      }
      renderTabAgenda(body);
    });

    const cancelEdit = $('#schCancelEdit', body);
    if (cancelEdit) {
      cancelEdit.addEventListener('click', () => {
        state.editing.scheduleId = null;
        renderTabAgenda(body);
      });
    }
  }

  /* ---- Aba 3: Fotos / Álbuns ---- */
  function renderTabFotos(body) {
    const main = state.data.photos.main;
    const extras = state.data.photos.extras || [];
    const editingAlb = state.editing.albumId
      ? extras.find((a) => a.id === state.editing.albumId)
      : null;

    const listHtml = extras.length
      ? extras.map((alb, i) => `
          <div class="admin-item">
            <div class="admin-item-info">
              <div class="admin-item-meta">${escapeHtml(alb.badge || 'Álbum')}</div>
              <div class="admin-item-title">${escapeHtml(alb.title)}</div>
              <div class="admin-item-sub">${escapeHtml(alb.url)}</div>
            </div>
            <div class="admin-item-actions">
              <button type="button" class="mini-btn" data-action="alb-up" data-idx="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Mover para cima">${ICONS.up}</button>
              <button type="button" class="mini-btn" data-action="alb-down" data-idx="${i}" ${i === extras.length - 1 ? 'disabled' : ''} aria-label="Mover para baixo">${ICONS.down}</button>
              <button type="button" class="mini-btn" data-action="alb-edit" data-id="${escapeHtml(alb.id)}" aria-label="Editar álbum">${ICONS.edit}<span>Editar</span></button>
              <button type="button" class="mini-btn mini-btn-danger" data-action="alb-del" data-id="${escapeHtml(alb.id)}" aria-label="Remover álbum">${ICONS.trash}</button>
            </div>
          </div>
        `).join('')
      : '<div class="empty-state">Nenhum álbum extra cadastrado.</div>';

    body.innerHTML = `
      <div class="admin-box">
        <h3>Álbum principal oficial</h3>
        <p>Destaque central da seção de fotos do site.</p>
        <form id="mainAlbumForm">
          <div class="admin-grid-2">
            <div class="field">
              <label for="mainAlbKicker">Subtítulo superior</label>
              <input type="text" id="mainAlbKicker" value="${escapeHtml(main.kicker)}" required>
            </div>
            <div class="field">
              <label for="mainAlbTitle">Título principal</label>
              <input type="text" id="mainAlbTitle" value="${escapeHtml(main.title)}" required>
            </div>
          </div>
          <div class="field">
            <label for="mainAlbDesc">Descrição</label>
            <textarea id="mainAlbDesc" rows="2" required>${escapeHtml(main.description)}</textarea>
          </div>
          <div class="admin-grid-2">
            <div class="field">
              <label for="mainAlbLabel">Texto do botão</label>
              <input type="text" id="mainAlbLabel" value="${escapeHtml(main.buttonLabel)}" required>
            </div>
            <div class="field">
              <label for="mainAlbUrl">Link do Google Fotos</label>
              <input type="url" id="mainAlbUrl" value="${escapeHtml(main.url)}" placeholder="https://photos.app.goo.gl/..." required>
            </div>
          </div>
          <button type="submit" class="btn primary btn-sm">Salvar álbum principal</button>
        </form>
      </div>

      <div class="admin-box">
        <h3>${editingAlb ? 'Editar álbum extra' : 'Adicionar novo álbum de evento'}</h3>
        <p>Exibe um bloco extra logo abaixo do álbum oficial (como o Congresso UMADP 2026).</p>
        <form id="extraAlbumForm">
          <div class="admin-grid-2">
            <div class="field">
              <label for="exAlbBadge">Etiqueta</label>
              <input type="text" id="exAlbBadge" placeholder="Ex.: Novo álbum" value="${escapeHtml(editingAlb ? editingAlb.badge : 'Novo álbum')}">
            </div>
            <div class="field">
              <label for="exAlbTitle">Nome do evento / álbum</label>
              <input type="text" id="exAlbTitle" placeholder="Ex.: CONGRESSO DE VARÕES 2026" value="${escapeHtml(editingAlb ? editingAlb.title : '')}" required>
            </div>
          </div>
          <div class="admin-grid-2">
            <div class="field">
              <label for="exAlbLabel">Texto do botão</label>
              <input type="text" id="exAlbLabel" placeholder="Ex.: Acessar fotos do evento" value="${escapeHtml(editingAlb ? editingAlb.buttonLabel : '')}" required>
            </div>
            <div class="field">
              <label for="exAlbUrl">Link do álbum</label>
              <input type="url" id="exAlbUrl" placeholder="https://photos.app.goo.gl/..." value="${escapeHtml(editingAlb ? editingAlb.url : '')}" required>
            </div>
          </div>
          <div class="form-actions-row">
            <button type="submit" class="btn primary btn-sm">${editingAlb ? 'Salvar alterações' : 'Adicionar álbum'}</button>
            ${editingAlb ? '<button type="button" class="btn btn-ghost btn-sm" id="albCancelEdit">Cancelar edição</button>' : ''}
          </div>
        </form>
      </div>

      <div class="admin-box">
        <h3>Álbuns extras (${extras.length})</h3>
        <div class="admin-list">${listHtml}</div>
      </div>
    `;

    $('#mainAlbumForm', body).addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = sanitizeUrl($('#mainAlbUrl', body).value.trim(), '');
      if (!isExternalHttpUrl(url)) {
        showToast('Use um link https:// válido para o álbum principal.', 'error');
        return;
      }
      state.data.photos.main = {
        kicker: $('#mainAlbKicker', body).value.trim(),
        title: $('#mainAlbTitle', body).value.trim(),
        description: $('#mainAlbDesc', body).value.trim(),
        buttonLabel: $('#mainAlbLabel', body).value.trim(),
        url
      };
      await persistData('Álbum principal atualizado.');
    });

    $('#extraAlbumForm', body).addEventListener('submit', async (e) => {
      e.preventDefault();
      const badge = $('#exAlbBadge', body).value.trim() || 'Novo álbum';
      const title = $('#exAlbTitle', body).value.trim();
      const buttonLabel = $('#exAlbLabel', body).value.trim() || 'Acessar fotos';
      const url = sanitizeUrl($('#exAlbUrl', body).value.trim(), '');
      if (!title || !isExternalHttpUrl(url)) {
        showToast('Preencha o título e um link https:// válido.', 'error');
        return;
      }
      if (state.editing.albumId) {
        const idx = state.data.photos.extras.findIndex((a) => a.id === state.editing.albumId);
        if (idx >= 0) {
          state.data.photos.extras[idx] = { ...state.data.photos.extras[idx], badge, title, buttonLabel, url };
        }
        state.editing.albumId = null;
        await persistData('Álbum extra atualizado.');
      } else {
        state.data.photos.extras.push({ id: makeId('alb'), badge, title, buttonLabel, url });
        await persistData('Novo álbum adicionado.');
      }
      renderTabFotos(body);
    });

    const cancelEdit = $('#albCancelEdit', body);
    if (cancelEdit) {
      cancelEdit.addEventListener('click', () => {
        state.editing.albumId = null;
        renderTabFotos(body);
      });
    }
  }

  /* ---- Aba 4: Congregações & Links ---- */
  function renderTabCongregacoes(body) {
    const list = state.data.congregations || [];
    const loc = state.data.location;
    const editingCg = state.editing.congId
      ? list.find((c) => c.id === state.editing.congId)
      : null;

    const listHtml = list.length
      ? list.map((cg, i) => `
          <div class="admin-item">
            <div class="admin-item-info">
              <div class="admin-item-title">${escapeHtml(cg.name)}</div>
              <div class="admin-item-sub">${escapeHtml(cg.instagram || 'Sem link')}</div>
            </div>
            <div class="admin-item-actions">
              <button type="button" class="mini-btn" data-action="cg-up" data-idx="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Mover para cima">${ICONS.up}</button>
              <button type="button" class="mini-btn" data-action="cg-down" data-idx="${i}" ${i === list.length - 1 ? 'disabled' : ''} aria-label="Mover para baixo">${ICONS.down}</button>
              <button type="button" class="mini-btn" data-action="cg-edit" data-id="${escapeHtml(cg.id)}" aria-label="Editar congregação">${ICONS.edit}<span>Editar</span></button>
              <button type="button" class="mini-btn mini-btn-danger" data-action="cg-del" data-id="${escapeHtml(cg.id)}" aria-label="Remover congregação">${ICONS.trash}</button>
            </div>
          </div>
        `).join('')
      : '<div class="empty-state">Nenhuma congregação cadastrada.</div>';

    body.innerHTML = `
      <div class="admin-box">
        <h3>Instagram Oficial da Regional 13</h3>
        <form id="officialLinksForm">
          <div class="field">
            <label for="officialInstaInput">URL do Instagram oficial</label>
            <input type="url" id="officialInstaInput" value="${escapeHtml(state.data.links.instagramOfficial)}" required>
          </div>
          <button type="submit" class="btn btn-sm">Salvar Instagram oficial</button>
        </form>
      </div>

      <div class="admin-box">
        <h3>${editingCg ? 'Editar congregação' : 'Adicionar congregação'}</h3>
        <form id="congForm">
          <div class="admin-grid-2">
            <div class="field">
              <label for="cgName">Nome da congregação</label>
              <input type="text" id="cgName" placeholder="Ex.: São João da Escócia" value="${escapeHtml(editingCg ? editingCg.name : '')}" required>
            </div>
            <div class="field">
              <label for="cgInsta">Link do Instagram</label>
              <input type="url" id="cgInsta" placeholder="https://www.instagram.com/..." value="${escapeHtml(editingCg ? editingCg.instagram : '')}">
            </div>
          </div>
          <div class="form-actions-row">
            <button type="submit" class="btn primary btn-sm">${editingCg ? 'Salvar alterações' : 'Adicionar congregação'}</button>
            ${editingCg ? '<button type="button" class="btn btn-ghost btn-sm" id="cgCancelEdit">Cancelar edição</button>' : ''}
          </div>
        </form>
      </div>

      <div class="admin-box">
        <h3>Congregações cadastradas (${list.length})</h3>
        <div class="admin-list">${listHtml}</div>
      </div>

      <div class="admin-box">
        <h3>Localização da Sede</h3>
        <form id="locationForm">
          <div class="field">
            <label for="locHeading">Título do card</label>
            <input type="text" id="locHeading" value="${escapeHtml(loc.heading)}" required>
          </div>
          <div class="admin-grid-2">
            <div class="field">
              <label for="locAddress">Endereço completo</label>
              <input type="text" id="locAddress" value="${escapeHtml(loc.address)}" required>
            </div>
            <div class="field">
              <label for="locNote">Observação</label>
              <input type="text" id="locNote" value="${escapeHtml(loc.note)}">
            </div>
          </div>
          <div class="admin-grid-2">
            <div class="field">
              <label for="locCardTitle">Título do mapa</label>
              <input type="text" id="locCardTitle" value="${escapeHtml(loc.cardTitle)}">
            </div>
            <div class="field">
              <label for="locCardSub">Subtítulo do mapa</label>
              <input type="text" id="locCardSub" value="${escapeHtml(loc.cardSubtitle)}">
            </div>
          </div>
          <div class="field">
            <label for="locMapsUrl">Link do Google Maps</label>
            <input type="url" id="locMapsUrl" value="${escapeHtml(loc.mapsUrl)}" required>
          </div>
          <button type="submit" class="btn btn-sm">Salvar localização</button>
        </form>
      </div>
    `;

    $('#officialLinksForm', body).addEventListener('submit', async (e) => {
      e.preventDefault();
      const safe = sanitizeUrl($('#officialInstaInput', body).value.trim(), '');
      if (!isExternalHttpUrl(safe)) {
        showToast('Informe um link https:// válido para o Instagram oficial.', 'error');
        return;
      }
      state.data.links.instagramOfficial = safe;
      await persistData('Instagram oficial atualizado.');
    });

    $('#congForm', body).addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('#cgName', body).value.trim();
      const rawUrl = $('#cgInsta', body).value.trim();
      const instagram = rawUrl ? sanitizeUrl(rawUrl, '') : '';
      if (!name) {
        showToast('Informe o nome da congregação.', 'error');
        return;
      }
      if (rawUrl && !isExternalHttpUrl(instagram)) {
        showToast('Use um link https:// válido para o Instagram ou deixe em branco.', 'error');
        return;
      }
      if (state.editing.congId) {
        const idx = state.data.congregations.findIndex((c) => c.id === state.editing.congId);
        if (idx >= 0) state.data.congregations[idx] = { ...state.data.congregations[idx], name, instagram };
        state.editing.congId = null;
        await persistData('Congregação atualizada.');
      } else {
        state.data.congregations.push({ id: makeId('cg'), name, instagram });
        await persistData('Congregação adicionada.');
      }
      renderTabCongregacoes(body);
    });

    const cancelEdit = $('#cgCancelEdit', body);
    if (cancelEdit) {
      cancelEdit.addEventListener('click', () => {
        state.editing.congId = null;
        renderTabCongregacoes(body);
      });
    }

    $('#locationForm', body).addEventListener('submit', async (e) => {
      e.preventDefault();
      const mapsUrl = sanitizeUrl($('#locMapsUrl', body).value.trim(), '');
      if (!isExternalHttpUrl(mapsUrl)) {
        showToast('Informe um link https:// válido do Google Maps.', 'error');
        return;
      }
      state.data.location = {
        heading: $('#locHeading', body).value.trim(),
        address: $('#locAddress', body).value.trim(),
        note: $('#locNote', body).value.trim(),
        cardTitle: $('#locCardTitle', body).value.trim(),
        cardSubtitle: $('#locCardSub', body).value.trim(),
        mapsUrl
      };
      await persistData('Localização atualizada.');
    });
  }

  /* ---- Aba 5: Config & Segurança ---- */
  function renderTabConfig(body) {
    const syncSection = isSupabaseActive()
      ? `
        <div class="admin-box">
          <h3>Sincronização online (Supabase)</h3>
          <p>Envie manualmente os dados locais para a nuvem ou recarregue a versão publicada no servidor.</p>
          <div class="form-actions-row">
            <button type="button" class="btn primary btn-sm" id="syncPushBtn">Enviar para o Supabase</button>
            <button type="button" class="btn btn-ghost btn-sm" id="syncPullBtn">Buscar do Supabase</button>
          </div>
        </div>
      `
      : '';

    body.innerHTML = `
      ${syncSection}

      <div class="admin-box">
        <h3>Alterar senha da Área da Mídia</h3>
        <p>A senha é armazenada neste navegador com hash SHA-256 e salt aleatório.</p>
        <form id="changePassForm" autocomplete="off">
          <div class="field">
            <label for="curPass">Senha atual</label>
            <div class="password-wrap">
              <input type="password" id="curPass" required autocomplete="current-password">
              <button type="button" class="eye-btn" data-toggle-pass="curPass" aria-label="Mostrar senha" aria-pressed="false"></button>
            </div>
          </div>
          <div class="admin-grid-2">
            <div class="field">
              <label for="updPass">Nova senha</label>
              <div class="password-wrap">
                <input type="password" id="updPass" minlength="6" required autocomplete="new-password">
                <button type="button" class="eye-btn" data-toggle-pass="updPass" aria-label="Mostrar senha" aria-pressed="false"></button>
              </div>
              <div class="strength-bar" aria-hidden="true"><span id="updStrengthFill"></span></div>
              <small class="field-help" id="updStrengthLabel">Mínimo de 6 caracteres.</small>
            </div>
            <div class="field">
              <label for="updPassConf">Confirmar nova senha</label>
              <div class="password-wrap">
                <input type="password" id="updPassConf" minlength="6" required autocomplete="new-password">
                <button type="button" class="eye-btn" data-toggle-pass="updPassConf" aria-label="Mostrar senha" aria-pressed="false"></button>
              </div>
            </div>
          </div>
          <button type="submit" class="btn primary btn-sm">Atualizar senha</button>
        </form>
      </div>

      <div class="admin-box">
        <h3>Backup e publicação no GitHub Pages</h3>
        <p>Exporte um backup em JSON, restaure de um arquivo salvo ou copie o bloco <code>defaultData</code> atualizado para colar em <code>js/config.js</code> e publicar para toda a igreja.</p>
        <div class="form-actions-row">
          <button type="button" class="btn btn-sm" id="exportJsonBtn">Exportar backup (.json)</button>
          <button type="button" class="btn btn-ghost btn-sm" id="importJsonBtn">Importar backup (.json)</button>
          <input type="file" accept="application/json,.json" id="importJsonFile" class="file-input-hidden">
          <button type="button" class="btn primary btn-sm" id="copyDefaultDataBtn">Copiar defaultData atualizado</button>
        </div>
      </div>

      <div class="admin-box">
        <h3>Restaurar dados originais</h3>
        <p>Reverte agenda, eventos, álbuns, congregações e localização para os valores iniciais de <code>js/config.js</code> (não apaga a senha definitiva).</p>
        <button type="button" class="btn btn-danger btn-sm" id="resetDataBtn">Restaurar padrões de fábrica</button>
      </div>
    `;

    initPasswordToggles(body);

    const updPass = $('#updPass', body);
    updPass.addEventListener('input', () => updateStrengthMeter('updPass', 'updStrengthFill', 'updStrengthLabel'));

    $('#changePassForm', body).addEventListener('submit', async (e) => {
      e.preventDefault();
      const cur = $('#curPass', body).value;
      const nw = $('#updPass', body).value;
      const cf = $('#updPassConf', body).value;
      const check = await verifyPassword(cur);
      if (!check.ok) {
        showToast('A senha atual está incorreta.', 'error');
        return;
      }
      if (nw.length < 6) {
        showToast('A nova senha precisa ter pelo menos 6 caracteres.', 'error');
        return;
      }
      if (nw === String(CFG.initialMediaPassword || '')) {
        showToast('Escolha uma senha diferente da provisória inicial.', 'error');
        return;
      }
      if (nw !== cf) {
        showToast('A confirmação não confere com a nova senha.', 'error');
        return;
      }
      await saveNewPassword(nw);
      $('#changePassForm', body).reset();
      updateStrengthMeter('updPass', 'updStrengthFill', 'updStrengthLabel');
      showToast('Senha definitiva atualizada com sucesso.', 'success');
    });

    $('#exportJsonBtn', body).addEventListener('click', () => {
      const payload = {
        app: 'ADBRAS Piracicaba Caruaru — Regional 13',
        version: CFG.appVersion,
        exportedAt: new Date().toISOString(),
        data: state.data
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `adbras-r13-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Backup JSON baixado.', 'success');
    });

    const importFile = $('#importJsonFile', body);
    $('#importJsonBtn', body).addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', () => {
      const file = importFile.files && importFile.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const parsed = JSON.parse(String(reader.result || ''));
          const candidate = parsed && parsed.data ? parsed.data : parsed;
          if (!candidate || typeof candidate !== 'object') throw new Error('invalid');
          const confirmed = await askConfirm(
            'Importar backup',
            `Deseja substituir os dados atuais pelo conteúdo de "${file.name}"?`,
            'Importar'
          );
          if (!confirmed) return;
          state.data = normalizeData(candidate);
          state.editing = { eventId: null, scheduleId: null, albumId: null, congId: null };
          await persistData('Backup importado com sucesso.');
        } catch (_) {
          showToast('Arquivo JSON inválido ou corrompido.', 'error');
        } finally {
          importFile.value = '';
        }
      };
      reader.readAsText(file, 'utf-8');
    });

    $('#copyDefaultDataBtn', body).addEventListener('click', async () => {
      const snippet = `defaultData: ${JSON.stringify(state.data, null, 2).replace(/\n/g, '\n    ')}`;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(snippet);
        } else {
          const ta = document.createElement('textarea');
          ta.value = snippet;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        showToast('Bloco defaultData copiado! Cole em js/config.js.', 'success');
      } catch (_) {
        showToast('Não foi possível copiar automaticamente. Use Exportar backup (.json).', 'error');
      }
    });

    $('#resetDataBtn', body).addEventListener('click', async () => {
      const confirmed = await askConfirm(
        'Restaurar dados originais',
        'Todas as edições locais em eventos, agenda, fotos e congregações serão substituídas pelos dados originais. Deseja continuar?',
        'Restaurar'
      );
      if (!confirmed) return;
      state.data = clone(CFG.defaultData);
      state.editing = { eventId: null, scheduleId: null, albumId: null, congId: null };
      await persistData('Dados restaurados para o padrão original.');
    });

    if (isSupabaseActive()) {
      const pushBtn = $('#syncPushBtn', body);
      const pullBtn = $('#syncPullBtn', body);
      if (pushBtn) {
        pushBtn.addEventListener('click', async () => {
          const ok = await pushToSupabase();
          if (ok) showToast('Dados enviados ao Supabase com sucesso.', 'success');
        });
      }
      if (pullBtn) {
        pullBtn.addEventListener('click', async () => {
          await pullFromSupabase(false);
        });
      }
    }
  }

  /* ---- Delegação global dos botões de lista do painel ---- */
  function bindPanelListActions() {
    const body = $('#panelTabContent');
    if (!body) return;
    body.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn || btn.disabled) return;
      const action = btn.dataset.action;
      const idx = Number(btn.dataset.idx);
      const id = btn.dataset.id;

      // Eventos
      if (action === 'ev-up' && moveItem(state.data.events, idx, -1)) {
        await persistData(); renderTabEventos(body);
      } else if (action === 'ev-down' && moveItem(state.data.events, idx, 1)) {
        await persistData(); renderTabEventos(body);
      } else if (action === 'ev-edit') {
        state.editing.eventId = id; renderTabEventos(body); $('#evDate', body)?.focus();
      } else if (action === 'ev-del') {
        const ok = await askConfirm('Remover evento', 'Deseja excluir este evento da lista?', 'Excluir');
        if (!ok) return;
        state.data.events = state.data.events.filter((x) => x.id !== id);
        if (state.editing.eventId === id) state.editing.eventId = null;
        await persistData('Evento removido.');
        renderTabEventos(body);
      }

      // Agenda
      else if (action === 'sch-up' && moveItem(state.data.schedule, idx, -1)) {
        await persistData(); renderTabAgenda(body);
      } else if (action === 'sch-down' && moveItem(state.data.schedule, idx, 1)) {
        await persistData(); renderTabAgenda(body);
      } else if (action === 'sch-edit') {
        state.editing.scheduleId = id; renderTabAgenda(body); $('#schDay', body)?.focus();
      } else if (action === 'sch-del') {
        const ok = await askConfirm('Remover dia da agenda', 'Deseja excluir este bloco de horários?', 'Excluir');
        if (!ok) return;
        state.data.schedule = state.data.schedule.filter((x) => x.id !== id);
        if (state.editing.scheduleId === id) state.editing.scheduleId = null;
        await persistData('Dia removido da agenda.');
        renderTabAgenda(body);
      }

      // Álbuns extras
      else if (action === 'alb-up' && moveItem(state.data.photos.extras, idx, -1)) {
        await persistData(); renderTabFotos(body);
      } else if (action === 'alb-down' && moveItem(state.data.photos.extras, idx, 1)) {
        await persistData(); renderTabFotos(body);
      } else if (action === 'alb-edit') {
        state.editing.albumId = id; renderTabFotos(body); $('#exAlbTitle', body)?.focus();
      } else if (action === 'alb-del') {
        const ok = await askConfirm('Remover álbum', 'Deseja excluir este álbum extra da página?', 'Excluir');
        if (!ok) return;
        state.data.photos.extras = state.data.photos.extras.filter((x) => x.id !== id);
        if (state.editing.albumId === id) state.editing.albumId = null;
        await persistData('Álbum removido.');
        renderTabFotos(body);
      }

      // Congregações
      else if (action === 'cg-up' && moveItem(state.data.congregations, idx, -1)) {
        await persistData(); renderTabCongregacoes(body);
      } else if (action === 'cg-down' && moveItem(state.data.congregations, idx, 1)) {
        await persistData(); renderTabCongregacoes(body);
      } else if (action === 'cg-edit') {
        state.editing.congId = id; renderTabCongregacoes(body); $('#cgName', body)?.focus();
      } else if (action === 'cg-del') {
        const ok = await askConfirm('Remover congregação', 'Deseja remover esta congregação da lista?', 'Excluir');
        if (!ok) return;
        state.data.congregations = state.data.congregations.filter((x) => x.id !== id);
        if (state.editing.congId === id) state.editing.congId = null;
        await persistData('Congregação removida.');
        renderTabCongregacoes(body);
      }
    });
  }

  /* ========================================================================
     Header scroll, scrollspy & reveal animations
     ======================================================================== */
  function initScrollEnhancements() {
    const header = $('#siteHeader');
    const onScroll = () => {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 18);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Revelar elementos ao rolar
    const reveals = $$('.reveal');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('is-visible'));
    } else {
      state.revealObserver = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
      reveals.forEach((el) => state.revealObserver.observe(el));
    }

    // Destaque ativo na navegação
    const navLinks = $$('.desktop-nav a[href^="#"], .drawer-nav a[href^="#"]');
    const sectionIds = ['inicio', 'sobre', 'agenda', 'proximos-eventos', 'congregacoes', 'fotos', 'localizacao'];
    const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
    if ('IntersectionObserver' in window && sections.length) {
      const spy = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((a) => {
            const href = a.getAttribute('href');
            a.classList.toggle('is-active', href === `#${id}`);
          });
        });
      }, { rootMargin: '-38% 0px -54% 0px', threshold: 0 });
      sections.forEach((sec) => spy.observe(sec));
    }
  }

  /* ========================================================================
     Service Worker (PWA)
     ======================================================================== */
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return;
    }
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then((reg) => {
          reg.addEventListener('updatefound', () => {
            const worker = reg.installing;
            if (!worker) return;
            worker.addEventListener('statechange', () => {
              if (worker.state === 'installed' && navigator.serviceWorker.controller) {
                showToast('Nova versão do site disponível. Atualize a página para aplicar.', 'info');
              }
            });
          });
        })
        .catch((err) => {
          console.warn('[ADBRAS R13] Service Worker não registrado:', err);
        });
    });
  }

  /* ========================================================================
     Inicialização de eventos
     ======================================================================== */
  function bindEvents() {
    // Drawer
    if (menuOpenBtn) menuOpenBtn.addEventListener('click', openDrawer);
    if (menuCloseBtn) menuCloseBtn.addEventListener('click', () => closeDrawer(true));
    if (drawerBackdrop) drawerBackdrop.addEventListener('click', () => closeDrawer(true));
    $$('[data-drawer-close]').forEach((el) => {
      el.addEventListener('click', () => closeDrawer(false));
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 960 && isDrawerOpen()) closeDrawer(false);
    });

    // Abrir Área da Mídia (header, drawer, footer)
    $$('[data-open-media]').forEach((btn) => {
      btn.addEventListener('click', () => openMediaEntry(btn));
    });

    // Fechar modais via botão X / Cancelar ou clique no backdrop
    $$('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.closeModal;
        if (id === 'authModal') closeAuthModal();
        else closeModalElement(document.getElementById(id));
      });
    });

    ['authModal', 'mediaModal'].forEach((id) => {
      const backdrop = document.getElementById(id);
      if (!backdrop) return;
      backdrop.addEventListener('click', (e) => {
        if (e.target !== backdrop) return;
        if (id === 'authModal') closeAuthModal();
        else closeModalElement(backdrop);
      });
    });

    // Tecla Escape
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (!$('#confirmModal').hidden) return; // tratado no próprio diálogo
      if (!$('#authModal').hidden) closeAuthModal();
      else if (!$('#mediaModal').hidden) closeModalElement($('#mediaModal'));
      else if (isDrawerOpen()) closeDrawer(true);
    });

    // Login
    $('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const lock = getLockoutState();
      if (lock.lockedUntil > Date.now()) {
        syncLockoutUI();
        return;
      }
      const pw = $('#loginPassword').value;
      const errEl = $('#loginError');
      if (!pw) {
        errEl.hidden = false;
        errEl.textContent = 'Digite a senha de acesso.';
        return;
      }
      const result = await verifyPassword(pw);
      if (!result.ok) {
        const attempts = lock.attempts + 1;
        if (attempts >= MAX_FAILED_ATTEMPTS) {
          setLockoutState({ attempts: 0, lockedUntil: Date.now() + LOCKOUT_MS });
          syncLockoutUI();
        } else {
          setLockoutState({ attempts, lockedUntil: 0 });
          const left = MAX_FAILED_ATTEMPTS - attempts;
          errEl.hidden = false;
          errEl.textContent = `Senha incorreta. Restam ${left} tentativa${left > 1 ? 's' : ''}.`;
        }
        return;
      }

      clearLockout();
      errEl.hidden = true;

      if (result.mustChange) {
        state.pendingFirstLogin = true;
        showAuthView('force');
        return;
      }

      sessionSet(CFG.sessionStorageKey, '1');
      closeModalElement($('#authModal'));
      openMediaPanel();
      showToast('Bem-vindo à Área da Mídia.', 'success');
    });

    // Troca obrigatória de senha no 1º acesso
    $('#newPassFirst').addEventListener('input', () => {
      updateStrengthMeter('newPassFirst', 'firstStrengthFill', 'firstStrengthLabel');
    });

    $('#forceChangeCancelBtn').addEventListener('click', () => {
      state.pendingFirstLogin = false;
      showAuthView('login');
    });

    $('#forceChangeForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.pendingFirstLogin) return;
      const nw = $('#newPassFirst').value;
      const cf = $('#confirmPassFirst').value;
      const errEl = $('#forceChangeError');

      if (nw.length < 6) {
        errEl.hidden = false;
        errEl.textContent = 'A nova senha precisa ter no mínimo 6 caracteres.';
        return;
      }
      if (nw === String(CFG.initialMediaPassword || '')) {
        errEl.hidden = false;
        errEl.textContent = 'A senha definitiva não pode ser igual à senha provisória.';
        return;
      }
      if (nw !== cf) {
        errEl.hidden = false;
        errEl.textContent = 'As senhas digitadas não conferem.';
        return;
      }

      await saveNewPassword(nw);
      state.pendingFirstLogin = false;
      sessionSet(CFG.sessionStorageKey, '1');
      closeModalElement($('#authModal'));
      openMediaPanel();
      showToast('Senha definitiva salva! Painel liberado.', 'success');
    });

    // Sair da sessão
    $('#logoutBtn').addEventListener('click', () => {
      sessionRemove(CFG.sessionStorageKey);
      closeModalElement($('#mediaModal'));
      showToast('Sessão encerrada.', 'info');
    });

    // Abas do painel
    $$('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => setActiveTab(btn.dataset.tab));
    });

    initPasswordToggles(document);
    bindPanelListActions();
  }

  /* ========================================================================
     Boot
     ======================================================================== */
  state.data = loadLocalData();
  renderAll();
  bindEvents();
  initScrollEnhancements();
  registerServiceWorker();
  if (isSupabaseActive()) {
    pullFromSupabase(true);
  }
})();
