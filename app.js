(function (global) {
  'use strict';

  const STORAGE_KEY = 'worddeck_backup_v1';
  const DB_NAME = 'worddeck_db';
  const DB_VERSION = 1;
  const STORE_NAME = 'app_state';

  const DECK_COLORS = [
    '#4f46e5', '#0ea5e9', '#10b981', '#f59e0b',
    '#ec4899', '#8b5cf6', '#ef4444', '#14b8a6'
  ];

  const DEFAULT_SETTINGS = {
    accent: 'en-US',
    voiceURI: '',
    speechRate: 0.95,
    autoSpeak: false,
    studySide: 'en-first',
    theme: 'auto'
  };

  function uid(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function createSeedState() {
    const now = Date.now();
    const deckId = 'deck_starter_phrases';
    return {
      version: 1,
      settings: { ...DEFAULT_SETTINGS },
      decks: [
        {
          id: deckId,
          title: 'Стартовый набор: живые фразы',
          description: 'Пример блока с транскрипцией, озвучкой и примерами. Можно редактировать или удалить.',
          color: '#4f46e5',
          createdAt: now,
          updatedAt: now
        }
      ],
      cards: [
        {
          id: 'card_seed_1',
          deckId,
          word: 'break the ice',
          transcription: '/breɪk ði aɪs/',
          translation: 'разрядить обстановку, начать разговор первым',
          examples: [
            'He told a short joke to break the ice at the meeting.',
            'Playing a quick warm-up game helps break the ice.'
          ],
          note: 'идиома • часто в начале встречи или знакомства',
          tags: ['идиома', 'общение'],
          status: 'new',
          reviewCount: 0,
          knownCount: 0,
          lastReviewedAt: null,
          createdAt: now
        },
        {
          id: 'card_seed_2',
          deckId,
          word: 'figure out',
          transcription: '/ˈfɪɡjər aʊt/',
          translation: 'разобраться, понять, найти решение',
          examples: [
            'I need some time to figure out how this app works.',
            'Did you figure out why the report was delayed?'
          ],
          note: 'фразовый глагол',
          tags: ['фразовый глагол', 'работа'],
          status: 'new',
          reviewCount: 0,
          knownCount: 0,
          lastReviewedAt: null,
          createdAt: now + 1
        },
        {
          id: 'card_seed_3',
          deckId,
          word: 'keep in touch',
          transcription: '/kiːp ɪn tʌtʃ/',
          translation: 'оставаться на связи',
          examples: [
            'Let’s keep in touch after the conference.',
            'We still keep in touch even though she moved to London.'
          ],
          note: 'нейтральный и дружеский стиль',
          tags: ['общение'],
          status: 'learning',
          reviewCount: 1,
          knownCount: 0,
          lastReviewedAt: now,
          createdAt: now + 2
        },
        {
          id: 'card_seed_4',
          deckId,
          word: 'on the same page',
          transcription: '/ɒn ðə seɪm peɪdʒ/',
          translation: 'быть на одной волне, одинаково понимать ситуацию',
          examples: [
            'Before we start, let’s make sure everyone is on the same page.'
          ],
          note: 'деловое общение',
          tags: ['работа', 'идиома'],
          status: 'known',
          reviewCount: 2,
          knownCount: 2,
          lastReviewedAt: now,
          createdAt: now + 3
        },
        {
          id: 'card_seed_5',
          deckId,
          word: 'run out of',
          transcription: '/rʌn aʊt əv/',
          translation: 'закончиться (о запасах, времени, идеях)',
          examples: [
            'We ran out of coffee this morning.',
            'Sorry, I’m running out of time — let’s continue tomorrow.'
          ],
          note: 'после of идёт существительное',
          tags: ['фразовый глагол', 'быт'],
          status: 'new',
          reviewCount: 0,
          knownCount: 0,
          lastReviewedAt: null,
          createdAt: now + 4
        },
        {
          id: 'card_seed_6',
          deckId,
          word: 'worth a shot',
          transcription: '/wɜːrθ ə ʃɒt/',
          translation: 'стоит попробовать',
          examples: [
            'I’m not sure if they’ll agree, but it’s worth a shot.'
          ],
          note: 'разговорная фраза',
          tags: ['разговорное'],
          status: 'new',
          reviewCount: 0,
          knownCount: 0,
          lastReviewedAt: null,
          createdAt: now + 5
        }
      ]
    };
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object') return createSeedState();
    const settings = { ...DEFAULT_SETTINGS, ...(raw.settings || {}) };
    const decks = Array.isArray(raw.decks) ? raw.decks.filter(d => d && d.id && d.title) : [];
    const deckIds = new Set(decks.map(d => d.id));
    const cards = Array.isArray(raw.cards)
      ? raw.cards
          .filter(c => c && c.id && c.word && c.translation && deckIds.has(c.deckId))
          .map(c => ({
            id: String(c.id),
            deckId: String(c.deckId),
            word: String(c.word).trim(),
            transcription: c.transcription ? String(c.transcription).trim() : '',
            translation: String(c.translation).trim(),
            examples: Array.isArray(c.examples)
              ? c.examples.map(e => String(e).trim()).filter(Boolean).slice(0, 2)
              : [],
            note: c.note ? String(c.note).trim() : '',
            tags: Array.isArray(c.tags)
              ? c.tags.map(t => String(t).trim()).filter(Boolean)
              : [],
            status: ['new', 'learning', 'known'].includes(c.status) ? c.status : 'new',
            reviewCount: Number(c.reviewCount) || 0,
            knownCount: Number(c.knownCount) || 0,
            lastReviewedAt: c.lastReviewedAt || null,
            createdAt: Number(c.createdAt) || Date.now()
          }))
      : [];
    return { version: 1, settings, decks, cards };
  }

  function parseTags(raw) {
    if (!raw) return [];
    return String(raw)
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .slice(0, 8);
  }

  function parseBatchText(text) {
    const lines = String(text || '').split(/\r?\n/);
    const parsed = [];
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;

      let word = '';
      let translation = '';
      let transcription = '';
      let examples = [];
      let note = '';
      let tags = [];

      if (line.includes('|')) {
        const parts = line.split('|').map(p => p.trim());
        word = parts[0] || '';
        translation = parts[1] || '';
        transcription = parts[2] || '';
        if (parts[3]) {
          examples = parts[3].split(';').map(e => e.trim()).filter(Boolean).slice(0, 2);
        }
        note = parts[4] || '';
        tags = parseTags(parts[5] || '');
      } else if (line.includes('\t')) {
        const parts = line.split('\t').map(p => p.trim());
        word = parts[0] || '';
        translation = parts[1] || '';
        transcription = parts[2] || '';
        if (parts[3]) {
          examples = parts[3].split(';').map(e => e.trim()).filter(Boolean).slice(0, 2);
        }
        note = parts[4] || '';
        tags = parseTags(parts[5] || '');
      } else {
        const match = line.match(/^(.+?)\s+(?:—|–|-|=)\s+(.+)$/);
        if (match) {
          word = match[1].trim();
          translation = match[2].trim();
        } else if (line.includes('=')) {
          const idx = line.indexOf('=');
          word = line.slice(0, idx).trim();
          translation = line.slice(idx + 1).trim();
        } else if (line.includes(';')) {
          const idx = line.indexOf(';');
          word = line.slice(0, idx).trim();
          translation = line.slice(idx + 1).trim();
        }
      }

      if (word && translation) {
        parsed.push({ word, translation, transcription, examples, note, tags });
      }
    }
    return parsed;
  }

  function csvCell(val) {
    const s = String(val == null ? '' : val);
    if (/[",\n\r;]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function buildCsvExport(state) {
    const deckMap = new Map(state.decks.map(d => [d.id, d.title]));
    const header = ['Блок', 'Слово / фраза', 'Перевод', 'Транскрипция', 'Пример 1', 'Пример 2', 'Заметка', 'Теги', 'Статус'];
    const rows = [header.map(csvCell).join(',')];
    for (const c of state.cards) {
      rows.push([
        deckMap.get(c.deckId) || '',
        c.word,
        c.translation,
        c.transcription || '',
        (c.examples && c.examples[0]) || '',
        (c.examples && c.examples[1]) || '',
        c.note || '',
        (c.tags || []).join(', '),
        c.status
      ].map(csvCell).join(','));
    }
    return '\uFEFF' + rows.join('\r\n');
  }

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  // Export pure helpers for automated testing in Node
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      DEFAULT_SETTINGS,
      createSeedState,
      normalizeState,
      parseTags,
      parseBatchText,
      buildCsvExport,
      shuffleArray
    };
  }

  // Stop here if running outside browser
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  // ---------------- IndexedDB + localStorage Persistence ----------------
  function openDb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function loadPersistedState() {
    try {
      const db = await openDb();
      const data = await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get('state');
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      if (data) return normalizeState(data);
    } catch (_) {}

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return normalizeState(JSON.parse(raw));
    } catch (_) {}

    return createSeedState();
  }

  async function persistState(stateObj) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateObj));
    } catch (_) {}
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(stateObj, 'state');
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  // ---------------- App Runtime State ----------------
  let state = createSeedState();
  let ui = {
    tab: 'decks', // 'decks' | 'add' | 'settings'
    activeDeckId: null,
    deckFilterStatus: 'all', // 'all' | 'unlearned' | 'known'
    deckFilterTag: '',
    deckSearch: '',
    globalSearch: '',
    lastAddDeckId: null,
    addMode: 'single', // 'single' | 'batch'
    voices: []
  };

  let study = {
    active: false,
    deckId: null,
    onlyUnlearned: false,
    queue: [],
    index: 0,
    flipped: false,
    direction: 'en-first',
    knownIds: [],
    repeatIds: []
  };

  let toastTimer = null;

  // ---------------- Speech Synthesis (iPhone Safari friendly) ----------------
  function refreshVoices() {
    if (!('speechSynthesis' in window)) return;
    const all = window.speechSynthesis.getVoices() || [];
    ui.voices = all.filter(v => v.lang && v.lang.toLowerCase().startsWith('en'));
    populateVoiceSelect();
  }

  function pickVoice(accent, savedUri) {
    const enVoices = ui.voices;
    if (!enVoices.length) return null;
    if (savedUri) {
      const exact = enVoices.find(v => v.voiceURI === savedUri);
      if (exact) return exact;
    }
    const accentLower = (accent || 'en-US').toLowerCase();
    const matching = enVoices.filter(v => v.lang.toLowerCase().replace('_', '-') === accentLower);
    const preferredNames = accentLower === 'en-gb'
      ? ['daniel', 'serena', 'kate', 'martha', 'arthur', 'oliver']
      : ['samantha', 'aaron', 'nicky', 'alex', 'allison', 'ava', 'siri'];

    for (const name of preferredNames) {
      const found = matching.find(v => v.name.toLowerCase().includes(name));
      if (found) return found;
    }
    return matching[0] || enVoices[0] || null;
  }

  function speakText(text) {
    const clean = String(text || '').trim();
    if (!clean) return;
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      showToast('Озвучка не поддерживается этим браузером');
      return;
    }
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
      const utter = new SpeechSynthesisUtterance(clean);
      const accent = state.settings.accent || 'en-US';
      utter.lang = accent;
      utter.rate = Number(state.settings.speechRate) || 0.95;
      const voice = pickVoice(accent, state.settings.voiceURI);
      if (voice) {
        utter.voice = voice;
      }
      window.speechSynthesis.speak(utter);
    } catch (err) {
      showToast('Не удалось воспроизвести звук');
    }
  }

  // ---------------- Helpers ----------------
  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.add('hidden');
    }, 2400);
  }

  function save() {
    persistState(state);
  }

  function getDeckCards(deckId) {
    return state.cards.filter(c => c.deckId === deckId);
  }

  function getDeckStats(deckId) {
    const cards = getDeckCards(deckId);
    const total = cards.length;
    const known = cards.filter(c => c.status === 'known').length;
    const unlearned = total - known;
    const pct = total ? Math.round((known / total) * 100) : 0;
    return { total, known, unlearned, pct };
  }

  function applyTheme() {
    const theme = state.settings.theme || 'auto';
    document.documentElement.setAttribute('data-theme', theme);
  }

  function statusLabel(status) {
    if (status === 'known') return 'Выучено';
    if (status === 'learning') return 'Повторить';
    return 'Новое';
  }

  // ---------------- Rendering ----------------
  function renderHeader() {
    const backBtn = document.getElementById('back-btn');
    const titleEl = document.getElementById('header-title');
    const subEl = document.getElementById('header-subtitle');
    const actionsEl = document.getElementById('header-actions');
    actionsEl.innerHTML = '';

    if (ui.tab === 'decks' && ui.activeDeckId) {
      const deck = state.decks.find(d => d.id === ui.activeDeckId);
      backBtn.classList.remove('hidden');
      titleEl.textContent = deck ? deck.title : 'Блок слов';
      const st = getDeckStats(ui.activeDeckId);
      subEl.textContent = `${st.total} слов • выучено ${st.known}`;

      const addBtn = document.createElement('button');
      addBtn.className = 'icon-btn';
      addBtn.type = 'button';
      addBtn.title = 'Добавить слово в блок';
      addBtn.textContent = '+';
      addBtn.addEventListener('click', () => {
        ui.lastAddDeckId = ui.activeDeckId;
        switchTab('add');
        setTimeout(() => document.getElementById('add-word').focus(), 80);
      });

      const editBtn = document.createElement('button');
      editBtn.className = 'icon-btn';
      editBtn.type = 'button';
      editBtn.title = 'Настроить блок';
      editBtn.innerHTML = '⋯';
      editBtn.addEventListener('click', () => openDeckMenuModal(ui.activeDeckId));

      actionsEl.appendChild(addBtn);
      actionsEl.appendChild(editBtn);
    } else {
      backBtn.classList.add('hidden');
      if (ui.tab === 'decks') {
        titleEl.textContent = 'WordDeck';
        subEl.textContent = 'Блоки английских слов';
      } else if (ui.tab === 'add') {
        titleEl.textContent = 'Быстрый ввод';
        subEl.textContent = 'Новое слово или список';
      } else {
        titleEl.textContent = 'Настройки';
        subEl.textContent = 'Озвучка и резервная копия';
      }
    }
  }

  function renderViewsVisibility() {
    const viewDecks = document.getElementById('view-decks');
    const viewDetail = document.getElementById('view-deck-detail');
    const viewAdd = document.getElementById('view-add');
    const viewSettings = document.getElementById('view-settings');

    [viewDecks, viewDetail, viewAdd, viewSettings].forEach(v => v.classList.remove('active'));

    if (ui.tab === 'decks') {
      if (ui.activeDeckId && state.decks.some(d => d.id === ui.activeDeckId)) {
        viewDetail.classList.add('active');
      } else {
        ui.activeDeckId = null;
        viewDecks.classList.add('active');
      }
    } else if (ui.tab === 'add') {
      viewAdd.classList.add('active');
    } else {
      viewSettings.classList.add('active');
    }

    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === ui.tab);
    });
  }

  function renderGlobalStats() {
    const totalDecks = state.decks.length;
    const totalCards = state.cards.length;
    const knownCards = state.cards.filter(c => c.status === 'known').length;
    document.getElementById('global-stats').innerHTML = `
      <div class="stat-tile">
        <div class="stat-value">${totalDecks}</div>
        <div class="stat-label">Блоков</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value">${totalCards}</div>
        <div class="stat-label">Всего слов</div>
      </div>
      <div class="stat-tile">
        <div class="stat-value">${knownCards}</div>
        <div class="stat-label">Выучено</div>
      </div>
    `;
  }

  function renderDecksList() {
    const container = document.getElementById('decks-list');
    const query = ui.globalSearch.trim().toLowerCase();
    const searchResultsEl = document.getElementById('global-search-results');
    const decksSectionEl = document.getElementById('decks-section');

    if (query) {
      decksSectionEl.classList.add('hidden');
      searchResultsEl.classList.remove('hidden');
      const deckMap = new Map(state.decks.map(d => [d.id, d.title]));
      const matches = state.cards.filter(c =>
        c.word.toLowerCase().includes(query) ||
        c.translation.toLowerCase().includes(query) ||
        (c.note && c.note.toLowerCase().includes(query)) ||
        (c.tags && c.tags.some(t => t.toLowerCase().includes(query)))
      );

      if (!matches.length) {
        searchResultsEl.innerHTML = `<div class="empty-state"><div class="empty-state-title">Ничего не найдено</div>Попробуйте другое слово или тег.</div>`;
        return;
      }

      searchResultsEl.innerHTML = `<div class="section-row"><h2 class="section-title">Найдено: ${matches.length}</h2></div><div class="cards-list" id="global-matches-list"></div>`;
      const list = document.getElementById('global-matches-list');
      matches.forEach(card => list.appendChild(createWordRowElement(card, deckMap.get(card.deckId) || '')));
      return;
    }

    searchResultsEl.classList.add('hidden');
    decksSectionEl.classList.remove('hidden');

    if (!state.decks.length) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-title">Пока нет ни одного блока</div>
          Создайте первый блок, например «Работа», «Фильмы» или «Разговорное».
        </div>
      `;
      return;
    }

    container.innerHTML = '';
    state.decks.forEach(deck => {
      const st = getDeckStats(deck.id);
      const cardEl = document.createElement('div');
      cardEl.className = 'deck-card';
      cardEl.innerHTML = `
        <div class="deck-accent" style="background:${escapeHtml(deck.color || '#4f46e5')}"></div>
        <div class="deck-top">
          <div>
            <h3 class="deck-title">${escapeHtml(deck.title)}</h3>
            ${deck.description ? `<p class="deck-desc">${escapeHtml(deck.description)}</p>` : ''}
          </div>
          <span class="deck-count-badge">${st.total} сл.</span>
        </div>
        <div class="deck-progress-row">
          <div class="progress-track">
            <div class="progress-fill" style="width:${st.pct}%"></div>
          </div>
        </div>
        <div class="deck-footer">
          <span class="deck-mastery-text">Выучено ${st.known} из ${st.total} (${st.pct}%)</span>
          <div class="deck-quick-btns">
            <button class="btn btn-secondary btn-sm" data-action="quick-add" type="button">+ Слово</button>
            <button class="btn btn-primary btn-sm" data-action="study" type="button" ${st.total ? '' : 'disabled'}>Учить</button>
          </div>
        </div>
      `;

      cardEl.addEventListener('click', (e) => {
        const actionBtn = e.target.closest('[data-action]');
        if (actionBtn) {
          e.stopPropagation();
          if (actionBtn.dataset.action === 'study') {
            startStudy(deck.id, false);
          } else if (actionBtn.dataset.action === 'quick-add') {
            ui.lastAddDeckId = deck.id;
            switchTab('add');
            setTimeout(() => document.getElementById('add-word').focus(), 80);
          }
          return;
        }
        openDeck(deck.id);
      });

      container.appendChild(cardEl);
    });
  }

  function createWordRowElement(card, deckBadgeTitle) {
    const row = document.createElement('div');
    row.className = 'word-row';

    const examplesHtml = (card.examples || []).map((ex, idx) => `
      <div class="example-mini-row">
        <span>• ${escapeHtml(ex)}</span>
        <button class="speak-btn" type="button" data-speak-ex="${idx}" aria-label="Озвучить пример">🔊</button>
      </div>
    `).join('');

    const tagsHtml = (card.tags || []).map(t => `<span class="mini-tag">#${escapeHtml(t)}</span>`).join('');
    const deckChip = deckBadgeTitle ? `<span class="mini-tag">${escapeHtml(deckBadgeTitle)}</span>` : '';

    row.innerHTML = `
      <div class="word-row-head">
        <div>
          <div class="word-en">
            ${escapeHtml(card.word)}
            ${card.transcription ? `<span class="word-ipa">${escapeHtml(card.transcription)}</span>` : ''}
          </div>
          <div class="word-ru">${escapeHtml(card.translation)}</div>
        </div>
        <div class="row-actions">
          <button class="speak-btn" type="button" data-speak-word="1" aria-label="Озвучить слово">🔊</button>
          <button class="icon-btn" type="button" data-edit-card="1" aria-label="Редактировать">✎</button>
        </div>
      </div>
      ${examplesHtml ? `<div class="word-examples-mini">${examplesHtml}</div>` : ''}
      ${card.note ? `<div class="word-note-line">📝 ${escapeHtml(card.note)}</div>` : ''}
      <div class="word-row-meta">
        <div class="chips-inline">
          <span class="mini-badge ${escapeHtml(card.status)}">${statusLabel(card.status)}</span>
          ${deckChip}
          ${tagsHtml}
        </div>
      </div>
    `;

    row.querySelector('[data-speak-word]').addEventListener('click', (e) => {
      e.stopPropagation();
      speakText(card.word);
    });

    row.querySelectorAll('[data-speak-ex]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.speakEx);
        if (card.examples && card.examples[idx]) {
          speakText(card.examples[idx]);
        }
      });
    });

    row.querySelector('[data-edit-card]').addEventListener('click', (e) => {
      e.stopPropagation();
      openEditCardModal(card.id);
    });

    return row;
  }

  function renderDeckDetail() {
    const deck = state.decks.find(d => d.id === ui.activeDeckId);
    if (!deck) return;
    const allCards = getDeckCards(deck.id);
    const st = getDeckStats(deck.id);

    document.getElementById('deck-hero').innerHTML = `
      <div class="deck-hero-top">
        <div>
          <h2 class="deck-hero-title">${escapeHtml(deck.title)}</h2>
          ${deck.description ? `<p class="deck-hero-desc">${escapeHtml(deck.description)}</p>` : ''}
        </div>
      </div>
      <div class="deck-progress-row">
        <div class="progress-track"><div class="progress-fill" style="width:${st.pct}%"></div></div>
      </div>
      <div class="deck-hero-stats">
        <span>Всего: <strong>${st.total}</strong></span>
        <span>Не выучено: <strong>${st.unlearned}</strong></span>
        <span>Выучено: <strong>${st.known}</strong> (${st.pct}%)</span>
      </div>
    `;

    const actionsBar = document.getElementById('deck-study-actions');
    actionsBar.innerHTML = `
      <button class="btn btn-primary ${st.unlearned ? '' : 'btn-full'}" id="study-all-btn" type="button" ${st.total ? '' : 'disabled'}>
        Учить все (${st.total})
      </button>
      ${st.unlearned ? `<button class="btn btn-secondary" id="study-unlearned-btn" type="button">Только невыученные (${st.unlearned})</button>` : ''}
    `;

    document.getElementById('study-all-btn').addEventListener('click', () => startStudy(deck.id, false));
    const unlearnedBtn = document.getElementById('study-unlearned-btn');
    if (unlearnedBtn) {
      unlearnedBtn.addEventListener('click', () => startStudy(deck.id, true));
    }

    // Status pills
    document.querySelectorAll('#deck-status-pills .pill').forEach(p => {
      p.classList.toggle('active', p.dataset.filter === ui.deckFilterStatus);
    });

    // Tag chips
    const allTags = Array.from(new Set(allCards.flatMap(c => c.tags || [])));
    const tagContainer = document.getElementById('deck-tag-chips');
    if (allTags.length) {
      tagContainer.classList.remove('hidden');
      tagContainer.innerHTML = `<button class="tag-chip ${ui.deckFilterTag === '' ? 'active' : ''}" data-tag="" type="button">Все теги</button>` +
        allTags.map(t => `<button class="tag-chip ${ui.deckFilterTag === t ? 'active' : ''}" data-tag="${escapeHtml(t)}" type="button">#${escapeHtml(t)}</button>`).join('');
      tagContainer.querySelectorAll('.tag-chip').forEach(btn => {
        btn.addEventListener('click', () => {
          ui.deckFilterTag = btn.dataset.tag || '';
          renderDeckDetail();
        });
      });
    } else {
      tagContainer.classList.add('hidden');
      ui.deckFilterTag = '';
    }

    // Filter cards
    const q = ui.deckSearch.trim().toLowerCase();
    const filtered = allCards.filter(c => {
      if (ui.deckFilterStatus === 'unlearned' && c.status === 'known') return false;
      if (ui.deckFilterStatus === 'known' && c.status !== 'known') return false;
      if (ui.deckFilterTag && !(c.tags || []).includes(ui.deckFilterTag)) return false;
      if (q) {
        const hay = `${c.word} ${c.translation} ${c.note || ''} ${(c.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const listEl = document.getElementById('deck-cards-list');
    listEl.innerHTML = '';
    if (!filtered.length) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-title">${allCards.length ? 'Нет слов под этот фильтр' : 'В этом блоке пока пусто'}</div>
          ${allCards.length ? 'Сбросьте фильтр или поиск.' : 'Нажмите «+» в правом верхнем углу, чтобы быстро добавить слова.'}
        </div>
      `;
      return;
    }

    filtered.forEach(card => listEl.appendChild(createWordRowElement(card, '')));
  }

  function populateDeckSelects() {
    const selects = [
      document.getElementById('add-deck-select'),
      document.getElementById('batch-deck-select')
    ];
    const preferred = ui.lastAddDeckId && state.decks.some(d => d.id === ui.lastAddDeckId)
      ? ui.lastAddDeckId
      : (state.decks[0] ? state.decks[0].id : '');

    selects.forEach(sel => {
      if (!sel) return;
      sel.innerHTML = '';
      if (!state.decks.length) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'Сначала создайте блок';
        sel.appendChild(opt);
        return;
      }
      state.decks.forEach(d => {
        const opt = document.createElement('option');
        opt.value = d.id;
        opt.textContent = d.title;
        if (d.id === preferred) opt.selected = true;
        sel.appendChild(opt);
      });
    });
  }

  function populateVoiceSelect() {
    const sel = document.getElementById('setting-voice');
    if (!sel) return;
    const current = state.settings.voiceURI || '';
    sel.innerHTML = '<option value="">Автовыбор по акценту</option>';
    ui.voices.forEach(v => {
      const opt = document.createElement('option');
      opt.value = v.voiceURI;
      opt.textContent = `${v.name} (${v.lang})`;
      if (v.voiceURI === current) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function renderSettings() {
    document.getElementById('setting-accent').value = state.settings.accent || 'en-US';
    document.getElementById('setting-rate').value = String(state.settings.speechRate || 0.95);
    document.getElementById('setting-autospeak').checked = Boolean(state.settings.autoSpeak);
    document.getElementById('setting-theme').value = state.settings.theme || 'auto';
    populateVoiceSelect();
  }

  function renderAll() {
    applyTheme();
    renderViewsVisibility();
    renderHeader();
    renderGlobalStats();
    renderDecksList();
    if (ui.tab === 'decks' && ui.activeDeckId) {
      renderDeckDetail();
    }
    populateDeckSelects();
    renderSettings();
  }

  // ---------------- Navigation ----------------
  function switchTab(tab) {
    ui.tab = tab;
    if (tab !== 'decks') {
      // Keep activeDeckId remembered? Better reset if tapping Decks tab explicitly
    }
    renderAll();
  }

  function openDeck(deckId) {
    ui.tab = 'decks';
    ui.activeDeckId = deckId;
    ui.deckFilterStatus = 'all';
    ui.deckFilterTag = '';
    ui.deckSearch = '';
    document.getElementById('deck-search-input').value = '';
    renderAll();
  }

  // ---------------- Study Mode ----------------
  function startStudy(deckId, onlyUnlearned) {
    const deck = state.decks.find(d => d.id === deckId);
    if (!deck) return;
    let pool = getDeckCards(deckId);
    if (onlyUnlearned) {
      pool = pool.filter(c => c.status !== 'known');
    }
    if (!pool.length) {
      showToast('Нет карточек для повторения');
      return;
    }

    study = {
      active: true,
      deckId,
      onlyUnlearned,
      queue: pool.map(c => c.id),
      index: 0,
      flipped: false,
      direction: state.settings.studySide || 'en-first',
      knownIds: [],
      repeatIds: []
    };

    const overlay = document.getElementById('study-overlay');
    overlay.classList.remove('hidden');
    overlay.setAttribute('aria-hidden', 'false');
    document.getElementById('study-summary').classList.add('hidden');
    document.getElementById('study-stage').classList.remove('hidden');
    document.getElementById('study-bottom-actions').classList.remove('hidden');
    document.getElementById('study-controls-bar')?.classList.remove('hidden');

    renderStudyCard();

    // Synchronous speech inside user click gesture!
    if (state.settings.autoSpeak && study.direction === 'en-first') {
      const firstCard = state.cards.find(c => c.id === study.queue[0]);
      if (firstCard) speakText(firstCard.word);
    }
  }

  function closeStudy() {
    study.active = false;
    const overlay = document.getElementById('study-overlay');
    overlay.classList.add('hidden');
    overlay.setAttribute('aria-hidden', 'true');
    if (window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) {
      window.speechSynthesis.cancel();
    }
    renderAll();
  }

  function renderStudyCard() {
    const deck = state.decks.find(d => d.id === study.deckId);
    const total = study.queue.length;
    document.getElementById('study-deck-title').textContent = deck ? deck.title : 'Повторение';

    if (study.index >= total) {
      renderStudySummary();
      return;
    }

    document.getElementById('study-controls-bar').classList.remove('hidden');
    document.getElementById('study-stage').classList.remove('hidden');
    document.getElementById('study-bottom-actions').classList.remove('hidden');
    document.getElementById('study-summary').classList.add('hidden');

    const card = state.cards.find(c => c.id === study.queue[study.index]);
    if (!card) {
      study.index++;
      renderStudyCard();
      return;
    }

    document.getElementById('study-counter').textContent = `${study.index + 1} / ${total}`;
    const pct = Math.round((study.index / total) * 100);
    document.getElementById('study-progress-fill').style.width = `${pct}%`;

    const dirBtn = document.getElementById('study-direction-btn');
    dirBtn.textContent = study.direction === 'en-first' ? 'EN → RU' : 'RU → EN';

    const autoBtn = document.getElementById('study-autospeak-btn');
    autoBtn.textContent = `🔊 Автозвук: ${state.settings.autoSpeak ? 'Вкл' : 'Выкл'}`;
    autoBtn.classList.toggle('active', Boolean(state.settings.autoSpeak));

    const flashcard = document.getElementById('flashcard');
    flashcard.classList.toggle('flipped', study.flipped);
    flashcard.style.transform = '';
    document.getElementById('swipe-badge-left').style.opacity = '0';
    document.getElementById('swipe-badge-right').style.opacity = '0';

    const frontEl = document.getElementById('card-face-front');
    const backEl = document.getElementById('card-face-back');

    const examplesBlockHtml = (card.examples && card.examples.length)
      ? `<div class="examples-box">
          ${card.examples.map((ex, idx) => `
            <div class="example-card">
              <div class="example-text">${escapeHtml(ex)}</div>
              <button class="speak-btn" type="button" data-study-speak-ex="${idx}" aria-label="Озвучить пример">🔊</button>
            </div>
          `).join('')}
        </div>`
      : '';

    const tagsHtml = (card.tags || []).map(t => `<span class="mini-tag">#${escapeHtml(t)}</span>`).join('');
    const metaBlockHtml = (card.note || tagsHtml)
      ? `<div class="back-meta">
          ${card.note ? `<div class="back-note">📝 ${escapeHtml(card.note)}</div>` : ''}
          ${tagsHtml ? `<div class="chips-inline">${tagsHtml}</div>` : ''}
        </div>`
      : '';

    if (study.direction === 'en-first') {
      frontEl.innerHTML = `
        <div class="face-top-row">
          <span class="face-label">ENGLISH</span>
          <span class="mini-badge ${escapeHtml(card.status)}">${statusLabel(card.status)}</span>
        </div>
        <div class="face-center">
          <div class="card-main-word">${escapeHtml(card.word)}</div>
          ${card.transcription ? `<div class="card-ipa">${escapeHtml(card.transcription)}</div>` : ''}
          <button class="speak-btn lg" type="button" data-study-speak-word="1">🔊 Произнести</button>
        </div>
        <div class="face-hint">Нажмите, чтобы увидеть перевод • Свайп: ← Повторить / Знаю →</div>
      `;

      backEl.innerHTML = `
        <div class="face-top-row">
          <span class="face-label">ПЕРЕВОД И ПРИМЕРЫ</span>
          <span class="mini-badge ${escapeHtml(card.status)}">${statusLabel(card.status)}</span>
        </div>
        <div class="back-reminder">
          <span class="back-reminder-word">${escapeHtml(card.word)}</span>
          <button class="speak-btn" type="button" data-study-speak-word="1" aria-label="Озвучить слово">🔊</button>
        </div>
        <div class="back-translation">${escapeHtml(card.translation)}</div>
        ${examplesBlockHtml}
        ${metaBlockHtml}
      `;
    } else {
      frontEl.innerHTML = `
        <div class="face-top-row">
          <span class="face-label">ПЕРЕВОД (ВСПОМНИТЕ ПО-АНГЛИЙСКИ)</span>
          <span class="mini-badge ${escapeHtml(card.status)}">${statusLabel(card.status)}</span>
        </div>
        <div class="face-center">
          <div class="card-main-word">${escapeHtml(card.translation)}</div>
          ${tagsHtml ? `<div class="chips-inline">${tagsHtml}</div>` : ''}
        </div>
        <div class="face-hint">Нажмите, чтобы проверить английское слово</div>
      `;

      backEl.innerHTML = `
        <div class="face-top-row">
          <span class="face-label">ENGLISH И ПРИМЕРЫ</span>
          <span class="mini-badge ${escapeHtml(card.status)}">${statusLabel(card.status)}</span>
        </div>
        <div class="back-reminder">
          <div>
            <div class="back-reminder-word">${escapeHtml(card.word)}</div>
            ${card.transcription ? `<div class="card-ipa" style="font-size:13px">${escapeHtml(card.transcription)}</div>` : ''}
          </div>
          <button class="speak-btn" type="button" data-study-speak-word="1" aria-label="Озвучить слово">🔊</button>
        </div>
        ${examplesBlockHtml}
        ${metaBlockHtml}
      `;
    }

    // Wire speak buttons without triggering card flip
    document.querySelectorAll('[data-study-speak-word]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        speakText(card.word);
      });
    });

    document.querySelectorAll('[data-study-speak-ex]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.studySpeakEx);
        if (card.examples && card.examples[idx]) {
          speakText(card.examples[idx]);
        }
      });
    });

    // Bottom actions
    const bottomEl = document.getElementById('study-bottom-actions');
    if (!study.flipped) {
      bottomEl.innerHTML = `<button id="study-flip-btn" class="btn btn-primary single-action" type="button">Показать ответ</button>`;
      document.getElementById('study-flip-btn').addEventListener('click', flipCurrentCard);
    } else {
      bottomEl.innerHTML = `
        <button id="study-repeat-btn" class="btn btn-warning" type="button">↻ Повторить</button>
        <button id="study-known-btn" class="btn btn-success" type="button">✓ Знаю</button>
      `;
      document.getElementById('study-repeat-btn').addEventListener('click', () => gradeCurrentCard('learning'));
      document.getElementById('study-known-btn').addEventListener('click', () => gradeCurrentCard('known'));
    }
  }

  function flipCurrentCard() {
    if (!study.active || study.index >= study.queue.length) return;
    study.flipped = !study.flipped;
    const card = state.cards.find(c => c.id === study.queue[study.index]);
    if (study.flipped && state.settings.autoSpeak && study.direction === 'ru-first' && card) {
      speakText(card.word);
    }
    renderStudyCard();
  }

  function gradeCurrentCard(nextStatus) {
    if (!study.active || study.index >= study.queue.length) return;
    const cardId = study.queue[study.index];
    const card = state.cards.find(c => c.id === cardId);
    if (card) {
      card.status = nextStatus;
      card.reviewCount = (card.reviewCount || 0) + 1;
      if (nextStatus === 'known') {
        card.knownCount = (card.knownCount || 0) + 1;
        if (!study.knownIds.includes(cardId)) study.knownIds.push(cardId);
      } else {
        if (!study.repeatIds.includes(cardId)) study.repeatIds.push(cardId);
      }
      card.lastReviewedAt = Date.now();
      save();
    }

    study.index += 1;
    study.flipped = false;

    if (study.index < study.queue.length && state.settings.autoSpeak && study.direction === 'en-first') {
      const nextCard = state.cards.find(c => c.id === study.queue[study.index]);
      if (nextCard) speakText(nextCard.word);
    }

    renderStudyCard();
  }

  function renderStudySummary() {
    document.getElementById('study-progress-fill').style.width = '100%';
    document.getElementById('study-counter').textContent = 'Готово';
    document.getElementById('study-controls-bar').classList.add('hidden');
    document.getElementById('study-stage').classList.add('hidden');
    document.getElementById('study-bottom-actions').classList.add('hidden');

    const summaryEl = document.getElementById('study-summary');
    summaryEl.classList.remove('hidden');

    const knownCount = study.knownIds.length;
    const repeatCount = study.repeatIds.length;

    summaryEl.innerHTML = `
      <div class="summary-emoji">${repeatCount === 0 ? '🎉' : '💪'}</div>
      <h2 class="summary-title">Блок пройден!</h2>
      <p class="summary-subtitle">${repeatCount === 0 ? 'Отлично! Все карточки отмечены как выученные.' : 'Можно сразу закрепить слова, которые требуют повторения.'}</p>
      <div class="summary-stats">
        <div class="stat-tile">
          <div class="stat-value" style="color:var(--success)">${knownCount}</div>
          <div class="stat-label">Знаю</div>
        </div>
        <div class="stat-tile">
          <div class="stat-value" style="color:var(--warning)">${repeatCount}</div>
          <div class="stat-label">Повторить</div>
        </div>
      </div>
      <div class="summary-actions">
        ${repeatCount > 0 ? `<button id="summary-repeat-hard" class="btn btn-primary" type="button">Повторить сложные (${repeatCount})</button>` : ''}
        <button id="summary-restart" class="btn btn-secondary" type="button">Пройти весь блок заново</button>
        <button id="summary-close" class="btn btn-outline" type="button">Вернуться к списку</button>
      </div>
    `;

    const hardBtn = document.getElementById('summary-repeat-hard');
    if (hardBtn) {
      hardBtn.addEventListener('click', () => {
        study.queue = study.repeatIds.slice();
        study.index = 0;
        study.flipped = false;
        study.knownIds = [];
        study.repeatIds = [];
        renderStudyCard();
      });
    }

    document.getElementById('summary-restart').addEventListener('click', () => {
      startStudy(study.deckId, false);
    });

    document.getElementById('summary-close').addEventListener('click', closeStudy);
  }

  // ---------------- Modals ----------------
  function openModal(title, bodyHtml) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
  }

  function openCreateOrEditDeckModal(deckId, onCreated) {
    const existing = deckId ? state.decks.find(d => d.id === deckId) : null;
    let selectedColor = existing ? existing.color : DECK_COLORS[state.decks.length % DECK_COLORS.length];

    openModal(existing ? 'Редактировать блок' : 'Новый блок слов', `
      <form id="deck-modal-form">
        <div class="form-group">
          <label for="deck-title-input">Название блока <span class="req">*</span></label>
          <input id="deck-title-input" type="text" required value="${escapeHtml(existing ? existing.title : '')}" placeholder="например: Работа и созвоны">
        </div>
        <div class="form-group">
          <label for="deck-desc-input">Описание <span class="opt">(необязательно)</span></label>
          <input id="deck-desc-input" type="text" value="${escapeHtml(existing ? existing.description : '')}" placeholder="Откуда слова или тема">
        </div>
        <div class="form-group">
          <label>Цвет блока</label>
          <div class="color-picker-row" id="deck-color-picker">
            ${DECK_COLORS.map(c => `<button type="button" class="color-swatch ${c === selectedColor ? 'active' : ''}" data-color="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}
          </div>
        </div>
        <div class="form-actions">
          <button class="btn btn-primary btn-block" type="submit">${existing ? 'Сохранить изменения' : 'Создать блок'}</button>
        </div>
      </form>
    `);

    document.querySelectorAll('#deck-color-picker .color-swatch').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedColor = btn.dataset.color;
        document.querySelectorAll('#deck-color-picker .color-swatch').forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    document.getElementById('deck-modal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('deck-title-input').value.trim();
      const description = document.getElementById('deck-desc-input').value.trim();
      if (!title) return;

      const now = Date.now();
      if (existing) {
        existing.title = title;
        existing.description = description;
        existing.color = selectedColor;
        existing.updatedAt = now;
        save();
        closeModal();
        renderAll();
        showToast('Блок обновлён');
      } else {
        const newDeck = {
          id: uid('deck'),
          title,
          description,
          color: selectedColor,
          createdAt: now,
          updatedAt: now
        };
        state.decks.unshift(newDeck);
        ui.lastAddDeckId = newDeck.id;
        save();
        closeModal();
        renderAll();
        showToast('Блок создан');
        if (typeof onCreated === 'function') onCreated(newDeck.id);
      }
    });

    setTimeout(() => document.getElementById('deck-title-input')?.focus(), 60);
  }

  function openDeckMenuModal(deckId) {
    const deck = state.decks.find(d => d.id === deckId);
    if (!deck) return;
    openModal('Управление блоком', `
      <div class="backup-buttons">
        <button id="menu-edit-deck" class="btn btn-secondary btn-block" type="button">Переименовать / изменить цвет</button>
        <button id="menu-reset-deck" class="btn btn-outline btn-block" type="button">Сбросить прогресс изучения</button>
        <button id="menu-delete-deck" class="btn btn-danger btn-block" type="button">Удалить блок и все его слова</button>
      </div>
    `);

    document.getElementById('menu-edit-deck').addEventListener('click', () => {
      openCreateOrEditDeckModal(deckId);
    });

    document.getElementById('menu-reset-deck').addEventListener('click', () => {
      state.cards.forEach(c => {
        if (c.deckId === deckId) c.status = 'new';
      });
      save();
      closeModal();
      renderAll();
      showToast('Прогресс блока сброшен');
    });

    document.getElementById('menu-delete-deck').addEventListener('click', () => {
      if (!confirm(`Удалить блок «${deck.title}» и все слова в нём?`)) return;
      state.decks = state.decks.filter(d => d.id !== deckId);
      state.cards = state.cards.filter(c => c.deckId !== deckId);
      ui.activeDeckId = null;
      save();
      closeModal();
      renderAll();
      showToast('Блок удалён');
    });
  }

  function openEditCardModal(cardId) {
    const card = state.cards.find(c => c.id === cardId);
    if (!card) return;

    openModal('Редактировать карточку', `
      <form id="edit-card-form">
        <div class="form-group">
          <label for="edit-card-deck">Блок</label>
          <select id="edit-card-deck">
            ${state.decks.map(d => `<option value="${escapeHtml(d.id)}" ${d.id === card.deckId ? 'selected' : ''}>${escapeHtml(d.title)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label for="edit-card-word">Слово или фраза (EN) <span class="req">*</span></label>
          <input id="edit-card-word" type="text" required value="${escapeHtml(card.word)}">
        </div>
        <div class="form-group">
          <label for="edit-card-translation">Перевод (RU) <span class="req">*</span></label>
          <input id="edit-card-translation" type="text" required value="${escapeHtml(card.translation)}">
        </div>
        <div class="form-group">
          <label for="edit-card-transcription">Транскрипция</label>
          <input id="edit-card-transcription" type="text" value="${escapeHtml(card.transcription || '')}">
        </div>
        <div class="form-group">
          <label for="edit-card-ex1">Пример 1 (EN)</label>
          <textarea id="edit-card-ex1" rows="2">${escapeHtml((card.examples && card.examples[0]) || '')}</textarea>
        </div>
        <div class="form-group">
          <label for="edit-card-ex2">Пример 2 (EN)</label>
          <textarea id="edit-card-ex2" rows="2">${escapeHtml((card.examples && card.examples[1]) || '')}</textarea>
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label for="edit-card-tags">Теги</label>
            <input id="edit-card-tags" type="text" value="${escapeHtml((card.tags || []).join(', '))}">
          </div>
          <div class="form-group">
            <label for="edit-card-note">Заметка</label>
            <input id="edit-card-note" type="text" value="${escapeHtml(card.note || '')}">
          </div>
        </div>
        <div class="form-group">
          <label for="edit-card-status">Статус</label>
          <select id="edit-card-status">
            <option value="new" ${card.status === 'new' ? 'selected' : ''}>Новое</option>
            <option value="learning" ${card.status === 'learning' ? 'selected' : ''}>Повторить</option>
            <option value="known" ${card.status === 'known' ? 'selected' : ''}>Выучено</option>
          </select>
        </div>
        <div class="form-actions">
          <button class="btn btn-primary btn-block" type="submit">Сохранить</button>
          <button id="delete-card-btn" class="btn btn-danger btn-block" type="button">Удалить карточку</button>
        </div>
      </form>
    `);

    document.getElementById('edit-card-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const word = document.getElementById('edit-card-word').value.trim();
      const translation = document.getElementById('edit-card-translation').value.trim();
      if (!word || !translation) return;

      card.deckId = document.getElementById('edit-card-deck').value;
      card.word = word;
      card.translation = translation;
      card.transcription = document.getElementById('edit-card-transcription').value.trim();
      const ex1 = document.getElementById('edit-card-ex1').value.trim();
      const ex2 = document.getElementById('edit-card-ex2').value.trim();
      card.examples = [ex1, ex2].filter(Boolean);
      card.tags = parseTags(document.getElementById('edit-card-tags').value);
      card.note = document.getElementById('edit-card-note').value.trim();
      card.status = document.getElementById('edit-card-status').value;

      save();
      closeModal();
      renderAll();
      showToast('Карточка сохранена');
    });

    document.getElementById('delete-card-btn').addEventListener('click', () => {
      if (!confirm(`Удалить карточку «${card.word}»?`)) return;
      state.cards = state.cards.filter(c => c.id !== cardId);
      save();
      closeModal();
      renderAll();
      showToast('Карточка удалена');
    });
  }

  // ---------------- Quick Add & Batch Import ----------------
  function handleSaveSingleCard(goToDeckAfter) {
    const deckId = document.getElementById('add-deck-select').value;
    if (!deckId) {
      showToast('Сначала создайте блок слов');
      return;
    }
    const wordEl = document.getElementById('add-word');
    const transEl = document.getElementById('add-translation');
    const ipaEl = document.getElementById('add-transcription');
    const ex1El = document.getElementById('add-example-1');
    const ex2El = document.getElementById('add-example-2');
    const tagsEl = document.getElementById('add-tags');
    const noteEl = document.getElementById('add-note');

    const word = wordEl.value.trim();
    const translation = transEl.value.trim();
    if (!word || !translation) {
      showToast('Заполните слово и перевод');
      return;
    }

    const examples = [ex1El.value.trim(), ex2El.value.trim()].filter(Boolean);
    const newCard = {
      id: uid('card'),
      deckId,
      word,
      transcription: ipaEl.value.trim(),
      translation,
      examples,
      note: noteEl.value.trim(),
      tags: parseTags(tagsEl.value),
      status: 'new',
      reviewCount: 0,
      knownCount: 0,
      lastReviewedAt: null,
      createdAt: Date.now()
    };

    state.cards.unshift(newCard);
    ui.lastAddDeckId = deckId;
    save();

    wordEl.value = '';
    transEl.value = '';
    ipaEl.value = '';
    ex1El.value = '';
    ex2El.value = '';
    tagsEl.value = '';
    noteEl.value = '';

    const deck = state.decks.find(d => d.id === deckId);
    showToast(`Добавлено в «${deck ? deck.title : 'блок'}»`);

    if (goToDeckAfter) {
      openDeck(deckId);
    } else {
      renderGlobalStats();
      renderDecksList();
      wordEl.focus();
    }
  }

  function updateBatchPreview() {
    const raw = document.getElementById('batch-textarea').value;
    const parsed = parseBatchText(raw);
    const previewEl = document.getElementById('batch-preview');
    const submitBtn = document.getElementById('batch-import-submit-btn');

    submitBtn.textContent = `Импортировать карточки (${parsed.length})`;
    submitBtn.disabled = parsed.length === 0 || !document.getElementById('batch-deck-select').value;

    if (!parsed.length) {
      previewEl.classList.add('hidden');
      previewEl.innerHTML = '';
      return;
    }

    previewEl.classList.remove('hidden');
    const sample = parsed.slice(0, 4).map(item => `
      <div class="batch-preview-item">
        <strong>${escapeHtml(item.word)}</strong> — ${escapeHtml(item.translation)}
        ${item.examples.length ? `<div style="color:var(--text-muted);font-size:12px">Примеры: ${item.examples.length}</div>` : ''}
      </div>
    `).join('');
    previewEl.innerHTML = `<div style="font-weight:700;margin-bottom:4px">Предпросмотр (${parsed.length} шт.):</div>${sample}` +
      (parsed.length > 4 ? `<div style="margin-top:6px;color:var(--text-muted)">…и ещё ${parsed.length - 4}</div>` : '');
  }

  // ---------------- Backup / Export / Import ----------------
  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function handleJsonImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = normalizeState(JSON.parse(String(reader.result || '{}')));
        if (!parsed.decks.length && !parsed.cards.length) {
          showToast('В файле не найдено блоков и слов');
          return;
        }
        openModal('Восстановление из JSON', `
          <p class="settings-note">
            В файле найдено блоков: <strong>${parsed.decks.length}</strong>, карточек: <strong>${parsed.cards.length}</strong>.
            Как выполнить импорт?
          </p>
          <div class="backup-buttons">
            <button id="json-merge-btn" class="btn btn-primary btn-block" type="button">Добавить к текущим словам</button>
            <button id="json-replace-btn" class="btn btn-danger btn-block" type="button">Заменить весь текущий словарь</button>
          </div>
        `);

        document.getElementById('json-merge-btn').addEventListener('click', () => {
          const deckIds = new Set(state.decks.map(d => d.id));
          const cardIds = new Set(state.cards.map(c => c.id));
          parsed.decks.forEach(d => {
            if (!deckIds.has(d.id)) state.decks.push(d);
          });
          parsed.cards.forEach(c => {
            if (!cardIds.has(c.id)) state.cards.push(c);
          });
          save();
          closeModal();
          renderAll();
          showToast('Словарь объединён');
        });

        document.getElementById('json-replace-btn').addEventListener('click', () => {
          state = parsed;
          ui.activeDeckId = null;
          save();
          closeModal();
          renderAll();
          showToast('Словарь восстановлен');
        });
      } catch (err) {
        showToast('Некорректный JSON-файл');
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  // ---------------- Touch Swipe & Card Flip ----------------
  function initFlashcardGestures() {
    const cardEl = document.getElementById('flashcard');
    const leftBadge = document.getElementById('swipe-badge-left');
    const rightBadge = document.getElementById('swipe-badge-right');

    let startX = 0;
    let startY = 0;
    let dx = 0;
    let swiping = false;
    let suppressNextClick = false;

    cardEl.addEventListener('touchstart', (e) => {
      if (!study.active || e.touches.length !== 1) return;
      if (e.target.closest('button')) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      dx = 0;
      swiping = false;
    }, { passive: true });

    cardEl.addEventListener('touchmove', (e) => {
      if (!study.active || e.touches.length !== 1) return;
      if (e.target.closest('button')) return;
      const curX = e.touches[0].clientX;
      const curY = e.touches[0].clientY;
      const deltaX = curX - startX;
      const deltaY = curY - startY;

      if (!swiping && Math.abs(deltaX) > 18 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
        swiping = true;
        cardEl.classList.add('dragging');
      }
      if (swiping) {
        dx = deltaX;
        const rot = dx * 0.04;
        const baseFlip = study.flipped ? 'rotateY(180deg) ' : '';
        cardEl.style.transform = `translateX(${dx}px) rotate(${rot}deg) ${baseFlip}`;
        const progress = Math.min(1, Math.abs(dx) / 110);
        if (dx > 0) {
          rightBadge.style.opacity = String(progress);
          leftBadge.style.opacity = '0';
        } else {
          leftBadge.style.opacity = String(progress);
          rightBadge.style.opacity = '0';
        }
      }
    }, { passive: true });

    cardEl.addEventListener('touchend', () => {
      if (!swiping) return;
      cardEl.classList.remove('dragging');
      suppressNextClick = true;
      setTimeout(() => { suppressNextClick = false; }, 220);

      if (Math.abs(dx) > 95) {
        const result = dx > 0 ? 'known' : 'learning';
        leftBadge.style.opacity = '0';
        rightBadge.style.opacity = '0';
        cardEl.style.transform = '';
        gradeCurrentCard(result);
      } else {
        leftBadge.style.opacity = '0';
        rightBadge.style.opacity = '0';
        cardEl.style.transform = '';
      }
      swiping = false;
      dx = 0;
    });

    cardEl.addEventListener('click', (e) => {
      if (suppressNextClick) return;
      if (e.target.closest('button')) return;
      flipCurrentCard();
    });
  }

  // ---------------- Event Wiring & Init ----------------
  async function init() {
    state = await loadPersistedState();

    // Register Service Worker if supported over http/https
    if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    // Speech voices
    refreshVoices();
    if ('speechSynthesis' in window && 'onvoiceschanged' in window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = refreshVoices;
    }

    // Bottom navigation
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.dataset.tab === 'decks') {
          ui.activeDeckId = null;
        }
        switchTab(btn.dataset.tab);
      });
    });

    document.getElementById('back-btn').addEventListener('click', () => {
      ui.activeDeckId = null;
      renderAll();
    });

    // Global search
    const globalSearchInput = document.getElementById('global-search-input');
    const globalSearchClear = document.getElementById('global-search-clear');
    globalSearchInput.addEventListener('input', () => {
      ui.globalSearch = globalSearchInput.value;
      globalSearchClear.classList.toggle('hidden', !ui.globalSearch);
      renderDecksList();
    });
    globalSearchClear.addEventListener('click', () => {
      ui.globalSearch = '';
      globalSearchInput.value = '';
      globalSearchClear.classList.add('hidden');
      renderDecksList();
    });

    // Deck detail filters
    const deckSearchInput = document.getElementById('deck-search-input');
    deckSearchInput.addEventListener('input', () => {
      ui.deckSearch = deckSearchInput.value;
      renderDeckDetail();
    });
    document.querySelectorAll('#deck-status-pills .pill').forEach(btn => {
      btn.addEventListener('click', () => {
        ui.deckFilterStatus = btn.dataset.filter || 'all';
        renderDeckDetail();
      });
    });

    // New deck buttons
    document.getElementById('new-deck-btn').addEventListener('click', () => openCreateOrEditDeckModal(null));
    document.getElementById('quick-new-deck-btn').addEventListener('click', () => {
      openCreateOrEditDeckModal(null, (newId) => {
        ui.lastAddDeckId = newId;
        populateDeckSelects();
      });
    });

    // Add mode switcher
    const singleBtn = document.getElementById('add-mode-single-btn');
    const batchBtn = document.getElementById('add-mode-batch-btn');
    const singleForm = document.getElementById('single-card-form');
    const batchPanel = document.getElementById('batch-import-panel');

    singleBtn.addEventListener('click', () => {
      ui.addMode = 'single';
      singleBtn.classList.add('active');
      batchBtn.classList.remove('active');
      singleForm.classList.remove('hidden');
      batchPanel.classList.add('hidden');
    });

    batchBtn.addEventListener('click', () => {
      ui.addMode = 'batch';
      batchBtn.classList.add('active');
      singleBtn.classList.remove('active');
      batchPanel.classList.remove('hidden');
      singleForm.classList.add('hidden');
      updateBatchPreview();
    });

    singleForm.addEventListener('submit', (e) => {
      e.preventDefault();
      handleSaveSingleCard(false);
    });

    document.getElementById('save-and-open-btn').addEventListener('click', () => {
      handleSaveSingleCard(true);
    });

    // Batch import
    document.getElementById('batch-textarea').addEventListener('input', updateBatchPreview);
    document.getElementById('batch-deck-select').addEventListener('change', updateBatchPreview);

    document.getElementById('insert-sample-batch-btn').addEventListener('click', () => {
      const ta = document.getElementById('batch-textarea');
      ta.value = [
        'take off — взлетать, снимать (одежду)',
        'catch up | наверстать упущенное | /kætʃ ʌp/ | Let’s grab coffee and catch up. ; I need to catch up on emails. | фразовый глагол | работа, общение',
        'smoothly | гладко, без сбоев | /ˈsmuːðli/ | Everything went smoothly yesterday. | наречие | работа'
      ].join('\n');
      updateBatchPreview();
    });

    document.getElementById('batch-import-submit-btn').addEventListener('click', () => {
      const deckId = document.getElementById('batch-deck-select').value;
      const items = parseBatchText(document.getElementById('batch-textarea').value);
      if (!deckId || !items.length) return;
      const now = Date.now();
      items.forEach((item, i) => {
        state.cards.unshift({
          id: uid('card'),
          deckId,
          word: item.word,
          transcription: item.transcription || '',
          translation: item.translation,
          examples: item.examples || [],
          note: item.note || '',
          tags: item.tags || [],
          status: 'new',
          reviewCount: 0,
          knownCount: 0,
          lastReviewedAt: null,
          createdAt: now + i
        });
      });
      ui.lastAddDeckId = deckId;
      save();
      document.getElementById('batch-textarea').value = '';
      updateBatchPreview();
      showToast(`Импортировано карточек: ${items.length}`);
      openDeck(deckId);
    });

    // Study controls
    document.getElementById('study-close-btn').addEventListener('click', closeStudy);
    document.getElementById('study-shuffle-btn').addEventListener('click', () => {
      if (!study.active || study.index >= study.queue.length) return;
      const done = study.queue.slice(0, study.index);
      const remaining = shuffleArray(study.queue.slice(study.index));
      study.queue = done.concat(remaining);
      study.flipped = false;
      renderStudyCard();
      showToast('Карточки перемешаны');
    });

    document.getElementById('study-direction-btn').addEventListener('click', () => {
      study.direction = study.direction === 'en-first' ? 'ru-first' : 'en-first';
      state.settings.studySide = study.direction;
      study.flipped = false;
      save();
      renderStudyCard();
    });

    document.getElementById('study-autospeak-btn').addEventListener('click', () => {
      state.settings.autoSpeak = !state.settings.autoSpeak;
      save();
      renderStudyCard();
      renderSettings();
    });

    initFlashcardGestures();

    // Modal close
    document.getElementById('modal-close-btn').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });

    // Settings handlers
    document.getElementById('setting-accent').addEventListener('change', (e) => {
      state.settings.accent = e.target.value;
      save();
    });
    document.getElementById('setting-voice').addEventListener('change', (e) => {
      state.settings.voiceURI = e.target.value;
      save();
    });
    document.getElementById('setting-rate').addEventListener('change', (e) => {
      state.settings.speechRate = Number(e.target.value) || 0.95;
      save();
    });
    document.getElementById('setting-autospeak').addEventListener('change', (e) => {
      state.settings.autoSpeak = e.target.checked;
      save();
    });
    document.getElementById('setting-theme').addEventListener('change', (e) => {
      state.settings.theme = e.target.value;
      save();
      applyTheme();
    });
    document.getElementById('test-voice-btn').addEventListener('click', () => {
      speakText('Practice makes progress. Let us learn new words!');
    });

    // Backup export/import
    document.getElementById('export-json-btn').addEventListener('click', () => {
      const date = new Date().toISOString().slice(0, 10);
      downloadFile(`worddeck-backup-${date}.json`, JSON.stringify(state, null, 2), 'application/json');
      showToast('JSON-копия сохранена');
    });

    document.getElementById('import-json-btn').addEventListener('click', () => {
      document.getElementById('import-json-file').click();
    });

    document.getElementById('import-json-file').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      handleJsonImportFile(file);
    });

    document.getElementById('export-csv-btn').addEventListener('click', () => {
      const date = new Date().toISOString().slice(0, 10);
      downloadFile(`worddeck-words-${date}.csv`, buildCsvExport(state), 'text/csv;charset=utf-8');
      showToast('CSV-файл сохранён');
    });

    renderAll();
  }

  document.addEventListener('DOMContentLoaded', init);
})(typeof window !== 'undefined' ? window : globalThis);
