import { api, renderLayout, renderProductCard, escapeHtml, showError } from '../app.js';

await renderLayout();

const grid = document.getElementById('featuredGrid');
const strip = document.getElementById('categoryStrip');

try {
  const products = await api('/products?featured=1');
  grid.innerHTML = products.length
    ? products.slice(0, 4).map(renderProductCard).join('')
    : '<div class="empty-state">Em breve novidades em destaque.</div>';
} catch (error) {
  showError(grid, error);
}

try {
  const categories = await api('/categories');
  strip.innerHTML = categories.map((category) => `
    <a class="category-card" href="/catalogo.html?categoria=${encodeURIComponent(category.slug)}">
      <strong>${escapeHtml(category.name)}</strong>
      <span>${category.total} peças</span>
    </a>`).join('');
} catch (error) {
  showError(strip, error);
}
