const CATEGORIES = [
  'Белковые продукты',
  'Крупы и основы',
  'Овощи и зелень',
  'Фрукты и ягоды',
  'Молочные продукты',
  'Соусы и добавки',
  'Другое'
];

const BOWL_GROUPS = [
  { key: 'base', title: 'Углеводная основа', items: ['Рис', 'Булгур', 'Гречка', 'Картофель', 'Киноа', 'Кускус', 'Овсяные хлопья'] },
  { key: 'protein', title: 'Белок', items: ['Куриная грудка', 'Индейка', 'Рыба', 'Тунец', 'Яйца', 'Яичные белки', 'Творог', 'Говядина'] },
  { key: 'vegetables', title: 'Овощи и зелень', items: ['Листовой салат', 'Руккола', 'Шпинат', 'Огурцы', 'Помидоры', 'Кабачок', 'Брокколи', 'Болгарский перец'] },
  { key: 'fats', title: 'Жиры', items: ['Оливковое масло', 'Авокадо', 'Орехи', 'Семечки', 'Желток', 'Оливки'] },
  { key: 'taste', title: 'Вкус и соус', items: ['Греческий йогурт', 'Лимонный сок', 'Протеиновая паста', 'Специи', 'Зелень'] }
];

const STARTER_RECIPES = [
  {
    name: 'Омлет', meal: 'Завтрак',
    description: 'Омлет с помидорами. Нарезать помидоры и обжарить на масле. Смешать яйца с молоком. Вылить к помидорам. Добавить специи. Довести до готовности',
    ingredients: ['Яйца — 2 шт', 'Помидоры — 1 шт', 'Оливковое масло — 1 ст л', 'Специи по вкусу'],
    macros: ''
  }
];

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const shiftDate = (date, amount) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + amount);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const prettyDate = date => new Date(`${date}T12:00:00`).toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' });

function normalize(data) {
  const d = data && typeof data === 'object' ? data : {};
  d.products = Array.isArray(d.products) ? d.products : [];
  d.recipes = Array.isArray(d.recipes) ? d.recipes : [];
  d.treats = Array.isArray(d.treats) ? d.treats : [];
  d.menu = d.menu && typeof d.menu === 'object' ? d.menu : {};
  d.notes = d.notes && typeof d.notes === 'object' ? d.notes : {};
  d.bowlDraft = d.bowlDraft && typeof d.bowlDraft === 'object' ? d.bowlDraft : {};
  d.bowlIngredients = d.bowlIngredients && typeof d.bowlIngredients === 'object' ? d.bowlIngredients : {};
  d.bowlCustom = d.bowlCustom && typeof d.bowlCustom === 'object' ? d.bowlCustom : {};
  d.bowlHidden = d.bowlHidden && typeof d.bowlHidden === 'object' ? d.bowlHidden : {};
  if (!d.seeded) {
    if (!d.recipes.length) {
      STARTER_RECIPES.forEach(recipe => d.recipes.push({ id: uid(), ...recipe, source: 'starter' }));
    }
    d.seeded = true;
  }
  return d;
}

export function mountNutrition(host, data = {}, options = {}) {
  const S = normalize(data);
  let tab = 'products';
  let menuStart = todayKey();
  let modal = null; // { type: 'view' | 'edit', id }
  let recipeFilter = 'Все';
  let bowlType = 'savory';
  let bowlMeal = 'Завтрак';
  let bowlSelections = {};

  const notify = () => {
    if (typeof options.onChange === 'function') options.onChange();
  };

  const setTab = next => {
    tab = next;
    render();
  };

  const addProduct = (name, category, treat = false) => {
    const clean = name.trim();
    if (!clean) return;
    const target = treat ? S.treats : S.products;
    if (!target.some(item => item.name.toLowerCase() === clean.toLowerCase())) {
      target.push({ id: uid(), name: clean, category: category || 'Другое', have: false });
      notify();
    }
    render();
  };

  const renderProducts = () => `
    <div class="nutrition__intro">
      <div><h2>Мои продукты</h2><p>Добавь то, что обычно покупаешь. Отмечай галочкой, если продукт уже есть дома.</p></div>
      <span class="nutrition__counter">${S.products.length} продуктов</span>
    </div>
    <form class="nutrition__add" data-form="product">
      <input name="name" placeholder="Например, греческий йогурт" required>
      <select name="category">${CATEGORIES.map(c => `<option>${esc(c)}</option>`).join('')}</select>
      <button class="nutrition__button nutrition__button--primary">Добавить</button>
    </form>
    <div class="nutrition__summary">
      <div><strong>${S.products.filter(x => x.have).length}</strong><span>Уже есть</span></div>
      <div><strong>${S.products.filter(x => !x.have).length}</strong><span>Купить</span></div>
    </div>
    <div class="nutrition__section-head"><h3>Список продуктов</h3><span>Галочка = есть дома</span></div>
    ${S.products.length ? CATEGORIES.map(category => {
      const items = S.products.filter(x => x.category === category);
      if (!items.length) return '';
      return `<section class="nutrition__group"><h4>${esc(category)}</h4>${items.map(item => `
        <div class="nutrition__product ${item.have ? 'is-have' : ''}">
          <label class="nutrition__check"><input type="checkbox" data-action="product-have" data-id="${item.id}" ${item.have ? 'checked' : ''}><span></span></label>
          <span class="nutrition__product-name">${esc(item.name)}</span>
          <button class="nutrition__icon-btn" data-action="delete-product" data-id="${item.id}" title="Удалить">×</button>
        </div>`).join('')}</section>`;
    }).join('') : '<div class="nutrition__empty">Пока нет продуктов. Добавь свои обычные покупки выше.</div>'}
    <section class="nutrition__shopping">
      <div class="nutrition__section-head"><h3>В магазин</h3><span>${S.products.filter(x => !x.have).length} позиций</span></div>
      ${S.products.some(x => !x.have) ? `<div class="nutrition__shopping-list">${S.products.filter(x => !x.have).map(item => `<div class="nutrition__shopping-item"><span>${esc(item.name)}</span><small>${esc(item.category)}</small></div>`).join('')}</div>` : '<p class="nutrition__empty">Всё отмечено — список покупок пуст</p>'}
    </section>
    <section class="nutrition__treats-mini">
      <div class="nutrition__section-head"><h3>Вкусняшки</h3><span>${S.treats.length} позиций</span></div>
      <form class="nutrition__add nutrition__add--compact" data-form="treat"><input name="name" placeholder="Добавить что-нибудь вкусное" required><button class="nutrition__button">Добавить</button></form>
      ${S.treats.map(item => `<div class="nutrition__product"><span class="nutrition__product-name">${esc(item.name)}</span><button class="nutrition__icon-btn" data-action="delete-treat" data-id="${item.id}">×</button></div>`).join('')}
    </section>`;

  const recipeCard = recipe => `
    <article class="nutrition__recipe-card">
      <div class="nutrition__recipe-top">
        <span class="nutrition__tag">${esc(recipe.meal || 'Блюдо')}</span>
        <button class="nutrition__icon-btn"
          data-action="delete-recipe"
          data-id="${recipe.id}"
          title="Удалить">×</button>
      </div>

      <h3>${esc(recipe.name)}</h3>

      ${recipe.ingredients?.length ? `
        <div class="nutrition__recipe-ingredients">
          <strong>Ингредиенты</strong>
          <ul>
            ${recipe.ingredients.map(item => `<li>${esc(item)}</li>`).join('')}
          </ul>
        </div>
      ` : '<p class="nutrition__muted">Ингредиенты не добавлены</p>'}

      <div class="nutrition__recipe-actions">
        <button class="nutrition__button"
          data-action="view-recipe"
          data-id="${recipe.id}">Смотреть рецепт</button>

        <button class="nutrition__button"
          data-action="edit-recipe"
          data-id="${recipe.id}">Изменить</button>

        <button class="nutrition__button nutrition__button--primary"
          data-action="add-menu"
          data-id="${recipe.id}">В меню</button>
      </div>
    </article>`;

  const recipeForm = recipe => `
    <form class="nutrition__editor" data-form="recipe">
      <h3>${recipe ? 'Редактировать блюдо' : 'Новое блюдо или рецепт'}</h3>
      <label>Название<input name="name" value="${esc(recipe?.name || '')}" placeholder="Название блюда" required></label>
      <label>Приём пищи<select name="meal">${['Завтрак', 'Обед', 'Ужин', 'Перекус'].map(x => `<option ${recipe?.meal === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label>Описание<textarea name="description" rows="3" placeholder="Описание блюда и способ приготовления">${esc(recipe?.description || '')}</textarea></label>
      <label>Ингредиенты<textarea name="ingredients" rows="5" placeholder="Каждый ингредиент с новой строки">${esc((recipe?.ingredients || []).join('\n'))}</textarea></label>
      <label>БЖУ (по желанию)<input name="macros" value="${esc(recipe?.macros || '')}" placeholder="Белки ~40 г · Жиры ~15 г · Углеводы ~35 г"></label>
      <div class="nutrition__editor-actions">
        <button type="button" class="nutrition__button" data-action="close-modal">Отмена</button>
        <button class="nutrition__button nutrition__button--primary">Сохранить</button>
      </div>
    </form>`;

  const renderRecipes = () => {
    const meals = ['Все', 'Завтрак', 'Обед', 'Ужин', 'Перекус'];
    const filtered = recipeFilter === 'Все' ? S.recipes : S.recipes.filter(x => (x.meal || 'Без категории') === recipeFilter);
    return `
      <div class="nutrition__intro">
        <div><h2>Мои рецепты</h2><p>Сохраняй любимые блюда и добавляй их в меню.</p></div>
        <button class="nutrition__button nutrition__button--primary" data-action="new-recipe">Добавить рецепт</button>
      </div>
      <div class="nutrition__bowl-meals">${meals.map(x => `<button class="nutrition__choice ${recipeFilter === x ? 'is-active' : ''}" data-action="recipe-filter" data-filter="${x}">${x}</button>`).join('')}</div>
      ${filtered.length ? `<div class="nutrition__recipe-grid">${filtered.map(recipeCard).join('')}</div>` : '<div class="nutrition__empty">В этой категории пока нет рецептов.</div>'}`;
  };

  const renderMenu = () => {
    const days = Array.from({ length: 7 }, (_, i) => shiftDate(menuStart, i));
    const mealTypes = ['Завтрак', 'Обед', 'Ужин', 'Перекус'];
    return `
      <div class="nutrition__intro"><div><h2>Меню на неделю</h2><p>Выбирай блюда из своей коллекции и меняй их местами, когда захочешь.</p></div></div>
      <div class="nutrition__week-nav"><button class="nutrition__button" data-action="week-prev">← Неделя</button><strong>${prettyDate(days[0])} — ${prettyDate(days[6])}</strong><button class="nutrition__button" data-action="week-next">Следующая →</button></div>
      <div class="nutrition__week">${days.map(date => {
        const day = S.menu[date] || {};
        return `<section class="nutrition__day"><h3>${prettyDate(date)}</h3>${mealTypes.map(meal => {
          const selected = day[meal];
          const recipe = S.recipes.find(x => x.id === selected);
          return `<div class="nutrition__meal"><span>${meal}</span>${recipe ? `<div class="nutrition__meal-picked"><b>${esc(recipe.name)}</b><button class="nutrition__icon-btn" data-action="clear-meal" data-date="${date}" data-meal="${meal}">×</button><button class="nutrition__move-btn" data-action="move-meal" data-date="${date}" data-meal="${meal}" data-dir="-1">↑</button><button class="nutrition__move-btn" data-action="move-meal" data-date="${date}" data-meal="${meal}" data-dir="1">↓</button></div>` : '<em>Не выбрано</em>'}
          <select data-action="choose-meal" data-date="${date}" data-meal="${meal}"><option value="">Выбрать блюдо…</option>${S.recipes.filter(x => x.meal === meal || !x.meal).map(x => `<option value="${x.id}" ${selected === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>`;
        }).join('')}</section>`;
      }).join('')}</div>
      <p class="nutrition__hint">Стрелки рядом с блюдом переносят его на соседний день в том же приёме пищи.</p>`;
  };

  const renderTreats = () => `
    <div class="nutrition__intro"><div><h2>Вкусняшки</h2><p>Отдельный небольшой список любимых сладостей и перекусов.</p></div></div>
    <form class="nutrition__add" data-form="treat"><input name="name" placeholder="Например, шоколад" required><button class="nutrition__button nutrition__button--primary">Добавить</button></form>
    ${S.treats.length ? S.treats.map(item => `<div class="nutrition__product"><span class="nutrition__product-name">${esc(item.name)}</span><button class="nutrition__icon-btn" data-action="delete-treat" data-id="${item.id}">×</button></div>`).join('') : '<div class="nutrition__empty">Добавь сюда то, что хочется иногда покупать к чаю.</div>'}
    <p class="nutrition__hint">Вкусняшки не добавляются в обычный список покупок автоматически.</p>`;

  const bowlGroupsForType = () => {
    const sweet = [
      { key: 'base', title: 'Основа', items: ['Овсяные хлопья', 'Гранола', 'Хлопья', 'Рисовая каша'] },
      { key: 'protein', title: 'Белковая часть', items: ['Творог', 'Греческий йогурт', 'Скир', 'Протеин'] },
      { key: 'fruit', title: 'Фрукты и ягоды', items: ['Банан', 'Клубника', 'Черника', 'Малина', 'Манго', 'Яблоко'] },
      { key: 'fats', title: 'Жиры и хрустящее', items: ['Орехи', 'Семечки', 'Арахисовая паста', 'Протеиновая паста', 'Кранчи'] },
      { key: 'taste', title: 'Добавки', items: ['Корица', 'Какао', 'Мёд', 'Кокосовая стружка'] }
    ];
    const savory = BOWL_GROUPS;
    return (bowlType === 'sweet' ? sweet : savory).map(g => ({
      ...g,
      items: [...new Set([...(g.items || []), ...(S.bowlCustom[g.key] || [])])]
        .filter(item => !(S.bowlHidden[`${bowlType}:${g.key}`] || []).includes(item))
    }));
  };

  const renderBowls = () => {
    const groups = bowlGroupsForType();
    return `
      <div class="nutrition__intro"><div><h2>Конструктор боулов</h2><p>Выбери тип боула, ингредиенты или сгенерируй сочетание.</p></div></div>
      <div class="nutrition__bowl-meals">
        ${['sweet', 'savory'].map(x => `<button class="nutrition__choice ${bowlType === x ? 'is-active' : ''}" data-action="bowl-type" data-type="${x}">${x === 'sweet' ? 'Сладкие' : 'Несладкие'}</button>`).join('')}
      </div>
      <div class="nutrition__bowl-meals">${['Завтрак', 'Обед', 'Ужин', 'Перекус'].map(x => `<button class="nutrition__choice ${bowlMeal === x ? 'is-active' : ''}" data-action="bowl-meal" data-meal="${x}">${x}</button>`).join('')}</div>
      <div class="nutrition__bowl-layout">
        <div class="nutrition__bowl-groups">
          ${groups.map(group => `<section class="nutrition__bowl-group">
            <h3>${group.title}</h3>
            <div class="nutrition__choice-list">${group.items.map(item => `<div class="nutrition__choice-item"><label><input type="checkbox" data-action="bowl-ingredient" data-group="${group.key}" value="${esc(item)}" ${(bowlSelections[group.key] || []).includes(item) ? 'checked' : ''}><span>${esc(item)}</span></label><button type="button" class="nutrition__choice-del" data-action="delete-bowl-ingredient" data-group="${group.key}" data-name="${esc(item)}" title="Удалить ингредиент" aria-label="Удалить ${esc(item)}">×</button></div>`).join('')}</div>
            <form class="nutrition__add nutrition__add--compact" data-form="bowl-ingredient" data-group="${group.key}">
              <input name="name" placeholder="Добавить ингредиент" required>
              <button class="nutrition__button">Добавить</button>
            </form>
          </section>`).join('')}
        </div>
        <aside class="nutrition__bowl-preview">
          <span class="nutrition__tag">${bowlMeal}</span><h3>Твой боул</h3>
          ${groups.map(group => (bowlSelections[group.key] || []).length ? `<div><b>${group.title}</b><p>${(bowlSelections[group.key] || []).map(esc).join(', ')}</p></div>` : '').join('') || '<p class="nutrition__muted">Выбери ингредиенты слева.</p>'}
          <button class="nutrition__button" data-action="random-bowl">Случайный боул</button>
          <button class="nutrition__button nutrition__button--primary" data-action="save-bowl" ${Object.values(bowlSelections).every(x => !x?.length) ? 'disabled' : ''}>Сохранить в рецепты</button>
        </aside>
      </div>`;
  };

  const tabs = [
    ['products', '', 'Продукты'],
    ['menu', '', 'Меню'],
    ['recipes', '', 'Рецепты'],
    ['treats', '', 'Вкусняшки'],
    ['bowls', '', 'Боулы']
  ];

  const modalHtml = () => {
    if (!modal) return '';
    const recipe = modal.id ? S.recipes.find(x => x.id === modal.id) : null;
    if (modal.type === 'edit') return recipeForm(recipe);
    if (!recipe) return '';
    return `
      <div class="nutrition__view">
        <div class="nutrition__recipe-top"><span class="nutrition__tag">${esc(recipe.meal || 'Блюдо')}</span><button type="button" class="nutrition__icon-btn" data-action="close-modal" title="Закрыть">×</button></div>
        <h3>${esc(recipe.name)}</h3>
        ${recipe.description ? `<p>${esc(recipe.description)}</p>` : ''}
        ${(recipe.ingredients || []).length ? `<h4>Ингредиенты</h4><ul>${recipe.ingredients.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="nutrition__muted">Ингредиенты не указаны.</p>'}
        ${recipe.macros ? `<div class="nutrition__macros">${esc(recipe.macros)}</div>` : ''}
        <div class="nutrition__editor-actions">
          <button type="button" class="nutrition__button" data-action="close-modal">Закрыть</button>
          <button type="button" class="nutrition__button" data-action="edit-recipe" data-id="${recipe.id}">Изменить</button>
          <button type="button" class="nutrition__button nutrition__button--primary" data-action="add-menu" data-id="${recipe.id}">В меню</button>
        </div>
      </div>`;
  };

  function render() {
    const content = {
      products: renderProducts,
      menu: renderMenu,
      recipes: renderRecipes,
      treats: renderTreats,
      bowls: renderBowls
    }[tab]();
    host.innerHTML = `
      <div class="nutrition">
        <h1>Питание</h1><p>Планируй просто. Ешь с удовольствием.</p></div></header>
        <nav class="nutrition__tabs">${tabs.map(([key, icon, label]) => `<button class="${tab === key ? 'is-active' : ''}" data-tab="${key}">${label}</button>`).join('')}</nav>
        <main class="nutrition__content">${content}</main>
        <dialog class="nutrition__modal" data-modal>${modalHtml()}</dialog>
      </div>`;
    if (modal) {
      const dialog = host.querySelector('[data-modal]');
      if (dialog && !dialog.open) dialog.showModal();
    }
  }

  host.addEventListener('click', event => {
    if (event.target.matches('[data-modal]')) {
      const rect = event.target.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
        modal = null;
        render();
      }
      return;
    }
    const tabButton = event.target.closest('[data-tab]');
    if (tabButton) return setTab(tabButton.dataset.tab);
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const { action, id, date, meal, dir } = button.dataset;
    if (action === 'delete-product') S.products = S.products.filter(x => x.id !== id);
    if (action === 'delete-treat') S.treats = S.treats.filter(x => x.id !== id);
    if (action === 'delete-recipe') {
      S.recipes = S.recipes.filter(x => x.id !== id);
      Object.values(S.menu).forEach(day => Object.keys(day || {}).forEach(m => { if (day[m] === id) delete day[m]; }));
    }
    if (action === 'recipe-filter') recipeFilter = button.dataset.filter;
    if (action === 'new-recipe') modal = { type: 'edit', id: null };
    if (action === 'edit-recipe') modal = { type: 'edit', id };
    if (action === 'view-recipe') modal = { type: 'view', id };
    if (action === 'close-modal') modal = null;
    if (action === 'add-menu') {
      const d = todayKey();
      const recipe = S.recipes.find(x => x.id === id);
      const targetMeal = recipe?.meal || 'Обед';
      S.menu[d] ||= {};
      S.menu[d][targetMeal] = id;
      tab = 'menu';
      menuStart = d;
      modal = null;
    }
    if (action === 'clear-meal') {
      if (S.menu[date]) delete S.menu[date][meal];
    }
    if (action === 'week-prev') menuStart = shiftDate(menuStart, -7);
    if (action === 'week-next') menuStart = shiftDate(menuStart, 7);
    if (action === 'move-meal') {
      const next = shiftDate(date, Number(dir));
      const currentId = S.menu[date]?.[meal];
      if (currentId) {
        S.menu[next] ||= {};
        const displaced = S.menu[next][meal];
        S.menu[next][meal] = currentId;
        S.menu[date][meal] = displaced || '';
        if (!S.menu[date][meal]) delete S.menu[date][meal];
      }
    }
    if (action === 'bowl-meal') bowlMeal = meal;
    if (action === 'bowl-type') { bowlType = button.dataset.type; bowlSelections = {}; }
    if (action === 'delete-bowl-ingredient') {
      const group = button.dataset.group;
      const name = button.dataset.name;
      const hiddenKey = `${bowlType}:${group}`;
      S.bowlCustom[group] = (S.bowlCustom[group] || []).filter(x => x !== name);
      S.bowlHidden[hiddenKey] = [...new Set([...(S.bowlHidden[hiddenKey] || []), name])];
      bowlSelections[group] = (bowlSelections[group] || []).filter(x => x !== name);
    }
    if (action === 'random-bowl') {
      const groups = bowlGroupsForType();
      bowlSelections = {};
      groups.forEach(group => {
        const candidates = group.items;
        if (candidates.length) {
          const count = group.key === 'base' || group.key === 'protein' ? 1 : (Math.random() < .65 ? 1 : 2);
          bowlSelections[group.key] = [...candidates].sort(() => Math.random() - .5).slice(0, count);
        }
      });
    }
    if (action === 'save-bowl') {
      const ingredients = bowlGroupsForType().flatMap(group => (bowlSelections[group.key] || []).map(item => `${group.title}: ${item}`));
      S.recipes.push({ id: uid(), name: `Боул (${bowlMeal.toLowerCase()})`, meal: bowlMeal, description: 'Собран в конструкторе боулов.', ingredients, macros: '', source: 'bowl' });
      bowlSelections = {};
      tab = 'recipes';
    }
    const silent = ['view-recipe', 'edit-recipe', 'new-recipe', 'close-modal', 'recipe-filter', 'bowl-meal', 'bowl-type', 'random-bowl', 'week-prev', 'week-next'];
    if (!silent.includes(action)) notify();
    render();
  });

  // Закрытие диалога по Esc / нативно
  host.addEventListener('close', event => {
    if (event.target.matches?.('[data-modal]')) modal = null;
  }, true);

  host.addEventListener('change', event => {
    const input = event.target;
    if (input.dataset.action === 'product-have') {
      const item = S.products.find(x => x.id === input.dataset.id);
      if (item) item.have = input.checked;
      notify(); render();
    }
    if (input.dataset.action === 'choose-meal') {
      const { date, meal } = input.dataset;
      S.menu[date] ||= {};
      if (input.value) S.menu[date][meal] = input.value;
      else delete S.menu[date][meal];
      notify(); render();
    }
    if (input.dataset.action === 'bowl-ingredient') {
      const group = input.dataset.group;
      bowlSelections[group] ||= [];
      if (input.checked && !bowlSelections[group].includes(input.value)) bowlSelections[group].push(input.value);
      if (!input.checked) bowlSelections[group] = bowlSelections[group].filter(x => x !== input.value);
      render();
    }
  });

  host.addEventListener('submit', event => {
    const form = event.target.closest('[data-form]');
    if (!form) return;
    event.preventDefault();
    const fd = new FormData(form);
    if (form.dataset.form === 'product') {
      addProduct(fd.get('name'), fd.get('category'));
    }
    if (form.dataset.form === 'treat') {
      addProduct(fd.get('name'), 'Вкусняшки', true);
    }
    if (form.dataset.form === 'bowl-ingredient') {
      const group = form.dataset.group;
      const name = String(fd.get('name') || '').trim();
      if (name) {
        const hiddenKey = `${bowlType}:${group}`;
        S.bowlHidden[hiddenKey] = (S.bowlHidden[hiddenKey] || []).filter(x => x.toLowerCase() !== name.toLowerCase());
        let exact = bowlGroupsForType().find(g => g.key === group)?.items.find(x => x.toLowerCase() === name.toLowerCase());
        if (!exact) {
          (S.bowlCustom[group] ||= []).push(name);
          exact = name;
        }
        bowlSelections[group] ||= [];
        if (!bowlSelections[group].includes(exact)) bowlSelections[group].push(exact);
      }
      notify(); render();
      return;
    }
    if (form.dataset.form === 'recipe') {
      const recipe = {
        name: String(fd.get('name') || '').trim(),
        meal: fd.get('meal'),
        description: String(fd.get('description') || '').trim(),
        ingredients: String(fd.get('ingredients') || '').split('\n').map(x => x.trim()).filter(Boolean),
        macros: String(fd.get('macros') || '').trim()
      };
      if (!recipe.name) return;
      if (modal?.id) {
        const index = S.recipes.findIndex(x => x.id === modal.id);
        if (index >= 0) S.recipes[index] = { ...S.recipes[index], ...recipe };
      } else {
        S.recipes.push({ id: uid(), ...recipe, source: 'custom' });
      }
      modal = null;
      notify(); render();
    }
  });

  render();
  return {
    state: S,
    render,
    destroy() {
      host.replaceChildren();
    }
  };
}
