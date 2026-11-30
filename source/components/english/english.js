/* ===== Раздел «Английский» (изучение языков) =====
 *
 * Подключение:
 *   import { mountEnglish, normEnglish } from '../components/english/english.js';
 *
 *   S.eng = normEnglish(d.eng);                              // в norm()
 *   mountEnglish(host, S.eng, { onChange: save, toast, confirm: askConfirm });
 *
 * Модуль меняет переданный объект `data` «на месте» и вызывает onChange()
 * после каждого действия — данные попадают в localStorage и в экспорт.
 */

import {
  VERBS, GRAMMAR_SEED, RESOURCES_SEED, TEXTS_SEED, LANG_PRESETS
} from './english-data.js';

import {
  esc, uid, todayStr, addDays, shuffle, LEARNED_BOX,
  isNew, isDue, isKnown, gradeCard, CAN_SPEAK, play, lookup, md
} from './english-tools.js';

import { createReader, countWords } from './english-reader.js';

const LEVELS = ['', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const GST = [
  ['new', 'Новая'],
  ['learning', 'Изучаю'],
  ['done', 'Выучена']
];

const RES_CATS = [
  'Словари', 'Произношение', 'Грамматика', 'Аудирование',
  'Видеоуроки', 'Чтение', 'Практика', 'Другое'
];

const TABS = [
  ['home', 'Обзор'],
  ['dict', 'Словарь'],
  ['verbs', 'Глаголы'],
  ['gram', 'Грамматика'],
  ['read', 'Чтение'],
  ['res', 'Ресурсы']
];

const DATE_RE = /^\d{4}-\d\d-\d\d$/;

/* ===== Нормализация данных ===== */

const str = (v, n = 400) => typeof v === 'string' ? v.slice(0, n) : '';

const num = (v, d, a, b) => {
  v = Number(v);

  return Math.min(b, Math.max(a, Number.isFinite(v) ? v : d));
};

const arr = a => Array.isArray(a) ? a : [];

export function normEnglish(d) {
  d = d && typeof d === 'object' ? d : {};

  const t0 = todayStr();

  const langs = arr(d.langs)
    .filter(l => l && l.id)
    .map(l => ({
      id: str(l.id, 8),
      name: str(l.name, 30) || str(l.id, 8),
      flag: str(l.flag, 8) || '🌐',
      tts: str(l.tts, 10) || str(l.id, 8)
    }));

  if (!langs.length) langs.push({ ...LANG_PRESETS[0] });

  const lang = langs.some(l => l.id === d.lang) ? d.lang : langs[0].id;
  const def = (langs.find(l => l.id === 'en') || langs[0]).id;
  const okLang = v => (langs.some(l => l.id === v) ? v : def);

  // слова + фразы из старого формата
  const card = (w, type) => {
    const done = w.done === true;
    const box = num(w.box, done ? 5 : 0, 0, 6);

    return {
      id: str(w.id, 40) || uid(),
      lang: okLang(w.lang),
      type: w.type === 'phrase' || type === 'phrase' ? 'phrase' : 'word',
      w: str(w.w, 160).trim(),
      tr: str(w.tr, 240),
      ts: str(w.ts, 60),
      pos: str(w.pos, 30),
      ex: str(w.ex, 500),
      au: /^https:\/\//.test(w.au) ? str(w.au, 300) : '',
      src: str(w.src, 80),
      topicId: str(w.topicId, 40),
      box,
      src: str(w.src, 80),
      box,
      seen: num(w.seen, done ? 3 : 0, 0, 1e6),
      ok: num(w.ok, 0, 0, 1e6),
      due: DATE_RE.test(w.due) ? w.due : t0,
      last: DATE_RE.test(w.last) ? w.last : '',
      added: DATE_RE.test(w.added) ? w.added : t0
    };
  };

  const words = [
    ...arr(d.words).filter(w => w && typeof w === 'object').map(w => card(w)),
    ...arr(d.phrases).filter(w => w && typeof w === 'object').map(w => card(w, 'phrase'))
  ].filter(w => w.w);

  const verbs = {};

  if (d.verbs && typeof d.verbs === 'object' && !Array.isArray(d.verbs)) {
    Object.keys(d.verbs).forEach(k => {
      const v = d.verbs[k];

      if (v && typeof v === 'object') {
        verbs[k] = {
          box: num(v.box, 0, 0, 6),
          seen: num(v.seen, 0, 0, 1e6),
          ok: num(v.ok, 0, 0, 1e6),
          due: DATE_RE.test(v.due) ? v.due : t0,
          last: DATE_RE.test(v.last) ? v.last : ''
        };
      }
    });
  }

  const seeded = {
    gram: !!d.seeded?.gram,
    res: !!d.seeded?.res,
    texts: !!d.seeded?.texts
  };

  const gram = arr(d.gram)
    .filter(g => g && typeof g === 'object' && g.title)
    .map(g => ({
      id: str(g.id, 40) || uid(),
      lang: okLang(g.lang),
      title: str(g.title, 120),
      level: LEVELS.includes(g.level) ? g.level : '',
      status: GST.some(s => s[0] === g.status) ? g.status : 'new',
      text: str(g.text, 8000),
      seed: str(g.seed, 30)
    }));

  const res = arr(d.res)
    .filter(r => r && /^https?:\/\//i.test(r.url))
    .map(r => ({
      id: str(r.id, 40) || uid(),
      lang: okLang(r.lang),
      title: str(r.title, 120) || str(r.url, 60),
      url: str(r.url, 500),
      cat: str(r.cat, 30) || 'Другое',
      desc: str(r.desc, 240)
    }));

  const texts = arr(d.texts)
    .filter(t => t && typeof t === 'object' && t.body)
    .map(t => ({
      id: str(t.id, 40) || uid(),
      lang: okLang(t.lang),
      title: str(t.title, 120) || 'Без названия',
      author: str(t.author, 80),
      body: str(t.body, 600000),
      page: num(t.page, 0, 0, 1e5),
      max: num(t.max, 0, 0, 1e5),
      done: !!t.done,
      added: DATE_RE.test(t.added) ? t.added : t0
    }));

  const log = arr(d.log)
    .filter(l => l && typeof l === 'object')
    .map(l => ({
      id: str(l.id, 40) || uid(),
      lang: okLang(l.lang),
      date: DATE_RE.test(l.date) ? l.date : t0,
      min: num(l.min, 0, 0, 1440),
      what: str(l.what, 300)
    }));

  const act = {};

  if (d.act && typeof d.act === 'object') {
    Object.keys(d.act).filter(k => DATE_RE.test(k)).forEach(k => {
      const day = d.act[k];

      if (!day || typeof day !== 'object') return;

      act[k] = {};

      Object.keys(day).forEach(lg => {
        const r = day[lg] || {};

        act[k][lg] = {
          rev: num(r.rev, 0, 0, 1e6),
          ok: num(r.ok, 0, 0, 1e6),
          add: num(r.add, 0, 0, 1e6),
          read: num(r.read, 0, 0, 1e6)
        };
      });
    });
  }

  const known = {};

  if (d.known && typeof d.known === 'object') {
    Object.keys(d.known).forEach(lg => {
      if (d.known[lg] && typeof d.known[lg] === 'object') {
        known[lg] = { ...d.known[lg] };
      }
    });
  }

  const p = d.pref && typeof d.pref === 'object' ? d.pref : {};

  const topics = arr(d.topics)
  .filter(t => t && typeof t === 'object' && t.title)
  .map(t => ({
    id: str(t.id, 40) || uid(),
    lang: okLang(t.lang),
    title: str(t.title, 100).trim(),
    icon: str(t.icon, 12) || '📚'
  }));

  const out = {
    v: 2,
    lang,
    langs,
    goal: num(d.goal, 15, 1, 500),

    pref: {
      mode: ['cards', 'choice', 'type'].includes(p.mode) ? p.mode : 'cards',
      dir: ['fw', 'rf', 'mix'].includes(p.dir) ? p.dir : 'fw',
      vmode: p.vmode === 'type' ? 'type' : 'cards',
      size: num(p.size, 15, 5, 100),
      fs: num(p.fs, 18, 14, 26),
      hl: !!p.hl,
      auto: !!p.auto
    },

    words,
    topics,
    verbs,
    gram,
    res,
    texts,
    log,
    act,
    known,
    seeded
  };

  // стартовые материалы — один раз
  const hasEn = langs.some(l => l.id === 'en');

  if (hasEn && !seeded.gram) {
    GRAMMAR_SEED.forEach(g => out.gram.push({
      id: uid(),
      lang: 'en',
      title: g.title,
      level: g.level,
      status: 'new',
      text: g.text,
      seed: g.key
    }));

    seeded.gram = true;
  }

  if (hasEn && !seeded.res) {
    RESOURCES_SEED.forEach(([cat, title, url, desc]) => out.res.push({
      id: uid(),
      lang: 'en',
      title,
      url,
      cat,
      desc
    }));

    seeded.res = true;
  }

  if (hasEn && !seeded.texts) {
    TEXTS_SEED.forEach(t => out.texts.push({
      id: uid(),
      lang: 'en',
      title: t.title,
      author: t.author,
      body: t.body,
      page: 0,
      max: 0,
      done: false,
      added: todayStr()
    }));

    seeded.texts = true;
  }

  return out;
}

/* ===== Состояние интерфейса (живёт, пока открыта вкладка браузера) ===== */

const UI = {
  tab: 'home',
  q: '',
  topicId: '',
  flt: 'all',
  vq: '',
  vflt: 'all',
  gflt: 'all',
  gopen: '',
  limit: 60,
  ses: null
};

let cleanups = [];

/* ===== Компонент ===== */

export function mountEnglish(host, data, ctx = {}) {
  cleanups.forEach(f => f());
  cleanups = [];

  const onChange = ctx.onChange || (() => {});
  const toast = ctx.toast || (() => {});
  const confirmFn = ctx.confirm || (async m => window.confirm(m));

  const commit = () => onChange();
  const L = () => data.langs.find(l => l.id === data.lang) || data.langs[0];
  const lang = () => data.lang;
  const isEn = () => data.lang === 'en';

  const wordsOf = lg => data.words.filter(w => w.lang === lg);

  if (!isEn() && UI.tab === 'verbs') UI.tab = 'home';

  /* ----- активность и статистика ----- */

  function bump(k, n = 1, lg = data.lang) {
    const t = todayStr();
    const day = (data.act[t] ||= {});
    const r = (day[lg] ||= { rev: 0, ok: 0, add: 0, read: 0 });

    r[k] = (r[k] || 0) + n;

    // храним только последние ~4 месяца
    const keys = Object.keys(data.act);

    if (keys.length > 130) {
      keys.sort().slice(0, keys.length - 130).forEach(x => delete data.act[x]);
    }
  }

  const dayAct = (t, lg) => data.act[t]?.[lg] || { rev: 0, ok: 0, add: 0, read: 0 };

  const anyAct = t =>
    Object.values(data.act[t] || {}).some(r => r.rev || r.add || r.read);

  function streak() {
    let n = 0;
    let d = todayStr();

    if (!anyAct(d)) d = addDays(d, -1);

    while (anyAct(d)) {
      n++;
      d = addDays(d, -1);
    }

    return n;
  }

  function accuracy(lg) {
    let rev = 0;
    let ok = 0;
    const from = addDays(todayStr(), -30);

    Object.keys(data.act).forEach(k => {
      if (k >= from) {
        const r = dayAct(k, lg);

        rev += r.rev;
        ok += r.ok;
      }
    });

    return rev ? Math.round(ok / rev * 100) : null;
  }

  const verbCard = v =>
    (data.verbs[v.v1] ||= { box: 0, seen: 0, ok: 0, due: todayStr(), last: '' });

  const verbState = v => data.verbs[v.v1] || { box: 0, seen: 0, ok: 0, due: todayStr() };

  /* ----- диалоги ----- */

  function fieldHTML(f) {
    const v = esc(f.val ?? '');
    let ctl;

    if (f.type === 'select') {
      ctl = `<select name="${f.k}">${f.opts.map(o => `
        <option value="${esc(o[0])}" ${String(o[0]) === String(f.val) ? 'selected' : ''}>
          ${esc(o[1])}
        </option>`).join('')}</select>`;
    } else if (f.type === 'textarea') {
      ctl = `<textarea name="${f.k}" rows="${f.rows || 3}" placeholder="${esc(f.ph || '')}">${v}</textarea>`;
    } else if (f.type === 'file') {
      ctl = `<input name="${f.k}" type="file" accept="${esc(f.accept || '')}">`;
    } else {
      ctl = `<input name="${f.k}" type="${f.type || 'text'}" value="${v}"
        placeholder="${esc(f.ph || '')}" ${f.type === 'number' ? 'step="any" min="0"' : ''}>`;
    }

    return `<label>${esc(f.label)}${ctl}${f.hint ? `<small class="mut">${f.hint}</small>` : ''}</label>`;
  }

  function openForm(title, fields, onOk, opts = {}) {
    const dlg = document.createElement('dialog');

    dlg.className = 'eng-dlg';

    dlg.innerHTML = `
      <h3 style="margin:0">${esc(title)}</h3>
      <div class="ff">${fields.map(fieldHTML).join('')}</div>
      <div class="row sp">
        <button class="btn" data-x>Отмена</button>
        <button class="btn pri" data-ok>${esc(opts.okText || 'Сохранить')}</button>
      </div>
    `;

    document.body.append(dlg);
    dlg.showModal();
    dlg.addEventListener('close', () => dlg.remove());

    const ok = () => {
      const v = {};

      fields.forEach(f => {
        const el = dlg.querySelector(`[name="${f.k}"]`);

        v[f.k] = f.type === 'file' ? el.files[0] : el.value;
      });

      if (onOk(v, dlg) === false) return;

      dlg.close();
    };

    dlg.querySelector('[data-x]').onclick = () => dlg.close();
    dlg.querySelector('[data-ok]').onclick = ok;

    dlg.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'file') {
        e.preventDefault();
        ok();
      }
    });

    opts.extra?.(dlg);

    const f = dlg.querySelector('input:not([type=file]),textarea');

    if (f && !f.value) f.focus();

    return dlg;
  }

  /* ----- словарь: добавление и форма ----- */

  function addWord(o) {
    const lg = lang();
    const key = o.w.trim().toLowerCase();
    const dup = data.words.find(w => w.lang === lg && w.w.toLowerCase() === key);

    if (dup) {
      toast('Это слово уже есть в словаре');
      return dup;
    }

    const c = normEnglish({
      langs: data.langs,
      words: [{
        ...o,
        topicId: o.topicId || '',
        lang: lg,
        type: o.type || (/\s/.test(o.w.trim()) ? 'phrase' : 'word'),
        box: 0,
        seen: 0,
        due: todayStr(),
        added: todayStr()
      }],
      seeded: { gram: true, res: true, texts: true }
    }).words[0];

    data.words.push(c);
    commit();

    return c;
  }

  function wordForm(x, pre = {}) {
    const src = x || pre;

    // Темы текущего языка для выбора («Без темы» — слово без темы)
    const topicOpts = [
      ['', 'Без темы'],
      ...data.topics
        .filter(t => t.lang === lang())
        .map(t => [t.id, `${t.icon || '📚'} ${t.title}`])
    ];

    const curTopic = topicOpts.some(o => o[0] === src.topicId)
      ? src.topicId
      : '';

    const dlg = openForm(
      x ? 'Изменить слово' : 'Новое слово или фраза',
      [
        {
          k: 'type',
          label: 'Тип',
          type: 'select',
          val: src.type || 'word',
          opts: [['word', 'Слово'], ['phrase', 'Фраза / выражение']]
        },
        { k: 'w', label: 'Слово или фраза', val: src.w || '' },
        { k: 'topicId', label: 'Тема', type: 'select', val: curTopic, opts: topicOpts },
        { k: 'ts', label: 'Транскрипция', val: src.ts || '', ph: '/ˈeksəmpl/' },
        { k: 'tr', label: 'Перевод', val: src.tr || '' },
        { k: 'pos', label: 'Часть речи (необязательно)', val: src.pos || '', ph: 'noun, verb…' },
        { k: 'ex', label: 'Пример или комментарий', type: 'textarea', val: src.ex || '' }
      ],
      (v, d) => {
        if (!v.w.trim()) return false;

        const o = {
          type: v.type,
          w: v.w.trim(),
          ts: v.ts.trim(),
          tr: v.tr.trim(),
          pos: v.pos.trim(),
          ex: v.ex.trim(),
          au: d.dataset.au || (x && x.w === v.w.trim() ? x.au : ''),
          topicId: topicOpts.some(o => o[0] === v.topicId)
            ? v.topicId
            : (x ? x.topicId : ''),
        };

        if (x) {
          Object.assign(x, o);
        } else {
          const before = data.words.length;

          addWord({ ...o, src: pre.src || '' });

          if (data.words.length > before) {
            bump('add', 1);

            if (pre.src) toast('Добавлено в словарь');
          }
        }

        commit();
        render();
      },
      {
        extra(d) {
          const wl = d.querySelector('[name=w]').closest('label');
          const b = document.createElement('button');

          b.type = 'button';
          b.className = 'btn eng-find';
          b.textContent = '🔍 Найти перевод';

          b.onclick = async () => {
            const w = d.querySelector('[name=w]').value.trim();

            if (!w) return;

            b.disabled = true;
            b.textContent = 'Ищу…';

            const r = await lookup(w, lang());

            b.disabled = false;
            b.textContent = '🔍 Найти перевод';

            if (!r.tr && !r.ts && !r.ex) {
              toast('Ничего не нашлось — заполни вручную');
              return;
            }

            // Перевод и транскрипция: сначала очищаем, затем записываем заново
            // (чтобы при повторном поиске не оставались данные прошлого слова).
            const put = (k, v) => {
              const el = d.querySelector(`[name=${k}]`);

              if (el) el.value = v || '';
            };

            // Остальные поля заполняем только если они пустые
            const fill = (k, v) => {
              const el = d.querySelector(`[name=${k}]`);

              if (v && el && !el.value) el.value = v;
            };

            put('ts', '');
            put('tr', '');

            put('ts', r.ts);
            put('tr', r.tr);
            fill('pos', r.pos);
            fill('ex', r.ex);

            if (r.au) d.dataset.au = r.au;
            else delete d.dataset.au;
          };

          wl.after(b);
        }
      }
    );

    return dlg;
  }

  /* ----- чтение (отдельный модуль) ----- */

  const reader = createReader({
    data,
    lang,
    L,
    commit,
    toast,
    bump,
    addWord,
    wordForm,
    openForm,
    confirm: confirmFn,
    rerender: () => render()
  });

  /* ======================= ВКЛАДКИ ======================= */

  /* ----- Обзор ----- */

  function homeHTML() {
    const lg = lang();
    const t = todayStr();
    const ws = wordsOf(lg);
    const plain = ws.filter(w => w.type !== 'phrase');
    const due = ws.filter(w => isDue(w, t)).length;
    const fresh = ws.filter(isNew).length;
    const learned = ws.filter(isKnown).length;
    const todayA = dayAct(t, lg);
    const goal = data.goal;
    const pct = Math.min(100, Math.round(todayA.rev / goal * 100));
    const acc = accuracy(lg);
    const st = streak();

    const days = [...Array(14)].map((_, i) => addDays(t, i - 13));
    const rv = days.map(d => dayAct(d, lg).rev + dayAct(d, lg).add);
    const mx = Math.max(1, ...rv);

    const dLearning = ws.filter(w => w.seen && w.box < LEARNED_BOX).length;

    const tot = Math.max(1, ws.length);

    const gr = data.gram.filter(g => g.lang === lg);
    const tx = data.texts.filter(x => x.lang === lg);

    const vDone = VERBS.filter(v => (data.verbs[v.v1]?.box || 0) >= LEARNED_BOX).length;

    const mins = [...Array(7)].map((_, i) => {
      const d = addDays(t, i - 6);

      return data.log
        .filter(l => l.lang === lg && l.date === d)
        .reduce((a, l) => a + l.min, 0);
    });

    const mmx = Math.max(1, ...mins);
    const logs = data.log
      .filter(l => l.lang === lg)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);

    return `
      <div class="eng-grid">
        <section class="card eng-today">
          <div class="row sp">
            <h2>Сегодня</h2>
            <span class="eng-streak" title="Дней подряд">🔥 ${st}</span>
          </div>

          <div class="eng-goal">
            <b>${todayA.rev}</b> / ${goal} повторений
            <button class="ib" data-a="goal" title="Изменить цель">✎</button>
          </div>

          <div class="eng-prog"><i style="width:${pct}%"></i></div>

          <div class="row eng-start">
            <button class="btn pri" data-a="study" data-k="words">
              Учить слова ${due + fresh ? `<span class="eng-badge">${due || fresh}</span>` : ''}
            </button>

            ${isEn() ? `<button class="btn" data-a="study" data-k="verbs">Глаголы</button>` : ''}

            <button class="btn" data-a="tab" data-t="read">Читать</button>
          </div>
        </section>

        <section class="card">
          <h2>Статистика · ${esc(L().flag)} ${esc(L().name)}</h2>

          <div class="eng-stats">
            <div><b>${plain.length}</b>слов</div>
            <div><b>${ws.length - plain.length}</b>фраз</div>
            <div><b>${learned}</b>выучено</div>
            <div><b>${due}</b>повторить</div>
            <div><b>${fresh}</b>новых</div>
            <div><b>${acc === null ? '—' : acc + '%'}</b>точность</div>
            ${isEn() ? `
              <div><b>${vDone}/${VERBS.length}</b>глаголов</div>
            ` : ''}
            <div><b>${gr.filter(g => g.status === 'done').length}/${gr.length}</b>тем</div>
            <div><b>${tx.filter(x => x.done).length}/${tx.length}</b>текстов</div>
          </div>

          <div class="eng-seg" title="Новые · Учу · Выучено">
            <i class="s0" style="width:${fresh / tot * 100}%"></i>
            <i class="s1" style="width:${dLearning / tot * 100}%"></i>
            <i class="s2" style="width:${learned / tot * 100}%"></i>
          </div>

          <div class="eng-legend mut">
            <span><i class="s0"></i>новые ${fresh}</span>
            <span><i class="s1"></i>учу ${dLearning}</span>
            <span><i class="s2"></i>выучено ${learned}</span>
          </div>
        </section>

        <section class="card">
          <h2>Активность за 14 дней</h2>

          <div class="eng-chart">
            ${days.map((d, i) => `
              <div class="eng-col" title="${d}: ${rv[i]}">
                <i style="height:${Math.round(rv[i] / mx * 100)}%"></i>
                <span>${+d.slice(8)}</span>
              </div>
            `).join('')}
          </div>

          <div class="mut">Повторения и новые слова по дням</div>
        </section>

        <section class="card">
          <h2>По языкам</h2>

          <div class="eng-tbl">
            <div class="eng-tr head">
              <span>Язык</span><span>Слов</span><span>Выучено</span><span>За 7 дн.</span>
            </div>

            ${data.langs.map(l => {
              const w = wordsOf(l.id);
              const r7 = [...Array(7)].reduce((a, _, i) => a + dayAct(addDays(t, -i), l.id).rev, 0);

              return `
                <button class="eng-tr ${l.id === lg ? 'on' : ''}" data-a="lang" data-id="${l.id}">
                  <span>${esc(l.flag)} ${esc(l.name)}</span>
                  <span>${w.length}</span>
                  <span>${w.filter(isKnown).length}</span>
                  <span>${r7}</span>
                </button>
              `;
            }).join('')}
          </div>

          ${data.langs.length > 1
            ? `<button class="btn eng-danger" data-a="lang-del">Удалить язык «${esc(L().name)}»</button>`
            : ''}
        </section>

        <section class="card eng-full">
          <div class="row sp">
            <h2>Занятия</h2>
            <button class="btn" data-a="log-add">+ Занятие</button>
          </div>

          <div class="eng-chart small">
            ${mins.map((m, i) => `
              <div class="eng-col" title="${m} мин">
                <i style="height:${Math.round(m / mmx * 100)}%"></i>
                <span>${+addDays(t, i - 6).slice(8)}</span>
              </div>
            `).join('')}
          </div>

          <div class="mut">Минут за 7 дней: <b>${mins.reduce((a, b) => a + b, 0)}</b></div>

          ${logs.length ? `
            <ul class="eng-log">
              ${logs.map(l => `
                <li>
                  <span><b>${l.min} мин</b> · ${l.date.split('-').reverse().join('.')}
                    ${l.what ? `<small class="mut"> — ${esc(l.what)}</small>` : ''}</span>
                  <span>
                    <button class="ib" data-a="log-edit" data-id="${l.id}">✎</button>
                    <button class="ib" data-a="log-del" data-id="${l.id}">🗑</button>
                  </span>
                </li>
              `).join('')}
            </ul>
          ` : ''}
        </section>
      </div>
    `;
  }

  /* ----- Словарь ----- */

  function filteredWords() {
    const t = todayStr();
    const q = UI.q.trim().toLowerCase();

    return wordsOf(lang()).filter(w => {
      if (UI.topicId && w.topicId !== UI.topicId) return false;
      if (UI.topicId === null && w.topicId) return false;

      const f = UI.flt;

      if (f === 'due' && !isDue(w, t)) return false;
      if (f === 'new' && !isNew(w)) return false;
      if (f === 'learning' && !(w.seen && w.box < LEARNED_BOX)) return false;
      if (f === 'known' && !isKnown(w)) return false;
      if (f === 'phrase' && w.type !== 'phrase') return false;

      return !q || (w.w + ' ' + w.tr + ' ' + w.ex).toLowerCase().includes(q);
    }).sort((a, b) => b.added.localeCompare(a.added) || a.w.localeCompare(b.w));
  }

  const boxDots = c =>
    `<span class="eng-box" title="${c.seen ? 'Уровень ' + c.box + ' из 6' : 'Новое'}">${
      [1, 2, 3, 4, 5, 6].map(i => `<i class="${c.seen && c.box >= i ? 'on' : ''}"></i>`).join('')
    }</span>`;

  const sayBtn = (text, au, cls = '') =>
    CAN_SPEAK || au
      ? `<button class="ib eng-say ${cls}" data-a="say" data-t="${esc(text)}" data-au="${esc(au || '')}" title="Произнести">🔊</button>`
      : '';

  function wordListHTML() {
    const l = filteredWords();
    const shown = l.slice(0, UI.limit);

    if (!l.length) {
      return `<div class="empty">${
        wordsOf(lang()).length
          ? 'Ничего не найдено'
          : 'Словарь пуст. Добавь первое слово или выдели слово во время чтения ✨'
      }</div>`;
    }

    return `
      <ul class="eng-wl">
        ${shown.map(w => `
          <li class="eng-w">
            <div class="eng-w-main">
              <div class="eng-w-h">
                <b>${esc(w.w)}</b>
                ${w.ts ? `<span class="eng-ts">${esc(w.ts)}</span>` : ''}
                ${sayBtn(w.w, w.au)}
                ${w.pos ? `<span class="eng-chip">${esc(w.pos)}</span>` : ''}
                ${w.type === 'phrase' ? '<span class="eng-chip">фраза</span>' : ''}
              </div>

              <div class="eng-w-tr">${esc(w.tr) || '<span class="mut">—</span>'}</div>
              ${w.ex ? `<div class="eng-w-ex mut">${esc(w.ex)}</div>` : ''}
            </div>

            <div class="eng-w-side">
              ${boxDots(w)}
              <span>
                <button class="ib" data-a="w-edit" data-id="${w.id}" title="Изменить">✎</button>
                <button class="ib" data-a="w-del" data-id="${w.id}" title="Удалить">🗑</button>
              </span>
            </div>
          </li>
        `).join('')}
      </ul>

      ${l.length > shown.length
        ? `<div class="eng-more"><button class="btn" data-a="more">Показать ещё (${l.length - shown.length})</button></div>`
        : ''}
    `;
  }

  const chips = (items, cur, a, k) => items.map(([v, t]) => `
    <button class="eng-chipb ${cur === v ? 'on' : ''}" data-a="${a}" ${k ? `data-k="${k}"` : ''} data-v="${v}">${t}</button>
  `).join('');

  function topicsHTML() {
    const topics = data.topics.filter(t => t.lang === lang());

    return `
      <div class="eng-bar">
        <button class="btn pri" data-a="topic-add">＋ Создать тему</button>
        <button class="btn" data-a="topic-all">Все слова</button>
      </div>

      ${topics.length ? `
        <div class="eng-topics">
          ${topics.map(t => {
            const ws = wordsOf(lang()).filter(w => w.topicId === t.id);
            const done = ws.filter(isKnown).length;
            const pct = ws.length ? Math.round(done / ws.length * 100) : 0;

            return `
              <article class="card eng-topic">
                <button class="eng-topic-open" data-a="topic-open" data-id="${t.id}">
                  <span class="eng-topic-icon">${esc(t.icon)}</span>
                  <b>${esc(t.title)}</b>
                  <small>${ws.length} слов · выучено ${done}</small>
                  <span class="eng-prog">
                    <i style="width:${pct}%"></i>
                  </span>
                </button>

                <div class="eng-topic-actions">
                  <button class="ib" data-a="topic-edit" data-id="${t.id}" title="Изменить">✎</button>
                  <button class="ib" data-a="topic-del" data-id="${t.id}" title="Удалить">🗑</button>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="empty">
          Тем пока нет. Создай первую тему, например «Путешествия» или «Еда» ✨
        </div>
      `}
    `;
  }

  function topicHeaderHTML() {
    const t = data.topics.find(x => x.id === UI.topicId);
    if (!t) {
      UI.topicId = '';
      return '';
    }

    const ws = wordsOf(lang()).filter(w => w.topicId === t.id);
    const done = ws.filter(isKnown).length;
    const pct = ws.length ? Math.round(done / ws.length * 100) : 0;

    return `
      <div class="eng-topic-head card">
        <button class="btn" data-a="topic-back">← Все темы</button>

        <div class="eng-topic-title">
          <span>${esc(t.icon)}</span>
          <div>
            <h2>${esc(t.title)}</h2>
            <small class="mut">${ws.length} слов · выучено ${done} (${pct}%)</small>
          </div>
        </div>

        <div class="eng-prog">
          <i style="width:${pct}%"></i>
        </div>

        <div class="eng-bar">
          <button class="btn" data-a="w-add">＋ Добавить слово</button>
          <button class="btn pri" data-a="study" data-k="words" data-topic="${t.id}">
            Учить тему
          </button>
          <button class="btn" data-a="topic-edit" data-id="${t.id}">✎</button>
        </div>
      </div>
    `;
  }

  function dictHTML() {
    if (UI.topicId === '') return topicsHTML();
    const t = todayStr();
    const ws = wordsOf(lang());
    const due = ws.filter(w => isDue(w, t)).length;
    const fresh = ws.filter(isNew).length;

    return `
      ${UI.topicId ? topicHeaderHTML() : `
        <div class="eng-bar">
          <button class="btn" data-a="topic-home">Темы</button>
          <span class="mut">Общий словарь</span>
        </div>
      `}

      <div class="eng-bar">
        <input id="engQ" class="eng-q" placeholder="🔍 Поиск по словарю" value="${esc(UI.q)}">
        <button class="btn" data-a="w-add">+ Слово</button>
        <button class="btn pri" data-a="study" data-k="words">
          Учить ${due + fresh ? `<span class="eng-badge">${due || fresh}</span>` : ''}
        </button>
      </div>

      <div class="eng-chips">
        ${chips([
          ['all', 'Все'], ['due', 'Повторить'], ['new', 'Новые'],
          ['learning', 'Учу'], ['known', 'Выучено'], ['phrase', 'Фразы']
        ], UI.flt, 'flt')}
      </div>

      <div class="eng-prefs">
        <span class="mut">Режим</span>
        ${chips([['cards', 'Карточки'], ['choice', 'Выбор'], ['type', 'Письмо']], data.pref.mode, 'pref', 'mode')}
        <span class="mut">Направление</span>
        ${chips([['fw', 'Слово → перевод'], ['rf', 'Перевод → слово'], ['mix', 'Вперемешку']], data.pref.dir, 'pref', 'dir')}
      </div>

      <div id="engList">${wordListHTML()}</div>
    `;
  }

  /* ----- Неправильные глаголы ----- */

  function verbsHTML() {
    const t = todayStr();
    const q = UI.vq.trim().toLowerCase();

    const l = VERBS.filter(v => {
      const s = verbState(v);

      if (UI.vflt === 'new' && s.seen) return false;
      if (UI.vflt === 'learning' && !(s.seen && s.box < LEARNED_BOX)) return false;
      if (UI.vflt === 'known' && !(s.seen && s.box >= LEARNED_BOX)) return false;

      return !q || (v.v1 + ' ' + v.v2 + ' ' + v.v3 + ' ' + v.tr).toLowerCase().includes(q);
    });

    const known = VERBS.filter(v => (data.verbs[v.v1]?.box || 0) >= LEARNED_BOX).length;
    const due = VERBS.filter(v => data.verbs[v.v1]?.seen && isDue(data.verbs[v.v1], t)).length;

    return `
      <div class="eng-bar">
        <input id="engVq" class="eng-q" placeholder="🔍 Найти глагол" value="${esc(UI.vq)}">
      </div>

      <div class="eng-bar">
        <button class="btn pri" data-a="study" data-k="verbs" data-m="cards">
          Карточки ${due ? `<span class="eng-badge">${due}</span>` : ''}
        </button>
        <button class="btn" data-a="study" data-k="verbs" data-m="type">Тест: впиши формы</button>
        <span class="mut">Выучено ${known} из ${VERBS.length}</span>
      </div>

      <div class="eng-prog"><i style="width:${known / VERBS.length * 100}%"></i></div>

      <div class="eng-chips">
        ${chips([['all', 'Все'], ['new', 'Новые'], ['learning', 'Учу'], ['known', 'Выучено']], UI.vflt, 'vflt')}
      </div>

      <div class="eng-vh">
        <span>Infinitive</span><span>Past Simple</span><span>Past Participle</span><span>Перевод</span>
      </div>

      <ul class="eng-vl">
        ${l.map(v => {
          const s = verbState(v);

          return `
            <li class="eng-v">
              <span class="v1"><b>${esc(v.v1)}</b></span>
              <span class="v2">${esc(v.v2)}</span>
              <span class="v3">${esc(v.v3)}</span>
              <span class="vt">${esc(v.tr)}</span>
              <span class="vs">
                ${boxDots(s)}
                ${CAN_SPEAK ? `<button class="ib" data-a="v-say" data-id="${esc(v.v1)}" title="Произнести три формы">🔊</button>` : ''}
              </span>
            </li>
          `;
        }).join('') || '<div class="empty">Ничего не найдено</div>'}
      </ul>
    `;
  }

  /* ----- Грамматика ----- */

  function gramHTML() {
    const lg = lang();
    const all = data.gram.filter(g => g.lang === lg);

    const l = all
      .filter(g => UI.gflt === 'all' || g.status === UI.gflt)
      .sort((a, b) => LEVELS.indexOf(a.level || 'Z') - LEVELS.indexOf(b.level || 'Z'));

    const done = all.filter(g => g.status === 'done').length;

    return `
      <div class="eng-bar">
        <button class="btn pri" data-a="g-add">+ Тема</button>
        <span class="mut">Выучено ${done} из ${all.length}</span>
      </div>

      <div class="eng-prog"><i style="width:${all.length ? done / all.length * 100 : 0}%"></i></div>

      <div class="eng-chips">
        ${chips([['all', 'Все'], ...GST], UI.gflt, 'gflt')}
      </div>

      ${l.length ? l.map(g => {
        const open = UI.gopen === g.id;
        const st = GST.find(s => s[0] === g.status);

        return `
          <article class="card eng-g ${g.status}">
            <div class="eng-g-h" data-a="g-open" data-id="${g.id}">
              <div>
                <b>${esc(g.title)}</b>
                ${g.level ? `<span class="eng-chip lv">${g.level}</span>` : ''}
              </div>

              <div class="row" style="gap:6px">
                <button class="eng-st ${g.status}" data-a="g-st" data-id="${g.id}" title="Сменить статус">${st[1]}</button>
                <span class="eng-arrow">${open ? '▴' : '▾'}</span>
              </div>
            </div>

            ${open ? `
              <div class="eng-g-b">
                ${g.text ? md(g.text) : '<p class="mut">Пока пусто — добавь правила и примеры (кнопка ✎).</p>'}

                <div class="row">
                  <button class="btn" data-a="g-edit" data-id="${g.id}">✎ Изменить</button>
                  <button class="btn" data-a="g-del" data-id="${g.id}">🗑 Удалить</button>
                </div>
              </div>
            ` : ''}
          </article>
        `;
      }).join('') : '<div class="empty">Тем пока нет. Добавь свою ✨</div>'}
    `;
  }

  /* ----- Ресурсы ----- */

  function resHTML() {
    const l = data.res.filter(r => r.lang === lang());
    const cats = [...new Set(l.map(r => r.cat))];

    return `
      <div class="eng-bar">
        <button class="btn pri" data-a="r-add">+ Ссылка</button>
        <span class="mut">Полезные сайты, словари и материалы</span>
      </div>

      ${cats.length ? cats.map(c => `
        <h3 class="eng-rc">${esc(c)}</h3>

        <div class="eng-res">
          ${l.filter(r => r.cat === c).map(r => {
            let host = '';

            try {
              host = new URL(r.url).hostname.replace(/^www\./, '');
            } catch (_) {}

            return `
              <div class="card eng-r">
                <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">
                  <b>${esc(r.title)}</b>
                  <small class="mut">${esc(host)}</small>
                  ${r.desc ? `<span>${esc(r.desc)}</span>` : ''}
                </a>

                <span class="eng-r-a">
                  <button class="ib" data-a="r-edit" data-id="${r.id}">✎</button>
                  <button class="ib" data-a="r-del" data-id="${r.id}">🗑</button>
                </span>
              </div>
            `;
          }).join('')}
        </div>
      `).join('') : '<div class="empty">Ссылок пока нет. Добавь свои любимые ресурсы ✨</div>'}
    `;
  }

  /* ======================= ЗАНЯТИЕ (КАРТОЧКИ) ======================= */

  const wordItem = w => ({ kind: 'word', ref: w, dir: 'fw', tries: 0 });
  const verbItem = v => ({ kind: 'verb', ref: v, dir: 'fw', tries: 0 });

  function startStudy(kind, mode, topicId = null) {
    const t = todayStr();
    const size = data.pref.size;
    let items = [];
    let train = false;

    if (kind === 'verbs') {
      const due = VERBS.filter(v => data.verbs[v.v1]?.seen && isDue(data.verbs[v.v1], t));
      const fresh = VERBS.filter(v => !data.verbs[v.v1]?.seen);

      items = [...due.slice(0, size), ...fresh.slice(0, Math.max(0, size - due.length))].slice(0, size);

      if (!items.length) {
        train = true;
        items = shuffle(VERBS).slice(0, size);
      }

      items = items.map(verbItem);
      mode = mode || data.pref.vmode;
    } else {
      const ws = wordsOf(lang()).filter(w =>
        topicId ? w.topicId === topicId : true
      );

      if (!ws.length) {
        toast('Сначала добавь слова в словарь');
        UI.tab = 'dict';
        render();
        return;
      }

      const due = ws.filter(w => isDue(w, t)).sort((a, b) => a.due.localeCompare(b.due));
      const fresh = shuffle(ws.filter(isNew));

      items = [...due.slice(0, size), ...fresh.slice(0, Math.max(0, size - due.length))].slice(0, size);

      if (!items.length) {
        train = true;
        items = shuffle(ws).slice(0, size);
      }

      items = items.map(wordItem);
      mode = data.pref.mode;

      if (mode === 'choice' && ws.length < 4) {
        toast('Для режима «Выбор» нужно хотя бы 4 слова — включаю карточки');
        mode = 'cards';
      }
    }

    items.forEach(it => {
      it.dir = data.pref.dir === 'mix'
        ? (Math.random() < 0.5 ? 'fw' : 'rf')
        : data.pref.dir;

      if (it.kind === 'verb') it.dir = 'fw';
    });

    UI.ses = {
      kind,
      mode,
      topicId,
      q: items,
      i: 0,
      ok: 0,
      bad: 0,
      n: items.length,
      train,
      flip: false,
      res: null,
      opts: null
    };

    UI.tab = kind === 'verbs' ? 'verbs' : 'dict';

    render();
    autoSay();
  }

  const cur = () => UI.ses && UI.ses.q[UI.ses.i];

  function autoSay() {
    const it = cur();

    if (!it || !data.pref.auto || !CAN_SPEAK) return;

    if (it.kind === 'verb') {
      play(it.ref.v1, L().tts);
    } else if (it.dir === 'fw') {
      play(it.ref.w, L().tts, it.ref.au);
    }
  }

  function parts(s) {
    return String(s || '')
      .split(/[,;/]|\bили\b/i)
      .map(x => x.replace(/\(.*?\)/g, '').trim().toLowerCase())
      .filter(Boolean);
  }

  const cleanForm = s => String(s || '').trim().toLowerCase().replace(/[.!?]+$/g, '').replace(/\s+/g, ' ');

  function applyGrade(q) {
    const s = UI.ses;
    const it = cur();

    if (!it || it.done) return;

    it.done = true;

    if (!s.train) {
      if (it.kind === 'verb') {
        gradeCard(verbCard(it.ref), q);
      } else {
        gradeCard(it.ref, q);
      }
    }

    bump('rev', 1, it.kind === 'verb' ? 'en' : it.ref.lang);

    if (q > 0) {
      s.ok++;
      bump('ok', 1, it.kind === 'verb' ? 'en' : it.ref.lang);
    } else {
      s.bad++;

      if (it.tries < 1) {
        s.q.push({ ...it, tries: it.tries + 1, done: false });
        s.n++;
      }
    }

    commit();
  }

  function next() {
    const s = UI.ses;

    s.i++;
    s.flip = false;
    s.res = null;
    s.opts = null;

    render();
    autoSay();
  }

  function exitStudy() {
    UI.ses = null;
    speechSynthesis?.cancel?.();
    render();
  }

  function faces(it) {
    const tts = L().tts;

    void tts;

    if (it.kind === 'verb') {
      const v = it.ref;

      return {
        front: `
          <div class="ec-big">${esc(v.v1)}</div>
          <div class="ec-sub">${esc(v.tr)}</div>
          ${sayBtn(v.v1, '')}
        `,
        back: `
          <div class="ec-vs">
            <div><small>Past Simple</small><b>${esc(v.v2)}</b></div>
            <div><small>Past Participle</small><b>${esc(v.v3)}</b></div>
          </div>
          ${CAN_SPEAK
            ? `<button class="ib eng-say" data-a="v-say" data-id="${esc(v.v1)}">🔊</button>`
            : ''}
        `
      };
    }

    const w = it.ref;
    const ts = w.ts ? `<div class="ec-ts">${esc(w.ts)}</div>` : '';
    const ex = w.ex ? `<div class="ec-ex">${esc(w.ex)}</div>` : '';

    return it.dir === 'fw'
      ? {
        front: `<div class="ec-big">${esc(w.w)}</div>${ts}${sayBtn(w.w, w.au)}`,
        back: `<div class="ec-big">${esc(w.tr) || '—'}</div>${ex}`
      }
      : {
        front: `<div class="ec-big">${esc(w.tr) || '—'}</div>`,
        back: `<div class="ec-big">${esc(w.w)}</div>${ts}${ex}${sayBtn(w.w, w.au)}`
      };
  }

  function sessionHTML() {
    const s = UI.ses;
    const it = cur();
    const head = `
      <div class="es-head">
        <button class="btn" data-a="exit">← Выйти</button>

        <div class="es-prog">
          <div class="eng-prog"><i style="width:${Math.min(100, s.i / s.n * 100)}%"></i></div>
          <small class="mut">${Math.min(s.i + 1, s.n)} / ${s.n}${s.train ? ' · тренировка' : ''}</small>
        </div>

        ${CAN_SPEAK
          ? `<button class="ib ${data.pref.auto ? 'on' : ''}" data-a="auto" title="Озвучивать автоматически">🔈</button>`
          : ''}
      </div>
    `;

    if (!it) {
      const tot = s.ok + s.bad;

      return `
        ${head}

        <div class="card es-sum">
          <div class="es-emoji">${s.bad === 0 ? '🎉' : '👏'}</div>
          <h2>Готово!</h2>

          <div class="eng-stats">
            <div><b>${s.ok}</b>верно</div>
            <div><b>${s.bad}</b>ошибок</div>
            <div><b>${tot ? Math.round(s.ok / tot * 100) : 0}%</b>точность</div>
          </div>

          <div class="row" style="justify-content:center">
            <button class="btn pri" data-a="again">Ещё раунд</button>
            <button class="btn" data-a="exit">Закрыть</button>
          </div>
        </div>
      `;
    }

    const f = faces(it);

    if (s.mode === 'cards') {
      return `
        ${head}

        <div class="ec-wrap">
          <div class="ec ${s.flip ? 'flip' : ''}" data-a="flip">
            <div class="ec-in">
              <div class="ec-face front">${f.front}<small class="mut ec-tip">нажми, чтобы перевернуть</small></div>
              <div class="ec-face back">${f.back}</div>
            </div>
          </div>
        </div>

        <div class="es-grade" ${s.flip ? '' : 'hidden'}>
          <button class="btn g0" data-a="grade" data-q="0">Не помню</button>
          <button class="btn g1" data-a="grade" data-q="1">Помню</button>
          <button class="btn g2" data-a="grade" data-q="2">Легко</button>
        </div>

        <div class="es-grade" ${s.flip ? 'hidden' : ''}>
          <button class="btn pri" data-a="flip">Показать ответ</button>
        </div>

        <div class="mut es-keys">Пробел — перевернуть · 1 / 2 / 3 — оценка</div>
      `;
    }

    if (s.mode === 'choice') {
      if (!s.opts) {
        const w = it.ref;
        const right = it.dir === 'fw' ? w.tr : w.w;

        const pool = shuffle(
          wordsOf(w.lang)
            .filter(x => x !== w && (!s.topicId || x.topicId === s.topicId) && (it.dir === 'fw' ? x.tr : x.w))
            .map(x => (it.dir === 'fw' ? x.tr : x.w))
            .filter((x, i, a) => x !== right && a.indexOf(x) === i)
        ).slice(0, 3);

        s.opts = shuffle([right, ...pool]);
        s.right = right;
      }

      return `
        ${head}

        <div class="card es-q">
          ${f.front}
        </div>

        <div class="es-opts">
          ${s.opts.map((o, i) => `
            <button class="btn es-opt ${s.res ? (o === s.right ? 'right' : (s.res.pick === i ? 'wrong' : '')) : ''}"
              data-a="opt" data-i="${i}" ${s.res ? 'disabled' : ''}>${esc(o)}</button>
          `).join('')}
        </div>

        ${s.res ? `<div class="es-next"><button class="btn pri" data-a="next">Дальше →</button></div>` : ''}
      `;
    }

    // письмо
    const verb = it.kind === 'verb';

    return `
      ${head}

      <div class="card es-q">
        ${f.front}
      </div>

      <div class="es-type">
        ${verb ? `
          <label>Past Simple <input id="esA1" autocomplete="off" autocapitalize="off" ${s.res ? 'disabled' : ''}></label>
          <label>Past Participle <input id="esA2" autocomplete="off" autocapitalize="off" ${s.res ? 'disabled' : ''}></label>
        ` : `
          <label>${it.dir === 'fw' ? 'Перевод' : 'Слово'}
            <input id="esA1" autocomplete="off" autocapitalize="off" ${s.res ? 'disabled' : ''}></label>
        `}
      </div>

      ${s.res ? `
        <div class="es-res ${s.res.ok ? 'ok' : 'bad'}">
          ${s.res.ok ? 'Верно! ✓' : 'Правильный ответ:'}
          ${s.res.ok ? '' : `<b>${esc(s.res.answer)}</b>`}
        </div>

        <div class="es-next"><button class="btn pri" data-a="next">Дальше →</button></div>
      ` : `
        <div class="es-next"><button class="btn pri" data-a="check">Проверить</button></div>
      `}
    `;
  }

  function checkTyped() {
    const s = UI.ses;
    const it = cur();

    if (!it || s.res) return;

    const a1 = (host.querySelector('#esA1')?.value || '').trim();
    const a2 = (host.querySelector('#esA2')?.value || '').trim();

    if (!a1 && !a2) return;

    let ok;
    let answer;

    if (it.kind === 'verb') {
      const alts = x => x.split('/').map(cleanForm);

      ok = alts(it.ref.v2).includes(cleanForm(a1)) && alts(it.ref.v3).includes(cleanForm(a2));
      answer = `${it.ref.v2} · ${it.ref.v3}`;
    } else if (it.dir === 'fw') {
      const want = parts(it.ref.tr);

      ok = want.includes(a1.toLowerCase()) || cleanForm(it.ref.tr) === cleanForm(a1);
      answer = it.ref.tr;
    } else {
      ok = cleanForm(it.ref.w) === cleanForm(a1);
      answer = it.ref.w;
    }

    s.res = { ok, answer };

    applyGrade(ok ? 1 : 0);

    render();

    if (CAN_SPEAK && data.pref.auto && it.kind === 'word') play(it.ref.w, L().tts, it.ref.au);
  }

  /* ======================= ОТРИСОВКА ======================= */

  function langBar() {
    return `
      <div class="eng-langs">
        ${data.langs.map(l => `
          <button class="eng-lang ${l.id === lang() ? 'on' : ''}" data-a="lang" data-id="${l.id}">
            ${esc(l.flag)} ${esc(l.name)}
          </button>
        `).join('')}

        <button class="eng-lang add" data-a="lang-add" title="Добавить язык">＋</button>
      </div>
    `;
  }

  function tabsBar() {
    return `
      <div class="eng-tabs" role="tablist">
        ${TABS.filter(t => t[0] !== 'verbs' || isEn()).map(([k, t]) => `
          <button class="eng-tab ${UI.tab === k ? 'on' : ''}" data-a="tab" data-t="${k}">
            ${t}
          </button>
        `).join('')}
      </div>
    `;
  }

  function bodyHTML() {
    switch (UI.tab) {
      case 'dict': return dictHTML();
      case 'verbs': return verbsHTML();
      case 'gram': return gramHTML();
      case 'read': return reader.html();
      case 'res': return resHTML();
      default: return homeHTML();
    }
  }

  function render() {
    reader.attach(host);

    if (UI.ses) {
      host.innerHTML = `<div class="eng eng-ses">${sessionHTML()}</div>`;

      const inp = host.querySelector('#esA1');

      if (inp && !UI.ses.res) inp.focus();

      return;
    }

    host.innerHTML = `
      <div class="eng">
        ${langBar()}
        ${tabsBar()}
        <div class="eng-body">${bodyHTML()}</div>
      </div>
    `;
  }

  /* ======================= СОБЫТИЯ ======================= */

  function topicForm(topic) {
    const emojis = [
      '📚', '✈️', '🌍', '🏖️', '🏙️',
      '🚗', '🚀', '🚆', '🏠', '🏫',
      '🎓', '💬', '🗣️', '✍️', '📝',
      '🎨', '🎵', '🎮', '⚽', '🏆',
      '🐶', '🐱', '🦊', '🐼', '🦁',
      '🍎', '🍕', '🍓', '🍔', '☕',
      '🌸', '🌴', '🌈', '⭐', '🔥',
      '❤️', '💎', '🎯', '💡', '🎁'
    ];
    openForm(
      topic ? 'Изменить тему словаря' : 'Новая тема словаря',
      [
        {
          k: 'title',
          label: 'Название темы',
          val: topic?.title || '',
          ph: 'Например, Путешествия'
        },
        {
          k: 'icon',
          label: 'Значок',
          val: topic?.icon || '📚',
          type: 'select',
          opts: emojis.map(emoji => [emoji, emoji])
        }
      ],
      v => {
        if (!v.title.trim()) {
          toast('Укажи название темы');
          return false;
        }

        if (topic) {
          topic.title = v.title.trim();
          topic.icon = v.icon.trim() || '📚';
        } else {
          const t = {
            id: uid(),
            lang: lang(),
            title: v.title.trim(),
            icon: v.icon.trim() || '📚'
          };

          data.topics.push(t);
          UI.topicId = t.id;
        }

        commit();
        render();
      }
    );
  }

  function gramForm(g) {
    openForm(
      g ? 'Изменить тему' : 'Новая грамматическая тема',
      [
        { k: 'title', label: 'Тема', val: g?.title || '' },
        {
          k: 'level',
          label: 'Уровень',
          type: 'select',
          val: g?.level || '',
          opts: LEVELS.map(l => [l, l || 'Не указан'])
        },
        {
          k: 'status',
          label: 'Статус',
          type: 'select',
          val: g?.status || 'new',
          opts: GST
        },
        {
          k: 'text',
          label: 'Правила и примеры',
          type: 'textarea',
          rows: 10,
          val: g?.text || '',
          hint: '# Заголовок · - список · &gt; пример · **жирный** · *курсив* · | таблица | через | палки |'
        }
      ],
      v => {
        if (!v.title.trim()) return false;

        const o = {
          title: v.title.trim(),
          level: v.level,
          status: v.status,
          text: v.text.trim()
        };

        if (g) {
          Object.assign(g, o);
        } else {
          const n = { id: uid(), lang: lang(), seed: '', ...o };

          data.gram.push(n);
          UI.gopen = n.id;
        }

        commit();
        render();
      }
    );
  }

  const normUrl = u => {
    u = String(u || '').trim();

    if (!u) return '';

    u = /^https?:\/\//i.test(u) ? u : 'https://' + u;

    try {
      return new URL(u).href;
    } catch (_) {
      return '';
    }
  };

  function resForm(r) {
    openForm(
      r ? 'Изменить ссылку' : 'Новая ссылка',
      [
        { k: 'title', label: 'Название', val: r?.title || '' },
        { k: 'url', label: 'Адрес', val: r?.url || '', ph: 'https://…' },
        {
          k: 'cat',
          label: 'Категория',
          type: 'select',
          val: r?.cat || 'Другое',
          opts: RES_CATS.map(c => [c, c])
        },
        { k: 'desc', label: 'Описание (необязательно)', val: r?.desc || '' }
      ],
      v => {
        const href = normUrl(v.url);

        if (!v.title.trim() || !href) {
          toast('Укажи название и корректный адрес');
          return false;
        }

        const o = {
          title: v.title.trim(),
          url: href,
          cat: v.cat,
          desc: v.desc.trim()
        };

        if (r) {
          Object.assign(r, o);
        } else {
          data.res.push({ id: uid(), lang: lang(), ...o });
        }

        commit();
        render();
      }
    );
  }

  function logForm(x) {
    openForm(
      x ? 'Изменить занятие' : 'Новое занятие',
      [
        { k: 'date', label: 'Дата', type: 'date', val: x?.date || todayStr() },
        { k: 'min', label: 'Продолжительность, мин', type: 'number', val: x?.min || '' },
        { k: 'what', label: 'Что изучала', type: 'textarea', val: x?.what || '' }
      ],
      v => {
        const m = Math.round(parseFloat(v.min));

        if (!v.date || !(m > 0)) return false;

        const o = { date: v.date, min: m, what: v.what.trim() };

        if (x) {
          Object.assign(x, o);
        } else {
          data.log.push({ id: uid(), lang: lang(), ...o });
        }

        commit();
        render();
      }
    );
  }

  function langForm() {
    const free = LANG_PRESETS.filter(p => !data.langs.some(l => l.id === p.id));

    openForm(
      'Добавить язык',
      [
        {
          k: 'preset',
          label: 'Язык',
          type: 'select',
          val: free[0]?.id || 'custom',
          opts: [...free.map(p => [p.id, `${p.flag} ${p.name}`]), ['custom', '✏️ Другой язык…']]
        },
        { k: 'name', label: 'Свой язык: название', val: '', ph: 'Арабский' },
        { k: 'code', label: 'Свой язык: код (2 буквы)', val: '', ph: 'ar', hint: 'Нужен для озвучки и поиска перевода' },
        { k: 'flag', label: 'Свой язык: флаг или значок', val: '', ph: '🇸🇦' }
      ],
      v => {
        let l;

        if (v.preset !== 'custom') {
          l = { ...LANG_PRESETS.find(p => p.id === v.preset) };
        } else {
          const code = v.code.trim().toLowerCase();

          if (!v.name.trim() || !/^[a-z]{2,3}$/.test(code)) {
            toast('Для своего языка укажи название и код из латинских букв');
            return false;
          }

          if (data.langs.some(x => x.id === code)) {
            toast('Такой язык уже есть');
            return false;
          }

          l = { id: code, name: v.name.trim(), flag: v.flag.trim() || '🌐', tts: code };
        }

        data.langs.push(l);
        data.lang = l.id;
        UI.tab = 'home';

        commit();
        render();
      }
    );
  }

  async function click(e) {
    // тап по слову в читалке
    if (UI.tab === 'read' && reader.isOpen() && !e.target.closest('[data-a]')) {
      if (reader.tapWord(e)) return;
    }

    const b = e.target.closest('[data-a]');

    if (!b || !host.contains(b)) return;

    const a = b.dataset.a;
    const id = b.dataset.id;

    if (a.startsWith('rd-')) {
      reader.click(e, a, b);
      return;
    }

    switch (a) {
      /* общее */
      case 'tab':
        UI.tab = b.dataset.t;
        reader.reset();
        render();
        window.scrollTo({ top: 0 });
        break;

      case 'lang':
        data.lang = id;
        reader.reset();
        if (id !== 'en' && UI.tab === 'verbs') UI.tab = 'home';
        UI.limit = 60;
        commit();
        render();
        break;

      case 'lang-add':
        langForm();
        break;

      case 'lang-del':
        if (await confirmFn(
          `Удалить язык «${L().name}» вместе со словами, темами, ссылками и текстами?`
        )) {
          const lg = lang();

          data.langs = data.langs.filter(l => l.id !== lg);
          ['words', 'gram', 'res', 'texts', 'log'].forEach(k => {
            data[k] = data[k].filter(x => x.lang !== lg);
          });
          delete data.known[lg];

          data.lang = data.langs[0].id;
          commit();
          render();
        }
        break;

      case 'goal':
        openForm('Цель на день', [
          { k: 'g', label: 'Сколько повторений в день', type: 'number', val: data.goal }
        ], v => {
          const n = Math.round(parseFloat(v.g));

          if (!(n >= 1)) return false;

          data.goal = Math.min(500, n);
          commit();
          render();
        });
        break;

      case 'log-add':
        logForm();
        break;

      case 'log-edit':
        logForm(data.log.find(x => x.id === id));
        break;

      case 'log-del': {
        const x = data.log.find(l => l.id === id);

        if (x && await confirmFn('Удалить запись о занятии?')) {
          data.log = data.log.filter(l => l !== x);
          commit();
          render();
        }
        break;
      }

      /* словарь */

      case 'topic-add':
        topicForm();
        break;

      case 'topic-edit':
        topicForm(data.topics.find(t => t.id === id));
        break;

      case 'topic-open':
        UI.topicId = id;
        UI.q = '';
        UI.flt = 'all';
        UI.limit = 60;
        render();
        break;

      case 'topic-back':
      case 'topic-home':
        UI.topicId = '';
        UI.q = '';
        UI.flt = 'all';
        render();
        break;

      case 'topic-all':
        UI.topicId = null;
        UI.q = '';
        UI.flt = 'all';
        UI.limit = 60;
        render();
        break;

      case 'topic-del': {
        const t = data.topics.find(x => x.id === id);

        if (t && await confirmFn(
          `Удалить тему «${t.title}»? Слова останутся в общем словаре.`
        )) {
          data.words.forEach(w => {
            if (w.topicId === t.id) w.topicId = '';
          });

          data.topics = data.topics.filter(x => x !== t);
          UI.topicId = '';
          commit();
          render();
        }
        break;
      }
      case 'w-add':
        wordForm(null, {
          topicId: UI.topicId || ''
        });
        break;

      case 'w-edit':
        wordForm(data.words.find(w => w.id === id));
        break;

      case 'w-del': {
        const w = data.words.find(x => x.id === id);

        if (w && await confirmFn(`Удалить «${w.w}» из словаря?`)) {
          data.words = data.words.filter(x => x !== w);
          commit();
          render();
        }
        break;
      }

      case 'say': {
        e.stopPropagation();
        play(b.dataset.t, L().tts, b.dataset.au);
        break;
      }

      case 'v-say': {
        const v = VERBS.find(x => x.v1 === id);

        if (v) {
          const f = s => s.split(' / ')[0];

          play(`${v.v1}, ${f(v.v2)}, ${f(v.v3)}`, 'en-GB');
        }
        break;
      }

      case 'more':
        UI.limit += 60;
        host.querySelector('#engList').innerHTML = wordListHTML();
        break;

      case 'flt':
        UI.flt = b.dataset.v;
        UI.limit = 60;
        render();
        break;

      case 'vflt':
        UI.vflt = b.dataset.v;
        render();
        break;

      case 'gflt':
        UI.gflt = b.dataset.v;
        render();
        break;

      case 'pref':
        data.pref[b.dataset.k] = b.dataset.v;
        commit();
        render();
        break;

      /* занятие */

      case 'study': {
        const kind = b.dataset.k || 'words';
        const mode = b.dataset.m || undefined;

        // Если нажали «Учить тему», передаём ID конкретной темы.
        // Если нажали обычную кнопку «Учить», изучаем весь словарь.
        const topicId = b.dataset.topic || null;

        startStudy(kind, mode, topicId);
        break;
      }

      case 'flip': {
        const s = UI.ses;

        if (!s || s.mode !== 'cards') break;

        s.flip = !s.flip;

        host.querySelector('.ec')?.classList.toggle('flip', s.flip);

        host.querySelectorAll('.es-grade').forEach((el, i) => {
          el.hidden = i === 0 ? !s.flip : s.flip;
        });
        break;
      }

      case 'grade':
        applyGrade(+b.dataset.q);
        next();
        break;

      case 'opt': {
        const s = UI.ses;

        if (!s || s.res) break;

        const pick = +b.dataset.i;
        const ok = s.opts[pick] === s.right;

        s.res = { ok, pick };

        applyGrade(ok ? 1 : 0);
        render();
        break;
      }

      case 'check':
        checkTyped();
        break;

      case 'next':
        next();
        break;

      case 'exit':
        exitStudy();
        break;

      case 'again':
        startStudy(
          UI.ses.kind,
          UI.ses.kind === 'verbs' ? UI.ses.mode : undefined,
          UI.ses.topicId
        );
        break;

      case 'auto':
        data.pref.auto = !data.pref.auto;
        b.classList.toggle('on', data.pref.auto);
        commit();
        break;

      /* грамматика */
      case 'g-add':
        gramForm();
        break;

      case 'g-edit':
        gramForm(data.gram.find(g => g.id === id));
        break;

      case 'g-del': {
        const g = data.gram.find(x => x.id === id);

        if (g && await confirmFn(`Удалить тему «${g.title}»?`)) {
          data.gram = data.gram.filter(x => x !== g);
          commit();
          render();
        }
        break;
      }

      case 'g-open':
        if (e.target.closest('.eng-st')) break;

        UI.gopen = UI.gopen === id ? '' : id;
        render();
        break;

      case 'g-st': {
        const g = data.gram.find(x => x.id === id);

        if (!g) break;

        const i = GST.findIndex(s => s[0] === g.status);

        g.status = GST[(i + 1) % GST.length][0];

        commit();
        render();
        break;
      }

      /* ресурсы */
      case 'r-add':
        resForm();
        break;

      case 'r-edit':
        resForm(data.res.find(r => r.id === id));
        break;

      case 'r-del': {
        const r = data.res.find(x => x.id === id);

        if (r && await confirmFn(`Удалить ссылку «${r.title}»?`)) {
          data.res = data.res.filter(x => x !== r);
          commit();
          render();
        }
        break;
      }
    }
  }

  host.addEventListener('click', click);

  host.addEventListener('input', e => {
    if (e.target.id === 'engQ') {
      UI.q = e.target.value;
      UI.limit = 60;
      host.querySelector('#engList').innerHTML = wordListHTML();
    }

    if (e.target.id === 'engVq') {
      UI.vq = e.target.value;

      const pos = e.target.selectionStart;

      render();

      const n = host.querySelector('#engVq');

      n.focus();
      n.setSelectionRange(pos, pos);
    }
  });

  /* Клавиатура на занятии */
  const onKey = e => {
    if (!host.isConnected) {
      document.removeEventListener('keydown', onKey);
      return;
    }

    const s = UI.ses;

    if (!s || e.target.closest('dialog')) return;

    const typing = e.target.tagName === 'INPUT';

    if (e.key === 'Escape') {
      exitStudy();
      return;
    }

    if (!cur()) return;

    if (s.mode === 'cards' && !typing) {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        click({ target: host.querySelector('[data-a=flip]'), stopPropagation() {} });
      } else if (s.flip && '123'.includes(e.key) && e.key) {
        applyGrade(+e.key - 1);
        next();
      }
    } else if (s.mode === 'type' && e.key === 'Enter') {
      e.preventDefault();

      if (s.res) next();
      else checkTyped();
    } else if (s.mode === 'choice' && s.res && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      next();
    }
  };

  document.addEventListener('keydown', onKey);
  cleanups.push(() => document.removeEventListener('keydown', onKey));

  const onSel = () => {
    if (!host.isConnected) {
      document.removeEventListener('selectionchange', onSel);
      return;
    }

    if (UI.tab === 'read' && reader.isOpen()) reader.selectionChanged();
  };

  document.addEventListener('selectionchange', onSel);
  cleanups.push(() => document.removeEventListener('selectionchange', onSel));

  render();

  return {
    destroy() {
      cleanups.forEach(f => f());
      cleanups = [];
      host.innerHTML = '';
    }
  };
}

export { countWords };