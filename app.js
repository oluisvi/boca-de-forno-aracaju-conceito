(() => {
  const data = window.BOCA_MENU || [];
  const frameMode = new URLSearchParams(location.search).has('frame');
  if (frameMode) document.documentElement.classList.add('frame-mode');
  const grid = document.querySelector('#menu-grid');
  const categoriesEl = document.querySelector('#categories');
  const search = document.querySelector('#search');
  const count = document.querySelector('#result-count');
  const empty = document.querySelector('#empty-state');
  const clearFilter = document.querySelector('#clear-filter');
  const basketDock = document.querySelector('#basket-dock');
  const basketSheet = document.querySelector('#basket-sheet');
  const backdrop = document.querySelector('#sheet-backdrop');
  const selected = new Map();
  const categories = ['Todas', ...new Set(data.map(item => item.category))];
  let activeCategory = 'Todas';
  let previousFocus = null;

  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const priceText = price => price === 'Consultar' ? 'Consulte' : price;

  function drawCategories() {
    categoriesEl.innerHTML = categories.map(category => `<button class="category-button" type="button" data-category="${escapeHTML(category)}" aria-pressed="${category === activeCategory}">${escapeHTML(category)}</button>`).join('');
  }

  function drawMenu() {
    const term = search.value.trim().toLocaleLowerCase('pt-BR');
    const filtered = data.filter(item => (activeCategory === 'Todas' || item.category === activeCategory) && (!term || `${item.name} ${item.category} ${item.detail} ${item.tags}`.toLocaleLowerCase('pt-BR').includes(term)));
    const visible = frameMode ? filtered.slice(0, 8) : filtered;
    grid.innerHTML = visible.map((item, index) => {
      const key = data.indexOf(item);
      return `<article class="menu-item"><h3>${escapeHTML(item.name)}</h3><span class="item-price">${escapeHTML(priceText(item.price))}</span><p>${escapeHTML(item.detail)}</p><button type="button" data-add="${key}" aria-label="Adicionar ${escapeHTML(item.name)} à seleção">+ adicionar à seleção</button></article>`;
    }).join('');
    count.textContent = `${filtered.length} ${filtered.length === 1 ? 'opção' : 'opções'}${activeCategory !== 'Todas' ? ` · ${activeCategory}` : ''}`;
    empty.hidden = filtered.length !== 0;
    grid.hidden = filtered.length === 0;
    clearFilter.hidden = !search.value && activeCategory === 'Todas';
  }

  function basketSize() { return [...selected.values()].reduce((sum, quantity) => sum + quantity, 0); }
  function updateBasket() {
    const total = basketSize();
    basketDock.hidden = total === 0;
    document.querySelector('#basket-count').textContent = total;
    document.querySelector('#mobile-count').textContent = total;
    const rows = [...selected.entries()].map(([index, quantity]) => {
      const item = data[index];
      return `<div class="basket-row"><div><b>${escapeHTML(item.name)}</b><small>${escapeHTML(priceText(item.price))} · confirmar disponibilidade</small></div><div class="quantity-controls"><button type="button" data-quantity="${index}" data-delta="-1" aria-label="Remover uma unidade de ${escapeHTML(item.name)}">−</button><span>${quantity}</span><button type="button" data-quantity="${index}" data-delta="1" aria-label="Adicionar uma unidade de ${escapeHTML(item.name)}">+</button></div></div>`;
    }).join('');
    document.querySelector('#basket-items').innerHTML = rows || '<p class="empty-basket">Sua seleção está vazia.</p>';
    const message = [...selected.entries()].map(([index, quantity]) => `${quantity}x ${data[index].name} (${priceText(data[index].price)})`).join('\n');
    const body = message ? `Olá! Encontrei estes itens no cardápio da Boca de Forno e queria confirmar disponibilidade e fazer uma consulta:\n\n${message}\n\nObrigado!` : 'Olá! Gostaria de consultar o cardápio da Boca de Forno.';
    document.querySelector('#send-basket').href = `https://wa.me/5579996801400?text=${encodeURIComponent(body)}`;
  }

  function openBasket() {
    if (!basketSize()) return;
    previousFocus = document.activeElement;
    basketSheet.hidden = false;
    backdrop.hidden = false;
    document.body.classList.add('sheet-open');
    document.querySelector('#close-basket').focus();
  }
  function closeBasket() {
    basketSheet.hidden = true;
    backdrop.hidden = true;
    document.body.classList.remove('sheet-open');
    previousFocus?.focus?.();
  }

  drawCategories();
  drawMenu();
  updateBasket();
  categoriesEl.addEventListener('click', event => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    activeCategory = button.dataset.category;
    drawCategories();
    drawMenu();
  });
  search.addEventListener('input', drawMenu);
  document.querySelector('#clear-filter').addEventListener('click', () => { search.value = ''; activeCategory = 'Todas'; drawCategories(); drawMenu(); search.focus(); });
  document.querySelector('#empty-reset').addEventListener('click', () => { search.value = ''; activeCategory = 'Todas'; drawCategories(); drawMenu(); });
  grid.addEventListener('click', event => {
    const button = event.target.closest('[data-add]');
    if (!button) return;
    const key = button.dataset.add;
    selected.set(key, (selected.get(key) || 0) + 1);
    updateBasket();
    const label = button.textContent;
    button.textContent = 'Adicionado ✓';
    window.setTimeout(() => { if (button.isConnected) button.textContent = label; }, 900);
  });
  document.querySelector('#basket-items').addEventListener('click', event => {
    const button = event.target.closest('[data-quantity]');
    if (!button) return;
    const key = button.dataset.quantity;
    const next = (selected.get(key) || 0) + Number(button.dataset.delta);
    if (next <= 0) selected.delete(key); else selected.set(key, next);
    updateBasket();
    if (!basketSize()) closeBasket();
  });
  document.querySelector('#open-basket').addEventListener('click', openBasket);
  document.querySelector('#mobile-basket').addEventListener('click', openBasket);
  document.querySelector('#close-basket').addEventListener('click', closeBasket);
  backdrop.addEventListener('click', closeBasket);
  document.querySelector('#clear-basket').addEventListener('click', () => { selected.clear(); updateBasket(); closeBasket(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !basketSheet.hidden) closeBasket();
    if (event.key === '/' && !/input|textarea/i.test(document.activeElement.tagName)) { event.preventDefault(); search.focus(); }
  });
  document.querySelectorAll('[data-open-category]').forEach(link => link.addEventListener('click', () => {
    const category = link.dataset.openCategory;
    activeCategory = categories.includes(category) ? category : 'Todas';
    drawCategories(); drawMenu();
  }));
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('#main-nav');
  navToggle.addEventListener('click', () => {
    const open = navToggle.getAttribute('aria-expanded') !== 'true';
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    nav.classList.toggle('is-open', open);
  });
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) { nav.classList.remove('is-open'); navToggle.setAttribute('aria-expanded','false'); navToggle.setAttribute('aria-label','Abrir menu'); }
  });
})();
