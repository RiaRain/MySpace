/* ===== Английский: чтение с интерактивом =====
 *
 * Тап по слову — карточка с переводом и транскрипцией, кнопка
 * «В словарь». Выделенная фраза тоже добавляется в словарь.
 * Слова из словаря подсвечиваются: жёлтым — учу, зелёным — выучено.
 */

import {
  esc, uid, todayStr, play, speak, lookup, CAN_SPEAK,
  WORD_RE, normWord, isKnown
} from './english-tools.js';

const PAGE_WORDS = 170;

/* Делим текст на страницы по абзацам (~170 слов) */
export function paginate(body) {
  const paras = String(body || '')
    .split(/\n+/)
    .map(p => p.trim())
    .filter(Boolean);

  const pages = [];
  let cur = [];
  let n = 0;

  for (const p of paras) {
    const c = (p.match(WORD_RE) || []).length;

    if (cur.length && n + c > PAGE_WORDS) {
      pages.push(cur);
      cur = [];
      n = 0;
    }

    cur.push(p);
    n += c;
  }

  if (cur.length) pages.push(cur);

  return pages.length ? pages : [[]];
}

export const countWords = body =>
  (String(body || '').match(WORD_RE) || []).length;

/* Предложение, в котором стоит слово (для примера в словаре) */
function sentenceAround(text, word) {
  const i = text.toLowerCase().indexOf(word.toLowerCase());

  if (i < 0) return '';

  const a = Math.max(
    text.lastIndexOf('. ', i),
    text.lastIndexOf('! ', i),
    text.lastIndexOf('? ', i),
    text.lastIndexOf('\n', i)
  );

  const ends = ['. ', '! ', '? ', '\n']
    .map(x => text.indexOf(x, i))
    .filter(x => x >= 0);

  const b = ends.length ? Math.min(...ends) + 1 : text.length;

  return text.slice(a < 0 ? 0 : a + 1, b).trim().slice(0, 220);
}

export function createReader(env) {
  const { data } = env;

  // Стили маркеров озвучки и выбора темы (можно перенести в .styl)
  if (typeof document !== 'undefined' && !document.getElementById('er-tts-css')) {
    const st = document.createElement('style');

    st.id = 'er-tts-css';

    st.textContent = `
      .er-text .rw-snt {
        background: rgba(99, 102, 241, .20);
        border-radius: 4px;
      }

      .er-text .rw.rw-say {
        background: #6366f1 !important;
        color: #fff !important;
        border-radius: 4px;
        box-shadow: 0 0 0 3px #6366f1;
      }

      .er-sh-in select {
        width: 100%;
        padding: 8px 10px;
        border: 1px solid var(--ln);
        border-radius: 12px;
        background: var(--card);
        color: inherit;
        font: inherit;
      }
    `;

    document.head.append(st);
  }

  let openId = null;
  let sheetWord = null;
  let selText = '';
  let selTimer = 0;
  let host = null;
  let pageCache = { id: '', len: -1, pages: [] };
  let lastTopic = ''; // последняя выбранная тема — подставляется по умолчанию

  const texts = () => data.texts.filter(t => t.lang === env.lang());
  const getText = id => data.texts.find(t => t.id === id);

  const pagesOf = t => {
    if (pageCache.id !== t.id || pageCache.len !== t.body.length) {
      pageCache = { id: t.id, len: t.body.length, pages: paginate(t.body) };
    }

    return pageCache.pages;
  };

  /* ----- список текстов ----- */

  function list() {
    const l = texts();

    return `
      <div class="eng-bar">
        <button class="btn pri" data-a="rd-add">+ Текст</button>
        <span class="mut">
          Вставь текст из книги, статьи или субтитров — и читай, добавляя слова в словарь
        </span>
      </div>

      ${l.length ? `
        <div class="er-list">
          ${l.map(t => {
            const pg = pagesOf(t).length;
            const at = Math.min(t.page || 0, pg - 1);
            const pct = t.done ? 100 : Math.round(at / pg * 100);

            return `
              <div class="er-card ${t.done ? 'done' : ''}">
                <div class="er-top">
                  <b>${esc(t.title)}</b>
                  ${t.done ? '<span class="eng-chip ok">прочитано</span>' : ''}
                </div>

                <div class="mut">
                  ${esc(t.author || '')}
                  ${t.author ? ' · ' : ''}${countWords(t.body)} слов · ${pg} стр.
                </div>

                <div class="eng-prog"><i style="width:${pct}%"></i></div>

                <div class="row sp">
                  <button class="btn pri" data-a="rd-open" data-id="${t.id}">
                    ${at > 0 && !t.done ? 'Продолжить' : 'Читать'}
                  </button>

                  <span>
                    <button class="ib" data-a="rd-edit" data-id="${t.id}" title="Изменить">✎</button>
                    <button class="ib" data-a="rd-del" data-id="${t.id}" title="Удалить">🗑</button>
                  </span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="empty">Текстов пока нет. Добавь первый ✨</div>
      `}
    `;
  }

  /* ----- чтение ----- */

  const dictMap = () => {
    const m = new Map();

    data.words.forEach(w => {
      if (w.lang === env.lang() && w.type !== 'phrase') {
        m.set(normWord(w.w), w);
      }
    });

    return m;
  };

  function pageHTML(t) {
    const pages = pagesOf(t);
    const at = Math.min(t.page || 0, pages.length - 1);
    const dict = dictMap();
    const ign = data.known[env.lang()] || {};
    const hl = data.pref.hl;

    return pages[at].map(p => {
      let out = '';
      let last = 0;

      for (const m of p.matchAll(WORD_RE)) {
        const k = normWord(m[0]);
        const c = dict.get(k);

        const cls = c
          ? (isKnown(c) ? 'rw-k' : 'rw-l')
          : ign[k] ? '' : (hl && k.length > 2 ? 'rw-n' : '');

        out += esc(p.slice(last, m.index));
        out += `<span class="rw ${cls}" data-w="${esc(k)}">${esc(m[0])}</span>`;
        last = m.index + m[0].length;
      }

      return `<p>${out + esc(p.slice(last))}</p>`;
    }).join('');
  }

  function view() {
    const t = getText(openId);

    sheetWord = null;

    if (!t) {
      openId = null;

      return list();
    }

    const pages = pagesOf(t);
    const at = Math.min(t.page || 0, pages.length - 1);
    const last = at === pages.length - 1;
    const ttsHide = ttsOn() ? '' : 'display:none';

    return `
      <div class="er-head">
        <button class="btn" data-a="rd-close">← К текстам</button>

        <div class="er-tools">
          <button class="ib" data-a="rd-fs" data-d="-1" title="Меньше">A−</button>
          <button class="ib" data-a="rd-fs" data-d="1" title="Больше">A+</button>

          <button class="ib ${data.pref.hl ? 'on' : ''}" data-a="rd-hl"
            title="Подсвечивать незнакомые слова">🔆</button>

          ${CAN_SPEAK ? `
            <button class="ib" data-a="rd-say" title="Прослушать страницу">🔊</button>

            <button class="ib" data-a="rd-pause" data-tts title="Пауза"
              style="${ttsHide}">${tts.state === 'pause' ? '▶' : '⏸'}</button>

            <button class="ib" data-a="rd-stop" data-tts title="Остановить"
              style="${ttsHide}">⏹</button>
          ` : ''}
        </div>
      </div>

      <h2 class="er-title">${esc(t.title)}</h2>

      <div class="eng-prog"><i style="width:${Math.round((at + 1) / pages.length * 100)}%"></i></div>

      <article class="er-text" style="font-size:${data.pref.fs}px">
        ${pageHTML(t)}
      </article>

      <div class="er-nav">
        <button class="btn" data-a="rd-prev" ${at === 0 ? 'disabled' : ''}>←</button>
        <span class="mut">Стр. ${at + 1} из ${pages.length}</span>

        ${last
          ? `<button class="btn pri" data-a="rd-finish">${t.done ? 'Прочитано ✓' : 'Закончить ✓'}</button>`
          : '<button class="btn pri" data-a="rd-next">→</button>'}
      </div>

      <div class="mut er-hint">
        Нажми на слово, чтобы увидеть перевод. Выдели несколько слов — получится фраза.
      </div>

      <div class="er-sel" hidden></div>
      <div class="er-sheet" hidden></div>
    `;
  }

  /* ----- карточка слова ----- */

  function sheetEl() {
    return host && host.querySelector('.er-sheet');
  }

  function closeSheet() {
    const s = sheetEl();

    sheetWord = null;

    if (s) {
      s.hidden = true;
      s.innerHTML = '';
    }

    host?.querySelectorAll('.rw.cur').forEach(e => e.classList.remove('cur'));
  }

  /* ----- озвучка с паузой и продолжением с того же места ----- */

  // Текст читается по предложениям; позиция запоминается (по границам слов),
  // поэтому «Продолжить» работает и там, где встроенная пауза браузера не работает.
  const tts = { q: [], i: 0, off: 0, pos: 0, state: 'idle', gen: 0, u: null, map: null };

  const ttsOn = () => tts.state !== 'idle';

  function ttsSplit(txt) {
    const parts = String(txt || '').replace(/\s+/g, ' ').trim()
      .match(/[^.!?…]+[.!?…]*["'»)\]]*\s*/g) || [];

    const out = [];

    parts.forEach(p => {
      p = p.trim();

      // очень длинные предложения дробим, иначе браузер может оборвать озвучку
      while (p.length > 200) {
        let k = p.lastIndexOf(' ', 180);

        if (k < 60) k = 180;

        out.push(p.slice(0, k).trim());
        p = p.slice(k).trim();
      }

      if (p) out.push(p);
    });

    return out;
  }

  function ttsSync() {
    const on = ttsOn();
    const paused = tts.state === 'pause';

    host?.querySelectorAll('[data-tts]').forEach(el => {
      el.style.display = on ? '' : 'none';
    });

    const pb = host?.querySelector('[data-a="rd-pause"]');

    if (pb) {
      pb.textContent = paused ? '▶' : '⏸';
      pb.title = paused ? 'Продолжить' : 'Пауза';
    }
  }

  // Карта «предложение → слова страницы» для подсветки читаемого места
  function ttsMap(chunks) {
    const base = [];
    const starts = [];
    let n = 0;

    chunks.forEach(c => {
      const st = [...c.matchAll(WORD_RE)].map(m => m.index);

      base.push(n);
      starts.push(st);
      n += st.length;
    });

    return { base, starts, total: n };
  }

  function ttsClear() {
    host?.querySelectorAll('.rw-snt, .rw-say').forEach(e => {
      e.classList.remove('rw-snt', 'rw-say');
    });
  }

  // k — номер предложения, abs — позиция символа в нём
  function ttsMark(k, abs) {
    const m = tts.map;
    const art = host?.querySelector('.er-text');

    if (!m || !art) return;

    const spans = art.querySelectorAll('.rw');

    // страница изменилась / слова не совпали — не подсвечиваем неверно
    if (spans.length !== m.total) return;

    ttsClear();

    const st = m.starts[k];

    if (!st || !st.length) return;

    for (let j = 0; j < st.length; j++) spans[m.base[k] + j].classList.add('rw-snt');

    let w = 0;

    while (w + 1 < st.length && st[w + 1] <= abs) w++;

    const el = spans[m.base[k] + w];

    el.classList.add('rw-say');

    // не даём текущему слову уйти за экран
    const r = el.getBoundingClientRect();

    if (r.top < 90 || r.bottom > window.innerHeight - 130) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  function ttsRun() {
    if (typeof speechSynthesis === 'undefined') return;

    const my = ++tts.gen;

    const next = () => {
      if (my !== tts.gen) return;

      if (tts.i >= tts.q.length) {
        tts.state = 'idle';
        tts.q = [];
        tts.u = null;
        tts.map = null;
        ttsClear();
        ttsSync();
        return;
      }

      const u = new SpeechSynthesisUtterance(tts.q[tts.i].slice(tts.off));

      u.lang = env.L().tts;

      u.onboundary = e => {
        if (my === tts.gen && e.name !== 'sentence') {
          tts.pos = tts.off + e.charIndex;
          ttsMark(tts.i, tts.pos);
        }
      };

      u.onend = () => {
        if (my !== tts.gen) return;

        tts.i++;
        tts.off = 0;
        tts.pos = 0;
        next();
      };

      u.onerror = e => {
        if (my !== tts.gen) return;
        if (e.error === 'interrupted' || e.error === 'canceled') return;

        tts.i++;
        tts.off = 0;
        tts.pos = 0;
        next();
      };

      ttsMark(tts.i, tts.off);

      tts.u = u; // держим ссылку, иначе Chrome может не вызвать onend
      speechSynthesis.speak(u);
    };

    next();
  }

  function ttsStop() {
    tts.gen++;
    tts.state = 'idle';
    tts.q = [];
    tts.i = 0;
    tts.off = 0;
    tts.pos = 0;
    tts.u = null;
    tts.map = null;
    ttsClear();

    if (typeof speechSynthesis !== 'undefined') {
      speechSynthesis.cancel();
      speechSynthesis.resume?.();
    }

    ttsSync();
  }

  function ttsPause() {
    if (tts.state === 'play') {
      tts.gen++; // старые события больше не учитываются
      tts.state = 'pause';
      tts.off = tts.pos; // продолжим с последнего слова

      speechSynthesis.cancel();
    } else if (tts.state === 'pause') {
      tts.state = 'play';
      ttsRun();
    }

    ttsSync();
  }

  function ttsSay(txt, mark = false) {
    if (typeof speechSynthesis === 'undefined') return;

    ttsStop();

    tts.q = ttsSplit(txt);

    if (!tts.q.length) return;

    // подсвечиваем слова только при чтении страницы (не отдельной фразы)
    tts.map = mark ? ttsMap(tts.q) : null;

    tts.state = 'play';
    ttsRun();
    ttsSync();
  }

  function openSheet(word, el) {
    const s = sheetEl();
    const t = getText(openId);

    if (!s || !t) return;

    host.querySelectorAll('.rw.cur').forEach(e => e.classList.remove('cur'));
    el?.classList.add('cur');

    const have = data.words.find(
      w => w.lang === env.lang() && normWord(w.w) === word
    );

    const page = pagesOf(t)[Math.min(t.page || 0, pagesOf(t).length - 1)].join('\n');
    const ctx = sentenceAround(page, word);

    sheetWord = { word, have, ctx, info: {}, topicId: lastTopic };

    paintSheet();

    if (!have) {
      lookup(word, env.lang()).then(info => {
        if (!sheetWord || sheetWord.word !== word) return;

        sheetWord.info = info;
        paintSheet();
      });
    }
  }

  function paintSheet() {
    const s = sheetEl();

    if (!s || !sheetWord) return;

    // при перерисовке (пришёл перевод) не теряем выбранную тему
    const prevTopic = s.querySelector('#erTopic');

    if (prevTopic) sheetWord.topicId = prevTopic.value;

    const topics = data.topics.filter(x => x.lang === env.lang());
    const curTopic = topics.some(x => x.id === sheetWord.topicId) ? sheetWord.topicId : '';

    const { word, have, ctx, info } = sheetWord;
    const c = have || {};
    const tr = have ? have.tr : (info.tr || '');
    const ts = have ? have.ts : (info.ts || '');

    s.hidden = false;

    s.innerHTML = `
      <div class="er-sh-top">
        <div>
          <b class="er-sh-w">${esc(have ? have.w : word)}</b>
          ${ts ? `<span class="mut"> ${esc(ts)}</span>` : ''}
        </div>

        <span>
          ${CAN_SPEAK || info.au || c.au
            ? '<button class="ib" data-a="rd-sw" title="Произнести">🔊</button>'
            : ''}
          <button class="ib" data-a="rd-sx" title="Закрыть">✕</button>
        </span>
      </div>

      ${have
        ? `
          <div class="er-sh-tr">${esc(tr) || '<span class="mut">перевод не указан</span>'}</div>
          <div class="mut">Уже в словаре · ${isKnown(have) ? 'выучено' : 'учу'}</div>

          <div class="row">
            <button class="btn" data-a="rd-sedit">✎ Изменить</button>
          </div>
        `
        : `
          <label class="er-sh-in">
            Перевод
            <input id="erTr" value="${esc(tr)}"
              placeholder="${info.tr === undefined ? 'ищу перевод…' : 'введи перевод'}">
          </label>

          ${topics.length ? `
            <label class="er-sh-in">
              Тема
              <select id="erTopic">
                <option value="">Без темы</option>
                ${topics.map(x => `
                  <option value="${esc(x.id)}" ${x.id === curTopic ? 'selected' : ''}>
                    ${esc(x.icon || '📚')} ${esc(x.title)}
                  </option>
                `).join('')}
              </select>
            </label>
          ` : ''}

          ${info.def ? `<div class="mut er-def">${esc(info.def)}</div>` : ''}
          ${ctx ? `<div class="er-ctx">«${esc(ctx)}»</div>` : ''}

          <div class="row">
            <button class="btn pri" data-a="rd-sadd">＋ В словарь</button>
            <button class="btn" data-a="rd-sknow">Знаю это слово</button>
          </div>
        `}
    `;
  }

  /* ----- выделенная фраза ----- */

  function checkSelection() {
    const bar = host && host.querySelector('.er-sel');
    const sel = getSelection();

    if (!bar) return;

    const art = host.querySelector('.er-text');
    const txt = sel ? sel.toString().replace(/\s+/g, ' ').trim() : '';

    if (
      !art || !sel || sel.isCollapsed ||
      !art.contains(sel.anchorNode) || !art.contains(sel.focusNode) ||
      txt.length < 3 || txt.length > 140 || !/\s/.test(txt)
    ) {
      bar.hidden = true;
      selText = '';
      return;
    }

    selText = txt;
    bar.hidden = false;

    bar.innerHTML = `
      <span class="er-sel-t">«${esc(txt)}»</span>

      ${CAN_SPEAK ? '<button class="ib" data-a="rd-pl" title="Произнести">🔊</button>' : ''}
      <button class="btn pri" data-a="rd-padd">＋ Фраза в словарь</button>
    `;
  }

  /* ----- события ----- */

  function repaintText() {
    const t = getText(openId);
    const art = host.querySelector('.er-text');

    if (t && art) art.innerHTML = pageHTML(t);
  }

  function goPage(t, n) {
    const pages = pagesOf(t);

    t.page = Math.max(0, Math.min(pages.length - 1, n));
    t.max = Math.max(t.max || 0, t.page);

    ttsStop();

    env.commit();
    env.rerender();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function textForm(t) {
    env.openForm(
      t ? 'Изменить текст' : 'Новый текст для чтения',
      [
        { k: 'title', label: 'Название', val: t?.title || '' },
        { k: 'author', label: 'Автор или источник (необязательно)', val: t?.author || '' },
        {
          k: 'body',
          label: 'Текст',
          type: 'textarea',
          val: t?.body || '',
          rows: 9,
          ph: 'Вставь текст сюда или загрузи .txt файл'
        },
        { k: 'file', label: 'Или загрузить файл .txt', type: 'file', accept: '.txt,text/plain' }
      ],
      v => {
        const body = v.body.trim();

        if (!v.title.trim() || !body) return false;

        const o = {
          title: v.title.trim(),
          author: v.author.trim(),
          body
        };

        if (t) {
          if (t.body !== body) {
            t.page = 0;
            t.max = 0;
            t.done = false;
          }

          Object.assign(t, o);
        } else {
          data.texts.push({
            id: uid(),
            lang: env.lang(),
            page: 0,
            max: 0,
            done: false,
            added: todayStr(),
            ...o
          });
        }

        env.commit();
        env.rerender();
      },
      {
        extra(dlg) {
          const f = dlg.querySelector('[name=file]');
          const ta = dlg.querySelector('[name=body]');
          const ti = dlg.querySelector('[name=title]');

          f.addEventListener('change', () => {
            const file = f.files[0];

            if (!file) return;

            if (file.size > 1.5e6) {
              env.toast('Файл слишком большой (до 1,5 МБ)');
              return;
            }

            const r = new FileReader();

            r.onload = () => {
              ta.value = String(r.result || '');

              if (!ti.value) ti.value = file.name.replace(/\.[^.]+$/, '');
            };

            r.readAsText(file);
          });
        }
      }
    );
  }

  function click(e, a, b) {
    const t = getText(openId);

    switch (a) {
      case 'rd-add':
        textForm();
        return true;

      case 'rd-edit':
        textForm(getText(b.dataset.id));
        return true;

      case 'rd-del': {
        const x = getText(b.dataset.id);

        env.confirm(`Удалить текст «${x.title}»?`).then(ok => {
          if (!ok) return;

          data.texts = data.texts.filter(i => i !== x);

          env.commit();
          env.rerender();
        });

        return true;
      }

      case 'rd-open':
        openId = b.dataset.id;
        env.rerender();
        window.scrollTo({ top: 0 });
        return true;

      case 'rd-close':
        ttsStop();
        openId = null;
        closeSheet();
        env.rerender();
        return true;

      case 'rd-prev':
        goPage(t, (t.page || 0) - 1);
        return true;

      case 'rd-next':
        goPage(t, (t.page || 0) + 1);
        return true;

      case 'rd-finish':
        if (!t.done) {
          t.done = true;
          env.bump('read', 1);
          env.toast('Текст прочитан! 🎉');
        }

        env.commit();
        env.rerender();
        return true;

      case 'rd-fs':
        data.pref.fs = Math.max(14, Math.min(26, data.pref.fs + (+b.dataset.d) * 2));
        env.commit();
        host.querySelector('.er-text').style.fontSize = data.pref.fs + 'px';
        return true;

      case 'rd-hl':
        data.pref.hl = !data.pref.hl;
        b.classList.toggle('on', data.pref.hl);
        env.commit();
        repaintText();
        return true;

      case 'rd-say': {
        const pages = pagesOf(t);
        const txt = pages[Math.min(t.page || 0, pages.length - 1)].join(' ');

        ttsSay(txt, true);
        return true;
      }

      case 'rd-pause':
        ttsPause();
        return true;

      case 'rd-stop':
        ttsStop();
        return true;

      case 'rd-sx':
        closeSheet();
        return true;

      case 'rd-sw':
        if (sheetWord) {
          play(
            sheetWord.have?.w || sheetWord.word,
            env.L().tts,
            sheetWord.have?.au || sheetWord.info.au
          );
        }
        return true;

      case 'rd-sadd': {
        if (!sheetWord) return true;

        const tr = (host.querySelector('#erTr')?.value || '').trim();
        const inf = sheetWord.info;

        const w0 = sheetWord.word;

        const pickedTopic = host.querySelector('#erTopic')?.value || '';

        const topicId = data.topics.some(
          x => x.id === pickedTopic && x.lang === env.lang()
        ) ? pickedTopic : '';

        lastTopic = topicId;

        const added = env.addWord({
          w: w0,
          topicId,
          tr,
          ts: inf.ts || '',
          pos: inf.pos || '',
          au: inf.au || '',
          ex: sheetWord.ctx || inf.ex || '',
          src: t.title
        });

        // Нажали «В словарь», пока перевод ещё искался, — информации нет.
        // Добираем транскрипцию (и перевод, если поле пустое) после добавления.
        if (added && (!added.ts || !added.tr)) {
          lookup(w0, env.lang()).then(r => {
            let ch = false;

            if (!added.ts && r.ts) { added.ts = r.ts; ch = true; }
            if (!added.tr && r.tr) { added.tr = r.tr; ch = true; }
            if (!added.pos && r.pos) { added.pos = r.pos; ch = true; }
            if (!added.au && r.au) { added.au = r.au; ch = true; }

            if (ch) env.commit();
          }).catch(() => {});
        }

        env.bump('add', 1);
        env.toast('Слово добавлено в словарь');
        closeSheet();
        repaintText();
        return true;
      }

      case 'rd-sknow': {
        if (!sheetWord) return true;

        (data.known[env.lang()] ||= {})[sheetWord.word] = 1;

        env.commit();
        closeSheet();
        repaintText();
        return true;
      }

      case 'rd-sedit':
        if (sheetWord?.have) env.wordForm(sheetWord.have);
        return true;

      case 'rd-pl':
        ttsSay(selText);
        return true;

      case 'rd-padd':
        if (selText) {
          env.wordForm(null, {
            w: selText,
            type: 'phrase',
            src: t?.title || ''
          });
        }
        return true;
    }

    return false;
  }

  /* Тап по слову в тексте. Возвращает true, если событие обработано. */
  function tapWord(e) {
    const sp = e.target.closest('.rw');

    if (!sp) {
      if (!e.target.closest('.er-sheet, .er-sel') && sheetWord) closeSheet();

      return false;
    }

    // идёт выделение фразы — это не тап
    const sel = getSelection();

    if (sel && !sel.isCollapsed && sel.toString().trim().includes(' ')) {
      return true;
    }

    openSheet(sp.dataset.w, sp);

    return true;
  }

  return {
    attach(h) {
      host = h;
    },

    html: () => (openId ? view() : list()),

    isOpen: () => !!openId,

    reset() {
      openId = null;
      sheetWord = null;

      // уходим из читалки — озвучка не должна продолжаться «в пустоту»
      ttsStop();
    },

    click,
    tapWord,

    selectionChanged() {
      clearTimeout(selTimer);
      selTimer = setTimeout(checkSelection, 300);
    },

    sheetOpen: () => !!sheetWord
  };
}