/* ===== Карта желаний: интерактивная пробковая доска =====
 *
 * Подключение:
 *   import { mountVisionBoard, normVision } from '../components/vision-board/vision-board.js';
 *
 *   S.vision = normVision(d.vision);                 // в norm() — нормализация данных
 *   mountVisionBoard(host, S.vision, { onChange: save, toast });
 *
 * Компонент меняет переданный объект `data` «на месте» и вызывает onChange()
 * после каждого завершённого действия, поэтому вместе с остальными данными
 * доска попадает в localStorage и в экспорт/импорт JSON.
 *
 * Все размеры и координаты хранятся в «единицах доски»: 1 единица = 1% ширины
 * доски (CSS-единица cqw). Благодаря этому доска масштабируется под любой экран.
 */

import * as htmlToImage from 'html-to-image';

const BGS = [
  ['cork', 'Пробка'],
  ['dark', 'Тёмная пробка'],
  ['paper', 'Бумага в клетку'],
  ['felt', 'Фетр']
];

const TYPES = ['photo', 'note', 'label', 'deco', 'sticker'];
const KINDS = ['pin', 'clip', 'tape', 'emoji', 'lights'];

const NOTE_COLORS = [
  '#fff0a3', '#ffd1e0', '#cdeed8', '#cfe3ff', '#e4d5ff', '#ffd9b8'
];

const PIN_COLORS = [
  '#e5484d', '#3b82f6', '#22c55e', '#f5b942', '#a855f7', '#ec4899'
];

const CLIP_COLORS = ['#9aa3ad', '#d4a017', '#e5484d', '#3b82f6'];

const TAPES = {
  pink: ['#ffb6d0', '#ffe1ec'],
  mint: ['#a8e6c3', '#dcf6e7'],
  sky: ['#a9d0ff', '#e0eeff'],
  sun: ['#ffe08a', '#fff3c9'],
  lilac: ['#cdb6ff', '#ece3ff'],
  kraft: ['#d9b48a', '#ecd5b8']
};

const EMOJI = [
  '⭐', '❤️', '🌸', '✨', '🦋', '🌈', '☁️', '🍓', '🎀', '🌙',
  '🍀', '💎', '☕', '✈️', '🏠', '📚', '🎵', '🐾', '🌿', '🔥'
];

const FIXES = [
  ...PIN_COLORS.map(c => 'pin:' + c),
  'tape',
  'clip',
  ''
];

const FIX_NAMES = {
  pin: 'кнопка',
  tape: 'скотч',
  clip: 'скрепка',
  '': 'без крепления'
};

const DEF_W = {
  photo: 24,
  note: 19,
  label: 28,
  pin: 6,
  clip: 5,
  tape: 22,
  lights: 60,
  emoji: 10,
  sticker: 10
};

const NAMES = {
  photo: 'Фото',
  note: 'Стикер',
  label: 'Подпись',
  pin: 'Кнопка',
  clip: 'Скрепка',
  tape: 'Скотч',
  lights: 'Гирлянда',
  emoji: 'Наклейка',
  sticker: 'Мой стикер'
};

const HEX = /^#[0-9a-f]{6}$/i;
const FIX_RE = /^(pin:#[0-9a-f]{6}|tape|clip)?$/i;

/* ===== Вспомогательные функции ===== */

const esc = s =>
  String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

const uid = () =>
  Math.random().toString(36).slice(2, 8) +
  Date.now().toString(36).slice(-4);

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const num = (v, d, a, b) => {
  v = Number(v);

  return clamp(Number.isFinite(v) ? v : d, a, b);
};

const str = (v, n = 400) =>
  typeof v === 'string' ? v.slice(0, n) : '';

const r2 = n => Math.round(n * 100) / 100;

const rand = (a, b) => a + Math.random() * (b - a);

const pick = arr => arr[Math.floor(Math.random() * arr.length)];

const cycle = (arr, cur, dir = 1) => {
  const i = arr.indexOf(cur);

  return arr[(i + dir + arr.length) % arr.length];
};

const kindOf = it => it.type === 'deco' ? it.kind : it.type;

/* ===== Нормализация данных (для localStorage / импорта) ===== */

function normItem(i) {
  const type = i.type;

  const o = {
    id: str(i.id, 40) || uid(),
    type,
    x: num(i.x, 10, -80, 180),
    y: num(i.y, 10, -20, 800),
    w: num(i.w, DEF_W[type] || 20, 3, 100),
    rot: num(i.rot, 0, -360, 360),
    z: num(i.z, 1, -9999, 99999)
  };

  if (type === 'photo') {
    o.img = typeof i.img === 'string' && /^data:image\//.test(i.img)
      ? i.img
      : '';
    o.ar = num(i.ar, 0.75, 0.2, 5);
    o.cap = str(i.cap, 120);
    o.fix = typeof i.fix === 'string' && FIX_RE.test(i.fix)
      ? i.fix
      : (i.fix === undefined ? 'pin:' + PIN_COLORS[0] : '');
  }

  if (type === 'note') {
    o.text = str(i.text, 400);
    o.color = HEX.test(i.color) ? i.color : NOTE_COLORS[0];
    o.fix = typeof i.fix === 'string' && FIX_RE.test(i.fix) ? i.fix : '';
  }

  if (type === 'label') {
    o.text = str(i.text, 160);
    o.color = HEX.test(i.color) ? i.color : NOTE_COLORS[1];
  }

  if (type === 'deco') {
    o.kind = KINDS.includes(i.kind) ? i.kind : 'emoji';
    o.w = num(i.w, DEF_W[o.kind], 3, 100);

    if (o.kind === 'pin') {
      o.v = HEX.test(i.v) ? i.v : PIN_COLORS[0];
    } else if (o.kind === 'clip') {
      o.v = HEX.test(i.v) ? i.v : CLIP_COLORS[0];
    } else if (o.kind === 'tape') {
      o.v = TAPES[i.v] ? i.v : 'pink';
    } else if (o.kind === 'lights') {
      o.v = Object.prototype.hasOwnProperty.call(GARLANDS, i.v) ? i.v : 'warm';
    } else {
      o.v = str(i.v, 16) || '⭐';
    }
  }

  if (type === 'sticker') {
    o.img = typeof i.img === 'string' && /^data:image\//.test(i.img)
      ? i.img
      : '';
  }

  return o;
}

export function normVision(d) {
  d = d && typeof d === 'object' ? d : {};

  const items = (Array.isArray(d.items) ? d.items : [])
    .filter(i => i && typeof i === 'object' && TYPES.includes(i.type))
    .map(normItem)
    .filter(i =>
      (i.type !== 'photo' && i.type !== 'sticker') || i.img
    );

  return {
    bg: BGS.some(b => b[0] === d.bg) ? d.bg : 'cork',
    h: num(d.h, 75, 50, 800),
    items
  };
}

/* ===== SVG-украшения ===== */

const pinSVG = c => `
  <svg viewBox="0 0 40 40" aria-hidden="true">
    <ellipse cx="25" cy="24" rx="12" ry="11" fill="#000" opacity=".22"/>
    <circle cx="20" cy="18" r="13" fill="${c}"/>
    <circle cx="20" cy="18" r="13" fill="none" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>
    <circle cx="20" cy="18" r="7.5" fill="rgba(0,0,0,.13)"/>
    <circle cx="15.5" cy="12.5" r="4" fill="#fff" opacity=".6"/>
  </svg>`;

const clipSVG = c => `
  <svg viewBox="0 0 28 56" aria-hidden="true">
    <path d="M9 12V40a5 5 0 0 0 10 0V10a8 8 0 0 0-16 0V42a11 11 0 0 0 22 0V16"
      fill="none" stroke="${c}" stroke-width="2.6"
      stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;

const tapeCss = k => {
  const [a, b] = TAPES[k] || TAPES.pink;

  return `--t1:${a};--t2:${b}`;
};

/* ===== Гирлянды со свечением ===== */

const starPts = (cx, cy, R, r) =>
  Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const k = i % 2 ? r : R;

    return `${r2(cx + k * Math.cos(a))},${r2(cy + k * Math.sin(a))}`;
  }).join(' ');

// Формы «лампочек». Цвет берётся из currentColor (CSS-переменная --c).
const GARLAND_SHAPES = {
  bulb: {
    vb: '0 0 20 30',
    hang: true,
    hy: '58%',
    svg: `
      <rect x="7" y="0" width="6" height="7" rx="1.4" fill="#3a3f36"/>
      <path d="M7 3h6M7 5h6" stroke="#000" stroke-opacity=".28" stroke-width=".7"/>
      <path d="M10 6.5C16.6 6.5 18.6 12 16.6 17C15.1 20.8 13 22.6 13 25C13 26.7 11.7 27.8 10 27.8C8.3 27.8 7 26.7 7 25C7 22.6 4.9 20.8 3.4 17C1.4 12 3.4 6.5 10 6.5Z" fill="currentColor"/>
      <ellipse cx="10" cy="15.5" rx="3.8" ry="5.8" fill="#fff" opacity=".45"/>
      <ellipse cx="6.5" cy="12" rx="1.5" ry="2.6" fill="#fff" opacity=".75" transform="rotate(14 6.5 12)"/>`
  },

  star: {
    vb: '0 0 20 30',
    hang: true,
    hy: '58%',
    svg: `
      <path d="M10 0V8.2" stroke="#3b3b3b" stroke-width="1.1" stroke-linecap="round"/>
      <polygon points="${starPts(10, 17.5, 10, 4.4)}" fill="currentColor"
        stroke="rgba(0,0,0,.15)" stroke-width=".6" stroke-linejoin="round"/>
      <circle cx="10" cy="17.5" r="2.6" fill="#fff" opacity=".55"/>`
  },

  heart: {
    vb: '0 0 20 30',
    hang: true,
    hy: '60%',
    svg: `
      <path d="M10 0V9" stroke="#3b3b3b" stroke-width="1.1" stroke-linecap="round"/>
      <path d="M10 27C3 21.5 1 16.5 1 12.5C1 9 3.6 6.8 6.3 6.8C8 6.8 9.4 7.7 10 9.2C10.6 7.7 12 6.8 13.7 6.8C16.4 6.8 19 9 19 12.5C19 16.5 17 21.5 10 27Z" fill="currentColor"/>
      <ellipse cx="6" cy="11.5" rx="2" ry="1.5" fill="#fff" opacity=".7" transform="rotate(-30 6 11.5)"/>`
  },

  lantern: {
    vb: '0 0 20 30',
    hang: true,
    hy: '46%',
    svg: `
      <path d="M10 0V3" stroke="#3b3b3b" stroke-width="1"/>
      <rect x="6" y="2.6" width="8" height="2.2" rx="1" fill="#4a3a2a"/>
      <rect x="2" y="4" width="16" height="19" rx="7.5" fill="currentColor"/>
      <path d="M10 4.2V22.8M6.2 4.6C4.4 10 4.4 17 6.2 22.4M13.8 4.6C15.6 10 15.6 17 13.8 22.4"
        fill="none" stroke="#000" stroke-opacity=".16" stroke-width=".8"/>
      <ellipse cx="10" cy="13.5" rx="4" ry="7" fill="#fff" opacity=".3"/>
      <rect x="6" y="22.4" width="8" height="2.2" rx="1" fill="#4a3a2a"/>
      <path d="M10 24.6V28.5" stroke="#4a3a2a" stroke-width="1" stroke-linecap="round"/>
      <circle cx="10" cy="28.6" r="1.3" fill="currentColor"/>`
  },

  dot: {
    vb: '0 0 20 20',
    hang: false,
    hy: '50%',
    svg: `
      <circle cx="10" cy="10" r="6.5" fill="currentColor"/>
      <circle cx="10" cy="10" r="3" fill="#fff" opacity=".75"/>`
  }
};

/*
 * Варианты гирлянд:
 *   swags  — число «провисов» провода
 *   per    — лампочек на каждом провисе
 *   sag    — глубина провиса (в единицах viewBox 500×100)
 *   k      — относительный размер лампочки
 *   fx     — эффект свечения: breathe (плавное дыхание),
 *            chase (бегущие огни), twinkle (мерцание)
 */
const GARLANDS = {
  warm: {
    name: 'Тёплые лампочки',
    shape: 'bulb',
    colors: ['#ffd36b', '#ffe6a1', '#ffc15a'],
    swags: 3, per: 3, sag: 30, k: 1,
    wire: '#3d4a3a', fx: 'breathe'
  },
  color: {
    name: 'Разноцветные огни',
    shape: 'bulb',
    colors: ['#ff5468', '#ffd23f', '#3ddc84', '#3d9bff', '#c06bff'],
    swags: 3, per: 3, sag: 30, k: 1,
    wire: '#2f4a35', fx: 'chase'
  },
  stars: {
    name: 'Звёздочки',
    shape: 'star',
    colors: ['#ffe066', '#fff1a8', '#ffd24a'],
    swags: 2, per: 4, sag: 34, k: 1.15,
    wire: '#5b4a2e', fx: 'twinkle'
  },
  hearts: {
    name: 'Сердечки',
    shape: 'heart',
    colors: ['#ff5c9a', '#ff8fba', '#ff3d7f'],
    swags: 2, per: 3, sag: 34, k: 1.2,
    wire: '#6a3a4c', fx: 'breathe'
  },
  lanterns: {
    name: 'Фонарики',
    shape: 'lantern',
    colors: ['#ff7b54', '#ffb03b', '#ff5d8f'],
    swags: 2, per: 3, sag: 32, k: 1.35,
    wire: '#4a3a2a', fx: 'breathe'
  },
  fairy: {
    name: 'Светлячки',
    shape: 'dot',
    colors: ['#fff4c9', '#d6ecff', '#ffdcef'],
    swags: 4, per: 6, sag: 26, k: 0.5,
    wire: '#b9a98c', wireW: 1.2, fx: 'twinkle'
  }
};

function garlandHTML(v) {
  const g = GARLANDS[v] || GARLANDS.warm;
  const sh = GARLAND_SHAPES[g.shape];

  const X0 = 6;
  const X1 = 494;
  const Y = 6;
  const seg = (X1 - X0) / g.swags;

  let path = '';
  let nails = '';
  let bulbs = '';
  let n = 0;

  for (let s = 0; s < g.swags; s++) {
    const a = X0 + seg * s;
    const b = a + seg;

    path += `M${r2(a)} ${Y}Q${r2(a + seg / 2)} ${r2(Y + g.sag * 2)} ${r2(b)} ${Y}`;
    nails += `<circle cx="${r2(a)}" cy="${Y}" r="3.2"/>`;

    for (let j = 1; j <= g.per; j++) {
      const t = j / (g.per + 1);
      const x = a + seg * t;
      const y = Y + 4 * g.sag * t * (1 - t);

      // детерминированный «случайный» сдвиг фазы (чтобы не мигали в унисон)
      const o = ((n * 7) % 10) / 10;

      const dur = g.fx === 'chase'
        ? 2.4
        : g.fx === 'twinkle' ? 1.5 + o * 1.8 : 3.4 + o * 1.2;

      const del = g.fx === 'chase' ? (n % 6) * 0.4 : o * 3;
      const tilt = sh.hang ? (n % 2 ? 1 : -1) * (2 + o * 4) : 0;

      bulbs += `
        <span class="vbg-b"
              style="left:${r2(x / 5)}%;top:${r2(y)}%;--c:${g.colors[n % g.colors.length]};--t:${r2(dur)}s;--d:${r2(del)}s;--r:${r2(tilt)}deg;--hy:${sh.hy}">
          <svg viewBox="${sh.vb}" aria-hidden="true">${sh.svg}</svg>
        </span>`;

      n++;
    }
  }

  nails += `<circle cx="${X1}" cy="${Y}" r="3.2"/>`;

  return `
    <div class="vbg vbg-fx-${g.fx}${sh.hang ? '' : ' vbg-flat'}" style="--k:${g.k}">
      <svg class="vbg-wire" viewBox="0 0 500 100" aria-hidden="true">
        <path class="vbg-hit" d="${path}" fill="none" stroke="transparent" stroke-width="18"/>
        <path d="${path}" fill="none" stroke="${g.wire}"
              stroke-width="${g.wireW || 2}" stroke-linecap="round"/>
        <g fill="#cdbf9f" stroke="rgba(0,0,0,.35)" stroke-width=".8">${nails}</g>
      </svg>
      ${bulbs}
    </div>`;
}

function fixHTML(fix) {
  if (!fix) return '';

  if (fix.startsWith('pin:')) {
    return `<span class="vbf vbf-pin">${pinSVG(fix.slice(4))}</span>`;
  }

  if (fix === 'tape') return '<span class="vbf vbf-tape"></span>';

  if (fix === 'clip') {
    return `<span class="vbf vbf-clip">${clipSVG(CLIP_COLORS[0])}</span>`;
  }

  return '';
}

/* ===== Разметка элементов ===== */

const styleOf = it =>
  `left:${r2(it.x)}cqw;top:${r2(it.y)}cqw;width:${r2(it.w)}cqw;` +
  `--w:${r2(it.w)};transform:rotate(${r2(it.rot)}deg);z-index:${it.z}` +
  (it.color ? `;--nc:${it.color}` : '');

function bodyOf(it) {
  if (it.type === 'photo') {
    return `
      <div class="vb-paper">
        <img src="${esc(it.img)}" alt="" draggable="false"
             style="aspect-ratio:${r2(1 / it.ar)}">
        <div class="vbt">${esc(it.cap)}</div>
      </div>
      ${fixHTML(it.fix)}
    `;
  }

  if (it.type === 'note') {
    return `
      <div class="vb-paper">
        <div class="vbt">${esc(it.text)}</div>
      </div>
      ${fixHTML(it.fix)}
    `;
  }

  if (it.type === 'label') {
    return `
      <div class="vb-paper">
        <div class="vbt">${esc(it.text)}</div>
      </div>
    `;
  }

  if (it.type === 'sticker') {
    return `
      <div class="vb-sticker">
        <img
          src="${esc(it.img)}"
          alt=""
          draggable="false"
          style="width:100%;height:auto;display:block;object-fit:contain;"
        >
      </div>
    `;
  }

  if (it.kind === 'lights') return garlandHTML(it.v);

  if (it.kind === 'pin') return pinSVG(it.v);
  if (it.kind === 'clip') return clipSVG(it.v);

  if (it.kind === 'tape') {
    return `<div class="vb-tape" style="${tapeCss(it.v)}"></div>`;
  }

  return `<div class="vb-em">${esc(it.v)}</div>`;
}

function itemHTML(it) {
  return `
    <div class="vbi vbi-${it.type} vbi-${kindOf(it)}"
         data-id="${esc(it.id)}"
         style="${styleOf(it)}">
      ${bodyOf(it)}
      <i class="vbh vbh-rot" title="Повернуть"></i>
      <i class="vbh vbh-res" title="Изменить размер"></i>
    </div>
  `;
}

/* ===== Загрузка фото ===== */


function readImage(file, max = 560) {
  return new Promise(res => {
    if (!file || !file.type.startsWith('image/')) {
      res(null);
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));

      const c = document.createElement('canvas');

      c.width = Math.max(1, Math.round(img.width * k));
      c.height = Math.max(1, Math.round(img.height * k));

      const g = c.getContext('2d');

      // Не заливаем фон белым — сохраняем прозрачность PNG
      g.clearRect(0, 0, c.width, c.height);

      g.drawImage(img, 0, 0, c.width, c.height);

      URL.revokeObjectURL(url);

      const isPng = file.type === 'image/png';
      const isWebp = file.type === 'image/webp';

      const format = isPng
        ? 'image/png'
        : isWebp
          ? 'image/webp'
          : 'image/jpeg';

      res({
        src: c.toDataURL(
          format,
          format === 'image/jpeg' ? 0.85 : undefined
        ),
        ar: c.height / c.width
      });
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      res(null);
    };

    img.src = url;
  });
}


/* ===== Сам компонент ===== */

export function mountVisionBoard(host, data, opts = {}) {
  const onChange = opts.onChange || (() => {});
  const toast = opts.toast || (() => {});

  data.items ||= [];

  host.innerHTML = `
    <div class="vb">
      <div class="vb-bar card">
        <button class="btn pri" data-a="photo" title="Добавить фото">
          <i class="bi bi-images"></i> Фото
        </button>

        <button class="btn" data-a="note" title="Добавить стикер">
          <i class="bi bi-sticky"></i> Стикер
        </button>

        <button class="btn" data-a="label" title="Добавить подпись">
          <i class="bi bi-type"></i> Подпись
        </button>

        <button class="btn" data-a="deco" id="vbDecoBtn" title="Декор">
          <i class="bi bi-stars"></i> Декор
        </button>

        <button class="btn" data-a="export" title="Скачать PNG">
          <i class="bi bi-download"></i> Скачать PNG
        </button>

        <span class="vb-sp"></span>

        <br><button class="btn" data-a="grow" title="Увеличить доску">
          <i class="bi bi-arrows-angle-expand"></i> Расширить
        </button>

        <button class="btn" data-a="shrink" title="Уменьшить доску">
          <i class="bi bi-arrows-angle-contract"></i> Сжать
        </button>

        <button class="btn" data-a="clear" title="Очистить доску">
          <i class="bi bi-trash3"></i> Очистить доску
        </button>

        <select data-a="bg" title="Фон доски">
          ${BGS.map(([k, t]) => `
            <option value="${k}" ${k === data.bg ? 'selected' : ''}>${t}</option>
          `).join('')}
        </select>

        <input type="file" accept="image/*" multiple hidden id="vbFile">
        <input type="file" accept="image/*" hidden id="vbStickerFile">
      </div>

      <div class="vb-pal card" hidden>
        <div class="vb-pg">
          <span class="mut">Кнопки</span>
          ${PIN_COLORS.map(c => `
            <button class="vb-pi" data-a="add" data-k="pin" data-v="${c}">
              ${pinSVG(c)}
            </button>
          `).join('')}
        </div>

        <div class="vb-pg">
          <span class="mut">Скрепки</span>
          ${CLIP_COLORS.map(c => `
            <button class="vb-pi vb-pi-clip" data-a="add" data-k="clip" data-v="${c}">
              ${clipSVG(c)}
            </button>
          `).join('')}
        </div>

        <div class="vb-pg">
          <span class="mut">Скотч</span>
          ${Object.keys(TAPES).map(k => `
            <button class="vb-pi vb-pi-tape" data-a="add" data-k="tape" data-v="${k}">
              <span class="vb-tape" style="${tapeCss(k)}"></span>
            </button>
          `).join('')}
        </div>

        <div class="vb-pg">
          <span class="mut">Гирлянды</span>
          ${Object.entries(GARLANDS).map(([k, g]) => `
            <button class="vb-pi vb-pi-lights" data-a="add" data-k="lights" data-v="${k}" title="${g.name}">
              ${garlandHTML(k)}
            </button>
          `).join('')}
        </div>

        <div class="vb-pg">
          <span class="mut">Стикеры</span>

          ${EMOJI.map(e => `
            <button class="vb-pi vb-pi-em"
              data-a="add" data-k="emoji" data-v="${e}">
              ${e}
            </button>
          `).join('')}

          <button class="vb-pi vb-pi-em"
            data-a="sticker"
            title="Загрузить свой стикер">
            ➕
          </button>
        </div>
      </div>

      <div class="vb-sel card is-empty"></div>

      <div class="vb-frame">
        <div class="vb-board" data-bg="${data.bg}" tabindex="0">
          <div class="vb-empty">
            Здесь пока пусто ✨<br>
            Добавь фото своей мечты, стикер или украшение
          </div>
        </div>
      </div>

      <div class="vb-hint mut">
        Перетаскивай элементы · ↻ — поворот · ⤡ — размер ·
        двойной клик (или ✎) — изменить текст · всё сохраняется автоматически
      </div>
    </div>
  `;

  const $b = host.querySelector('.vb-board');
  const $sel = host.querySelector('.vb-sel');
  const $pal = host.querySelector('.vb-pal');
  const $file = host.querySelector('#vbFile');
  const $stickerFile = host.querySelector('#vbStickerFile');
  const $empty = host.querySelector('.vb-empty');

  let selId = null;

  const byId = id => data.items.find(i => i.id === id);
  const elOf = id => $b.querySelector(`.vbi[data-id="${CSS.escape(id)}"]`);
  const boardW = () => $b.getBoundingClientRect().width || 360;
  const topZ = () => data.items.reduce((m, i) => Math.max(m, i.z), 0) + 1;
  const minZ = () => data.items.reduce((m, i) => Math.min(m, i.z), 0) - 1;

  const commit = () => onChange();

  /* ----- отрисовка ----- */

  const setH = () => {
    $b.style.height = r2(data.h) + 'cqw';
  };

  const place = (el, it) => {
    el.style.left = r2(it.x) + 'cqw';
    el.style.top = r2(it.y) + 'cqw';
    el.style.width = r2(it.w) + 'cqw';
    el.style.setProperty('--w', r2(it.w));
    el.style.transform = `rotate(${r2(it.rot)}deg)`;
    el.style.zIndex = it.z;
  };

  const toEl = html => {
    const t = document.createElement('template');

    t.innerHTML = html.trim();

    return t.content.firstElementChild;
  };

  const syncEmpty = () => {
    $empty.hidden = data.items.length > 0;
  };

  function paint() {
    $b.querySelectorAll('.vbi').forEach(e => e.remove());

    data.items.forEach(it => $b.append(toEl(itemHTML(it))));

    setH();
    syncEmpty();
    markSel();
  }

  function repaintItem(id) {
    const it = byId(id);
    const old = elOf(id);

    if (!it || !old) return;

    const el = toEl(itemHTML(it));

    el.classList.toggle('sel', id === selId);
    old.replaceWith(el);
  }

  /* ----- выделение и панель действий ----- */

  function markSel() {
    $b.querySelectorAll('.vbi').forEach(e => {
      e.classList.toggle('sel', e.dataset.id === selId);
    });

    renderSel();
  }

  function select(id) {
    selId = id;
    markSel();
  }

  const sb = (a, ico, txt, title) => `
    <button class="btn vb-sb" data-a="${a}" title="${title || txt}">
      ${ico}${txt ? `<span>${txt}</span>` : ''}
    </button>
  `;

  function renderSel() {
    const it = byId(selId);

    $sel.classList.toggle('is-empty', !it);

    if (!it) {
      $sel.innerHTML = '<span class="mut">Нажми на элемент на доске — появятся действия</span>';
      return;
    }

    const k = kindOf(it);
    const canText = ['photo', 'note', 'label'].includes(k);
    const canColor = ['note', 'label', 'pin', 'clip', 'tape', 'lights'].includes(k);
    const canFix = ['photo', 'note'].includes(k);

    $sel.innerHTML = `
      <b class="vb-sel-t">${NAMES[k]}</b>
      ${canText ? sb('edit', '<i class="bi bi-pencil"></i>', 'Текст') : ''}
      ${canColor ? sb('color', '<i class="bi bi-palette"></i>', k === 'lights' ? 'Вид' : 'Цвет') : ''}
      ${canFix ? sb('fix', '<i class="bi bi-pin-angle"></i>', 'Крепление') : ''}
      ${sb('rotl', '<i class="bi bi-arrow-counterclockwise"></i>', '', 'Повернуть влево')}
      ${sb('rotr', '<i class="bi bi-arrow-clockwise"></i>', '', 'Повернуть вправо')}
      ${sb('front', '<i class="bi bi-layer-forward"></i>', 'Вперёд', 'На передний план')}
      ${sb('back', '<i class="bi bi-layer-backward"></i>', 'Назад', 'На задний план')}
      ${sb('dup', '<i class="bi bi-copy"></i>', 'Копия')}
      ${sb('del', '<i class="bi bi-trash3"></i>', 'Удалить')}
    `;
  }

  /* ----- добавление элементов ----- */

  function spawn(w) {
    const r = $b.getBoundingClientRect();
    const u = r.width / 100 || 4;
    const mid = (innerHeight / 2 - r.top) / u;
    const cy = clamp(mid - 8, 2, Math.max(2, data.h - 16));

    return {
      x: rand(4, Math.max(5, 96 - w)),
      y: clamp(cy + rand(-5, 5), 2, Math.max(2, data.h - 14))
    };
  }

  function addItem(o) {
    const k = o.kind || o.type;
    const scale = boardW() < 560 && k !== 'sticker' ? 1.6 : 1;
    const w = Math.min(60, (o.w || DEF_W[k]) * scale);
    const p = spawn(w);

    const it = normItem({
      rot: k === 'tape'
        ? Math.round(rand(-15, 15))
        : (k === 'pin' ? 0 : Math.round(rand(-6, 6))),
      ...o,
      id: uid(),
      w,
      x: p.x,
      y: p.y,
      z: topZ()
    });

    data.items.push(it);

    $b.append(toEl(itemHTML(it)));

    syncEmpty();
    select(it.id);
    commit();

    return it;
  }

  async function addPhotos(files) {
    let n = 0;

    for (const f of files) {
      const r = await readImage(f);

      if (!r) continue;

      addItem({
        type: 'photo',
        img: r.src,
        ar: r.ar,
        cap: '',
        fix: 'pin:' + pick(PIN_COLORS)
      });

      n++;
    }

    if (!n) {
      toast('Не удалось открыть изображение');
      return;
    }

    const size = data.items.reduce((s, i) => s + (i.img ? i.img.length : 0), 0);

    toast(
      size > 3e6
        ? 'Доска почти заполнила память браузера — лучше сделать экспорт'
        : n > 1 ? `Добавлено фото: ${n}` : 'Фото добавлено'
    );
  }
  // Загрузка доски
  async function exportBoard(btn) {
    const previousSelection = selId;

    try {
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="bi bi-hourglass-split"></i> Подготовка...';
      }

      // Убираем рамки выделения с элементов
      select(null);

      // Ждём загрузки шрифтов
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      // Ждём загрузки всех изображений на доске
      const images = [...$b.querySelectorAll('img')];

      await Promise.all(images.map(img => {
        if (img.complete && img.naturalWidth > 0) {
          return Promise.resolve();
        }

        return new Promise(resolve => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      }));

      const canvas = await htmlToImage.toCanvas($b, {
        pixelRatio: 2,
        width: $b.scrollWidth,
        height: $b.scrollHeight,
        filter: node => {
          if (node.classList?.contains('vbh')) return false;
          if (node.classList?.contains('vb-empty')) return false;
          return true;
        }
      });

      const link = document.createElement('a');
      link.download = 'vision-board.png';
      link.href = canvas.toDataURL('image/png');

      document.body.appendChild(link);
      link.click();
      link.remove();

      toast('Доска сохранена в PNG 📥');

    } catch (error) {
      console.error('Ошибка экспорта доски:', error);
      toast('Не удалось сохранить доску');
    } finally {
      // Возвращаем прежнее выделение
      select(previousSelection && byId(previousSelection)
        ? previousSelection
        : null);

      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="bi bi-download"></i> Скачать PNG';
      }
    }
  }

  async function addStickers(files) {
    let n = 0;

    for (const f of files) {
      const r = await readImage(f, 500);

      if (!r) continue;

      addItem({
        type: 'sticker',
        img: r.src,
        w: 10
      });

      n++;
    }

    if (n) {
      toast(n === 1
        ? 'Стикер добавлен 🎀'
        : `Добавлено стикеров: ${n}`);
    } else {
      toast('Не удалось загрузить стикер');
    }
  }

  /* ----- редактирование текста ----- */

  function edit(id) {
    const it = byId(id);
    const el = elOf(id);
    const t = el && el.querySelector('.vbt');

    if (!it || !t || el.querySelector('textarea')) return;

    const key = it.type === 'photo' ? 'cap' : 'text';
    const ta = document.createElement('textarea');

    ta.className = 'vbta';
    ta.value = it[key] || '';
    ta.maxLength = it.type === 'photo' ? 80 : (it.type === 'label' ? 100 : 300);
    ta.rows = 1;
    ta.setAttribute('aria-label', 'Текст');

    t.textContent = '';
    t.append(ta);

    const fit = () => {
      if (it.type === 'note') return;

      ta.style.height = 'auto';
      ta.style.height = ta.scrollHeight + 'px';
    };

    let cancel = false;

    ta.addEventListener('input', fit);

    ta.addEventListener('keydown', e => {
      e.stopPropagation();

      if (e.key === 'Escape') {
        cancel = true;
        ta.blur();
      } else if (e.key === 'Enter' && it.type !== 'note') {
        e.preventDefault();
        ta.blur();
      }
    });

    ta.addEventListener('blur', () => {
      if (!cancel) {
        const v = ta.value.replace(/\s+$/, '');

        if (v !== (it[key] || '')) {
          it[key] = v;
          commit();
        }
      }

      repaintItem(id);
    });

    ta.focus();
    fit();
  }

  /* ----- жесты: перетаскивание, поворот, размер ----- */

  function keepIn(it) {
    it.x = clamp(it.x, -it.w * 0.5, 100 - it.w * 0.5);
    it.y = clamp(it.y, -2, data.h - 6);
  }

  function gesture(e, el, it, mode) {
    const u = boardW() / 100;
    const sx = e.clientX;
    const sy = e.clientY;
    const o = { x: it.x, y: it.y, w: it.w, rot: it.rot };
    const b = el.getBoundingClientRect();
    const cx = b.left + b.width / 2;
    const cy = b.top + b.height / 2;
    const a0 = Math.atan2(sy - cy, sx - cx);
    const h0 = el.offsetHeight / u;
    const minW = ['deco', 'sticker'].includes(it.type) ? 2 : 8;

    let moved = false;

    // Захват указателя — по возможности; если элемент уже не в DOM
    // или указатель неактивен, жест всё равно работает через window.
    try {
      el.setPointerCapture(e.pointerId);
    } catch (_) {}

    const mv = ev => {
      if (ev.pointerId !== e.pointerId) return;

      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;

      if (!moved && Math.hypot(dx, dy) < 3) return;

      moved = true;

      if (mode === 'drag') {
        it.x = o.x + dx / u;
        it.y = o.y + dy / u;
      } else if (mode === 'rot') {
        let a = o.rot +
          (Math.atan2(ev.clientY - cy, ev.clientX - cx) - a0) * 180 / Math.PI;

        a = ((a + 180) % 360 + 360) % 360 - 180;

        it.rot = Math.abs(a) < 3 ? 0 : a;
      } else {
        const r = o.rot * Math.PI / 180;
        const pr = (dx * Math.cos(r) + dy * Math.sin(r)) / u;

        it.w = clamp(o.w + pr * 2, minW, 100);

        place(el, it);

        const h = el.offsetHeight / u;

        it.x = o.x - (it.w - o.w) / 2;
        it.y = o.y - (h - h0) / 2;
      }

      place(el, it);
    };

    const up = ev => {
      if (ev && ev.pointerId !== e.pointerId) return;

      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);

      try {
        if (el.hasPointerCapture(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }
      } catch (_) {}

      if (moved) {
        keepIn(it);

        // элемент мог быть перерисован — берём актуальный
        const cur = elOf(it.id);

        if (cur) place(cur, it);

        commit();
      }
    };

    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  $b.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('textarea')) return;

    const hit = e.target.closest('.vbi');
    const id = hit && hit.dataset.id;

    const mode = e.target.closest('.vbh-rot')
      ? 'rot'
      : e.target.closest('.vbh-res') ? 'res' : 'drag';

    // Снятие фокуса с редактора перерисовывает элемент,
    // поэтому DOM-узел берём заново уже после blur.
    const ae = document.activeElement;

    if (ae && ae.tagName === 'TEXTAREA') ae.blur();

    if (!id) {
      select(null);
      return;
    }

    const it = byId(id);
    const el = elOf(id);

    if (!it || !el) return;

    $b.focus({ preventScroll: true });

    if (selId !== it.id) select(it.id);

    gesture(e, el, it, mode);
  });

  $b.addEventListener('dblclick', e => {
    const el = e.target.closest('.vbi');

    if (el) edit(el.dataset.id);
  });

  $b.addEventListener('keydown', e => {
    if (e.target.closest('textarea')) return;

    const it = byId(selId);

    if (!it) return;

    if (e.key === 'Escape') {
      select(null);
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      act('del');
    } else if (e.key.startsWith('Arrow')) {
      e.preventDefault();

      const s = e.shiftKey ? 2 : 0.5;

      if (e.key === 'ArrowLeft') it.x -= s;
      if (e.key === 'ArrowRight') it.x += s;
      if (e.key === 'ArrowUp') it.y -= s;
      if (e.key === 'ArrowDown') it.y += s;

      keepIn(it);
      place(elOf(it.id), it);

      clearTimeout(keepIn.t);
      keepIn.t = setTimeout(commit, 400);
    }
  });

  /* ----- действия ----- */

  function act(a, btn) {
    const it = byId(selId);
    const el = it && elOf(it.id);

    switch (a) {
      case 'photo':
        $file.click();
        break;

      case 'note': {
        const n = addItem({
          type: 'note',
          text: '',
          color: pick(NOTE_COLORS),
          fix: 'pin:' + pick(PIN_COLORS)
        });

        edit(n.id);
        break;
      }

      case 'export':
        exportBoard(btn);
        break;

      case 'label': {
        const n = addItem({
          type: 'label',
          text: '',
          color: pick(NOTE_COLORS)
        });

        edit(n.id);
        break;
      }

      case 'deco': {
        $pal.hidden = !$pal.hidden;
        btn.classList.toggle('pri', !$pal.hidden);
        break;
      }

      case 'add':
        addItem({
          type: 'deco',
          kind: btn.dataset.k,
          v: btn.dataset.v
        });

        // На телефоне закрываем палитру, чтобы сразу видеть доску
        if (boardW() < 560) {
          $pal.hidden = true;
          host.querySelector('#vbDecoBtn').classList.remove('pri');
        }
        break;

      case 'grow':
        data.h = Math.min(800, data.h + 40);
        setH();
        commit();
        break;

      case 'shrink': {
        let low = 0;
        const u = boardW() / 100;
        const top = $b.getBoundingClientRect().top;

        $b.querySelectorAll('.vbi').forEach(e => {
          low = Math.max(low, (e.getBoundingClientRect().bottom - top) / u);
        });

        const want = Math.max(50, data.h - 30);
        const next = Math.max(want, Math.ceil(low + 2));

        if (next >= data.h) {
          toast('Сначала подвинь элементы выше');
        } else {
          data.h = next;
          setH();
          commit();
        }

        break;
      }

      case 'clear':
        if (data.items.length && confirm('Очистить всю доску? Это удалит все фото и стикеры.')) {
          data.items = [];
          selId = null;
          paint();
          commit();
        }
        break;

      case 'edit':
        if (it) edit(it.id);
        break;

      case 'color':
        if (!it) break;

        if (it.type === 'note' || it.type === 'label') {
          it.color = cycle(NOTE_COLORS, it.color);
        } else if (it.kind === 'pin') {
          it.v = cycle(PIN_COLORS, it.v);
        } else if (it.kind === 'clip') {
          it.v = cycle(CLIP_COLORS, it.v);
        } else if (it.kind === 'tape') {
          it.v = cycle(Object.keys(TAPES), it.v);
        } else if (it.kind === 'lights') {
          it.v = cycle(Object.keys(GARLANDS), it.v);
          toast('Гирлянда: ' + GARLANDS[it.v].name);
        }

        repaintItem(it.id);
        commit();
        break;

      case 'fix':
        if (!it) break;

        it.fix = cycle(FIXES, it.fix || '');

        repaintItem(it.id);
        commit();

        toast('Крепление: ' + FIX_NAMES[it.fix.split(':')[0]]);
        break;

      case 'rotl':
      case 'rotr':
        if (!it) break;

        it.rot = ((it.rot + (a === 'rotl' ? -15 : 15) + 180) % 360 + 360) % 360 - 180;

        place(el, it);
        commit();
        break;

      case 'front':
        if (it) {
          it.z = topZ();
          place(el, it);
          commit();
        }
        break;

      case 'back':
        if (it) {
          it.z = minZ();
          place(el, it);
          commit();
        }
        break;

      case 'dup':
        if (!it) break;

        {
          const c = { ...it, id: uid(), x: it.x + 3, y: it.y + 3, z: topZ() };

          data.items.push(c);
          $b.append(toEl(itemHTML(c)));
          select(c.id);
          commit();
        }
        break;

      case 'del':
        if (!it) break;

        if (it.type !== 'deco' && !confirm('Удалить элемент с доски?')) break;

        data.items = data.items.filter(i => i !== it);

        if (el) el.remove();

        select(null);
        syncEmpty();
        commit();
        break;

      case 'sticker':
        $stickerFile.click();
        break;
    }
  }

  host.addEventListener('click', e => {
    const b = e.target.closest('button[data-a]');

    if (b) act(b.dataset.a, b);
  });

  host.addEventListener('change', e => {
    const t = e.target;

    if (t.matches('select[data-a="bg"]')) {
      data.bg = BGS.some(b => b[0] === t.value) ? t.value : 'cork';
      $b.dataset.bg = data.bg;
      commit();
    }

    if (t === $file) {
      const files = [...t.files].filter(f => f.type.startsWith('image/'));

      t.value = '';

      if (files.length) addPhotos(files);
    }

    if (t === $stickerFile) {
      const files = [...t.files].filter(f =>
        f.type.startsWith('image/')
      );

      t.value = '';

      if (files.length) addStickers(files);
    }
  });

  /* ----- старт ----- */

  // На узком экране доска по умолчанию выше (портретная).
  if (!data.items.length && boardW() < 560 && data.h <= 75) {
    data.h = 130;
  }

  paint();

  return {
    destroy() {
      host.innerHTML = '';
    }
  };
}
