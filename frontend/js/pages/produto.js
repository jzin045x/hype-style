import { api, renderLayout, renderProductCard, escapeHtml, formatPrice, toast, requireLogin, showError } from '../app.js';

await renderLayout();

const slug = new URLSearchParams(window.location.search).get('slug');
const host = document.getElementById('productDetail');
const related = document.getElementById('relatedGrid');

if (!slug) {
  host.innerHTML = '<div class="empty-state"><strong>Produto não informado.</strong><p>Volte ao catálogo para escolher uma peça.</p></div>';
} else {
  try {
    const product = await api(`/products/${encodeURIComponent(slug)}`);
    document.title = `${product.name} | HYPE STYLE`;
    host.innerHTML = `
      <div class="detail-image">
        <img src="${escapeHtml(product.image_url)}" alt="${escapeHtml(product.name)}">
      </div>
      <div class="detail-info">
        <span class="eyebrow">${escapeHtml(product.category_name)}</span>
        <h1>${escapeHtml(product.name)}</h1>
        <div class="detail-price">${formatPrice(product.price)}</div>
        <p class="detail-description">${escapeHtml(product.description)}</p>
        <div class="detail-meta">
          ${product.badge ? `<span>${escapeHtml(product.badge)}</span>` : ''}
          <span>Streetwear</span>
          <span>Alta qualidade</span>
        </div>
        <div class="qty-row">
          <div class="qty-control">
            <button type="button" id="qtyMinus" aria-label="Diminuir">−</button>
            <input type="number" id="qtyInput" value="1" min="1" max="${product.stock}" aria-label="Quantidade">
            <button type="button" id="qtyPlus" aria-label="Aumentar">+</button>
          </div>
          <span class="stock-note">${product.stock} unidade(s) em estoque</span>
        </div>
        <button class="btn btn-primary" id="addToCart">Adicionar ao carrinho</button>
      </div>`;

    const qtyInput = document.getElementById('qtyInput');
    document.getElementById('qtyMinus').addEventListener('click', () => {
      qtyInput.value = Math.max(1, Number(qtyInput.value) - 1);
    });
    document.getElementById('qtyPlus').addEventListener('click', () => {
      qtyInput.value = Math.min(product.stock, Number(qtyInput.value) + 1);
    });
    document.getElementById('addToCart').addEventListener('click', async () => {
      if (!requireLogin()) return;
      const quantity = Number(qtyInput.value);
      if (quantity < 1 || quantity > product.stock) {
        toast(`Quantidade inválida. Máximo: ${product.stock}.`, 'error');
        return;
      }
      try {
        await api('/cart', { method: 'POST', body: JSON.stringify({ productId: product.id, quantity }) });
        toast('Produto adicionado ao carrinho!');
        const cart = await api('/cart');
        document.querySelector('[data-cart-count]').textContent = String(cart.count);
      } catch (error) {
        toast(error.message, 'error');
      }
    });

    try {
      const sameCategory = await api(`/products?category=${encodeURIComponent(product.category_slug)}`);
      const others = sameCategory.filter((item) => item.id !== product.id).slice(0, 4);
      related.innerHTML = others.length
        ? others.map(renderProductCard).join('')
        : '<div class="empty-state">Você já viu todas as peças desta categoria.</div>';
    } catch {
      related.innerHTML = '';
    }
  } catch (error) {
    showError(host, error);
    related.innerHTML = '';
  }
}
