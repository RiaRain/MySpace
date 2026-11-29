/* ===== Английский: вспомогательные инструменты ===== */

export const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

export const uid = () =>
  Math.random().toString(36).slice(2, 8) +
  Date.now().toString(36).slice(-4);

const p2 = n => String(n).padStart(2, '0');

export const dk = d =>
  `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;

export const todayStr = () => dk(new Date());

export const addDays = (s, n) => {
  const d = new Date(s + 'T12:00:00');

  d.setDate(d.getDate() + n);

  return dk(d);
};

export const shuffle = a => {
  a = a.slice();

  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [a[i], a[j]] = [a[j], a[i]];
  }

  return a;
};

/* ===== Интервальные повторения (коробки Лейтнера) ===== */

// Через сколько дней повторять карточку в коробке 0…6
export const INTERVALS = [0, 1, 2, 4, 8, 16, 35];

// Коробка, начиная с которой слово считается выученным
export const LEARNED_BOX = 4;

export const isNew = c => !c.seen;

export const isDue = (c, t = todayStr()) =>
  !!c.seen && (c.due || '') <= t;

export const isKnown = c => !!c.seen && c.box >= LEARNED_BOX;

/* q: 0 — не помню, 1 — помню, 2 — легко */
export function gradeCard(c, q, t = todayStr()) {
  c.seen = (c.seen || 0) + 1;
  c.box = q === 0 ? 0 : Math.min(6, (c.box || 0) + q);

  if (q > 0) c.ok = (c.ok || 0) + 1;

  c.due = addDays(t, INTERVALS[c.box]);
  c.last = t;
}

/* ===== Озвучка ===== */

export const CAN_SPEAK =
  typeof window !== 'undefined' &&
  'speechSynthesis' in window &&
  typeof SpeechSynthesisUtterance !== 'undefined';

let voices = [];

if (CAN_SPEAK) {
  const load = () => {
    voices = speechSynthesis.getVoices();
  };

  load();

  speechSynthesis.addEventListener?.('voiceschanged', load);
}

export function speak(text, lang = 'en-GB') {
  if (!CAN_SPEAK || !text) return false;

  try {
    speechSynthesis.cancel();

    const u = new SpeechSynthesisUtterance(text);
    const base = lang.slice(0, 2).toLowerCase();

    u.lang = lang;
    u.rate = 0.9;

    const v =
      voices.find(x => x.lang === lang) ||
      voices.find(x => x.lang.toLowerCase().startsWith(base));

    if (v) u.voice = v;

    speechSynthesis.speak(u);

    return true;
  } catch (_) {
    return false;
  }
}

let audio = null;

/* Живая запись (если нашлась) → иначе голос браузера */
export function play(text, lang, url) {
  if (url && /^https:\/\//.test(url)) {
    try {
      audio?.pause();
      audio = new Audio(url);

      audio.play().catch(() => speak(text, lang));

      return true;
    } catch (_) {}
  }

  return speak(text, lang);
}

/* ===== Поиск транскрипции, примера и перевода ===== */

const cache = new Map();

async function getJSON(url, ms = 7000) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);

  try {
    const r = await fetch(url, { signal: c.signal });

    if (!r.ok) throw new Error('http');

    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

/* Возвращает { ts, au, pos, ex, def, tr } — всё необязательно.
   Нужен интернет; при ошибке вернёт пустой объект. */
export async function lookup(word, lang = 'en') {
  word = String(word || '').trim();

  if (!word) return {};

  const key = lang + ':' + word.toLowerCase();

  if (cache.has(key)) return cache.get(key);

  const out = {};
  const jobs = [];

  if (lang === 'en' && !/\s/.test(word)) {
    jobs.push(
      getJSON(
        'https://api.dictionaryapi.dev/v2/entries/en/' +
        encodeURIComponent(word)
      ).then(j => {
        const e = Array.isArray(j) ? j[0] : null;

        if (!e) return;

        const ph = e.phonetics || [];

        out.ts = (e.phonetic || ph.find(p => p.text)?.text || '').trim();

        const au = ph.find(p => p.audio && /^https:/.test(p.audio));

        if (au) out.au = au.audio;

        const defs = (e.meanings || []).flatMap(m =>
          (m.definitions || []).map(d => ({ ...d, pos: m.partOfSpeech }))
        );

        out.pos = e.meanings?.[0]?.partOfSpeech || '';
        out.def = defs[0]?.definition || '';
        out.ex = defs.find(d => d.example)?.example || '';
      }).catch(() => {})
    );
  }

  jobs.push(
    getJSON(
      'https://api.mymemory.translated.net/get?q=' +
      encodeURIComponent(word) +
      '&langpair=' + lang + '|ru'
    ).then(j => {
      const t = j?.responseData?.translatedText;

      if (t && !/MYMEMORY|INVALID|QUERY LENGTH/i.test(t)) out.tr = t;
    }).catch(() => {})
  );

  await Promise.all(jobs);

  if (out.ts || out.tr || out.ex) cache.set(key, out);

  return out;
}

/* ===== Мини-разметка для грамматики ===== */

const inline = s =>
  s
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/\*(.+?)\*/g, '<i>$1</i>')
    .replace(/`(.+?)`/g, '<code>$1</code>');

export function md(src) {
  const lines = esc(src || '').split('\n');
  let out = '';
  let list = false;
  let table = false;

  const close = () => {
    if (list) out += '</ul>';
    if (table) out += '</table>';

    list = table = false;
  };

  for (const raw of lines) {
    const l = raw.trim();

    if (!l) {
      close();
      continue;
    }

    if (l.startsWith('|')) {
      if (!table) {
        close();
        out += '<table class="eg-t">';
        table = true;
      }

      const cells = l.split('|').slice(1, -1).map(c => c.trim());

      if (!cells.every(c => /^[-:]+$/.test(c))) {
        out += '<tr>' + cells.map(c => `<td>${inline(c)}</td>`).join('') + '</tr>';
      }

      continue;
    }

    close();

    if (/^#\s/.test(l)) {
      out += `<h4>${inline(l.slice(2))}</h4>`;
    } else if (/^[-•]\s/.test(l)) {
      if (!list) {
        out += '<ul>';
        list = true;
      }

      out += `<li>${inline(l.slice(2))}</li>`;
    } else if (/^&gt;\s?/.test(l)) {
      out += `<div class="eg-ex">${inline(l.replace(/^&gt;\s?/, ''))}</div>`;
    } else {
      out += `<p>${inline(l)}</p>`;
    }
  }

  close();

  return out;
}

/* ===== Разбор текста на слова (для чтения) ===== */

export const WORD_RE = /[\p{L}\p{M}]+(?:['’-][\p{L}\p{M}]+)*/gu;

export const normWord = w =>
  String(w || '').toLowerCase().replace(/’/g, "'");
