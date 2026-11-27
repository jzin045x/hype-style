import { api, renderLayout, getToken, escapeHtml, formatPrice, showError } from '../app.js';

await renderLayout();

const list = document.getElementById('orderList');
const detail = document.getElementById('orderDetail');
const orderId = new URLSearchParams(window.location.search).get('pedido');

const statusLabel = {
  pending: 'Aguardando pagamento',
  paid: 'Pago',
  shipped: 'Enviado',
  delivered: 'Entregue',
  cancelled: 'Cancelado',
};

if (!getToken()) {
  list.innerHTML = '<div class="empty-state"><strong>Entre para ver seus pedidos.</strong><a class="btn btn-primary" style="margin-top:18px;" href="/login.html?redirect=%2Fpedidos.html">Entrar</a></div>';
} else {
  if (orderId) {
    try {
      const order = await api(`/orders/${encodeURIComponent(orderId)}`);
      detail.innerHTML = `
        <div class="order-card" style="border-color: var(--blue); margin-bottom: 24px;">
          <div class="order-top">
            <div><span class="eyebrow">Pedido confirmado</span><strong>Pedido #${order.id}</strong></div>
            <span class="status ${escapeHtml(order.status)}">${escapeHtml(statusLabel[order.status] || order.status)}</span>
          </div>
          <div class="order-items">
            ${order.items.map((item) => `
              <div><span>${escapeHtml(item.product_name)} × ${item.quantity}</span><span>${formatPrice(item.unit_price)}</span></div>
            `).join('')}
            <div style="color: var(--white); font-weight: 800; margin-top: 8px;">
              <span>Total</span><span>${formatPrice(order.total)}</span>
            </div>
          </div>
          <p class="muted" style="margin: 14px 0 0; font-size: 13px;">
            Entrega: ${escapeHtml(order.shipping_address)}, ${escapeHtml(order.shipping_city)} - ${escapeHtml(order.shipping_zip)}
            · Pagamento: ${escapeHtml(order.payment_method)}
          </p>
        </div>`;
    } catch (error) {
      detail.innerHTML = `<div class="form-error">${escapeHtml(error.message)}</div>`;
    }
  }

  try {
    const orders = await api('/orders/my');
    list.innerHTML = orders.length
      ? orders.map((order) => `
        <article class="order-card">
          <div class="order-top">
            <div>
              <strong>Pedido #${order.id}</strong>
              <div class="muted" style="font-size: 12px;">${new Date(order.created_at).toLocaleString('pt-BR')}</div>
            </div>
            <div style="display:flex;gap:12px;align-items:center;">
              <span class="status ${escapeHtml(order.status)}">${escapeHtml(statusLabel[order.status] || order.status)}</span>
              <strong>${formatPrice(order.total)}</strong>
            </div>
          </div>
          <div class="order-items">
            <div><span>${order.items} unidade(s) · ${order.item_types} tipo(s) de produto</span>
            <a href="/pedidos.html?pedido=${order.id}" style="color: var(--blue-light);">Ver detalhes →</a></div>
          </div>
        </article>`).join('')
      : '<div class="empty-state"><strong>Você ainda não fez pedidos.</strong><p>Que tal conferir a coleção?</p><a class="btn btn-primary" style="margin-top:18px;" href="/catalogo.html">Ver catálogo</a></div>';
  } catch (error) {
    showError(list, error);
  }
}
