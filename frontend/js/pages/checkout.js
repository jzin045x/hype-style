import { api, renderLayout, getToken, escapeHtml, formatPrice, showError } from '../app.js';

const user = await renderLayout();
const form = document.getElementById('checkoutForm');
const summary = document.getElementById('checkoutSummary');
const message = document.getElementById('checkoutMessage');
const submit = document.getElementById('submitOrder');

if (user) {
  form.elements.customerName.value = user.name;
  form.elements.customerEmail.value = user.email;
}

let cart = null;

try {
  if (getToken()) {
    cart = await api('/cart');
    summary.innerHTML = `
      ${cart.items.map((item) => `
        <div class="summary-line"><span>${escapeHtml(item.name)} × ${item.quantity}</span><span>${formatPrice(item.subtotal)}</span></div>
      `).join('') || '<div class="summary-line">Carrinho vazio</div>'}
      <div class="summary-line"><span>Frete</span><span class="text-blue">Grátis</span></div>
      <div class="summary-line total"><span>Total</span><span>${formatPrice(cart.total)}</span></div>`;
    if (!cart.items.length) {
      submit.disabled = true;
      message.innerHTML = '<div class="form-error">Seu carrinho está vazio. <a href="/catalogo.html" style="text-decoration:underline;">Escolha produtos</a> antes de finalizar.</div>';
    }
  } else {
    summary.innerHTML = '<div class="empty-state">Entre na sua conta para finalizar.</div>';
    submit.disabled = true;
  }
} catch (error) {
  showError(summary, error);
  submit.disabled = true;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.innerHTML = '';
  if (!cart || !cart.items.length) return;

  submit.disabled = true;
  submit.textContent = 'Processando...';
  const data = Object.fromEntries(new FormData(form));
  try {
    const order = await api('/orders', { method: 'POST', body: JSON.stringify(data) });
    document.querySelector('[data-cart-count]').textContent = '0';
    window.location.href = `/pedidos.html?pedido=${order.id}`;
  } catch (error) {
    message.innerHTML = `<div class="form-error">${escapeHtml(error.message)}</div>`;
    submit.disabled = false;
    submit.textContent = 'Confirmar pedido';
  }
});
