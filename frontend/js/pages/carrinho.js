import { api, renderLayout, getToken, escapeHtml, formatPrice, toast, showError } from '../app.js';

await renderLayout();

const list = document.getElementById('cartList');
const totalEl = document.getElementById('summaryTotal');
const itemsEl = document.getElementById('summaryItems');
const checkoutButton = document.getElementById('checkoutButton');

function render(cart) {
  document.querySelector('[data-cart-count]').textContent = String(cart.count);
  itemsEl.textContent = `${cart.count} unidade(s)`;
  totalEl.textContent = formatPrice(cart.total);
  checkoutButton.classList.toggle('disabled', cart.count === 0);
  if (cart.count === 0) {
    checkoutButton.setAttribute('aria-disabled', 'true');
    checkoutButton.style.pointerEvents = 'none';
    checkoutButton.style.opacity = '0.55';
  }

  list.innerHTML = cart.items.length
    ? cart.items.map((item) => `
      <article class="cart-item" data-product="${item.product_id}">
        <a href="/produto.html?slug=${encodeURIComponent(item.slug)}"><img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.name)}"></a>
        <div>
          <h3><a href="/produto.html?slug=${encodeURIComponent(item.slug)}">${escapeHtml(item.name)}</a></h3>
          <div class="price">${formatPrice(item.price)}</div>
          <div class="qty-control" style="margin-top: 10px;">
            <button type="button" data-action="minus">−</button>
            <input type="number" value="${item.quantity}" min="1" max="${item.stock}" data-qty aria-label="Quantidade de ${escapeHtml(item.name)}">
            <button type="button" data-action="plus">+</button>
          </div>
        </div>
        <div class="cart-item-actions">
          <strong>${formatPrice(item.subtotal)}</strong>
          <button class="remove-link" data-action="remove">Remover</button>
        </div>
      </article>`).join('')
    : '<div class="empty-state"><strong>Seu carrinho está vazio.</strong><p>Explore a coleção e escolha suas peças favoritas.</p><a href="/catalogo.html" class="btn btn-primary" style="margin-top: 18px;">Ver catálogo</a></div>';

  list.querySelectorAll('.cart-item').forEach((card) => {
    const productId = Number(card.dataset.product);
    const input = card.querySelector('[data-qty]');
    const update = async (quantity) => {
      if (quantity < 1) return;
      try {
        const updated = await api(`/cart/${productId}`, {
          method: 'PUT',
          body: JSON.stringify({ quantity }),
        });
        render(updated);
      } catch (error) {
        toast(error.message, 'error');
      }
    };
    card.querySelector('[data-action="minus"]').addEventListener('click', () => update(Number(input.value) - 1));
    card.querySelector('[data-action="plus"]').addEventListener('click', () => update(Number(input.value) + 1));
    input.addEventListener('change', () => update(Number(input.value)));
    card.querySelector('[data-action="remove"]').addEventListener('click', async () => {
      try {
        const updated = await api(`/cart/${productId}`, { method: 'DELETE' });
        toast('Item removido do carrinho.');
        render(updated);
      } catch (error) {
        toast(error.message, 'error');
      }
    });
  });
}

if (!getToken()) {
  list.innerHTML = '<div class="empty-state"><strong>Entre para ver seu carrinho.</strong><p>Seu carrinho fica salvo na sua conta.</p><a href="/login.html?redirect=%2Fcarrinho.html" class="btn btn-primary" style="margin-top: 18px;">Entrar</a></div>';
  checkoutButton.style.pointerEvents = 'none';
  checkoutButton.style.opacity = '0.55';
} else {
  try {
    render(await api('/cart'));
  } catch (error) {
    showError(list, error);
  }
}
