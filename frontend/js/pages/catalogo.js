import { api, renderLayout, renderProductCard, escapeHtml, showError } from '../app.js';

await renderLayout();

const params = new URLSearchParams(window.location.search);
const state = {
  category: params.get('categoria') || '',
  search: params.get('q') || '',
  sort: params.get('ordem') || 'recent',
};

const filters = document.getElementById('categoryFilters');
const grid = document.getElementById('productGrid');
const searchInput = document.getElementById('searchInput');
const sortSelect = document.getElementById('sortSelect');
const resultsCount = document.getElementById('resultsCount');

searchInput.value = state.search;
sortSelect.value = state.sort;

try {
  const categories = await api('/categories');
  filters.innerHTML = `
    <a href="/catalogo.html" class="${state.category ? '' : 'active'}">Todos <span>${categories.reduce((sum, c) => sum + Number(c.total), 0)}</span></a>
    ${categories.map((category) => `
      <a href="/catalogo.html?categoria=${encodeURIComponent(category.slug)}"
         class="${state.category === category.slug ? 'active' : ''}">
        ${escapeHtml(category.name)} <span>${category.total}</span>
      </a>`).join('')}`;
} catch (error) {
  showError(filters, error);
}

function syncUrl() {
  const next = new URLSearchParams();
  if (state.category) next.set('categoria', state.category);
  if (state.search) next.set('q', state.search);
  if (state.sort !== 'recent') next.set('ordem', state.sort);
  const query = next.toString();
  history.replaceState(null, '', `/catalogo.html${query ? `?${query}` : ''}`);
}

async function loadProducts() {
  const query = new URLSearchParams();
  if (state.category) query.set('category', state.category);
  if (state.search) query.set('q', state.search);
  if (state.sort !== 'recent') query.set('sort', state.sort);

  grid.innerHTML = '<div class="loading">Carregando produtos...</div>';
  try {
    const products = await api(`/products?${query.toString()}`);
    resultsCount.textContent = `${products.length} produto(s)`;
    grid.innerHTML = products.length
      ? products.map(renderProductCard).join('')
      : '<div class="empty-state"><strong>Nenhum produto encontrado.</strong><p>Tente outra busca ou categoria.</p></div>';
  } catch (error) {
    showError(grid, error);
  }
}

let debounce;
searchInput.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(() => {
    state.search = searchInput.value.trim();
    syncUrl();
    loadProducts();
  }, 300);
});

sortSelect.addEventListener('change', () => {
  state.sort = sortSelect.value;
  syncUrl();
  loadProducts();
});

await loadProducts();
