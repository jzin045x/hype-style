import { api, renderLayout, escapeHtml, formatPrice, toast, showError } from '../app.js';

const user = await renderLayout();
if (!user || user.role !== 'admin') {
  window.location.replace('/login.html?redirect=%2Fadmin.html');
}

const message = document.getElementById('adminMessage');
const summaryHost = document.getElementById('adminSummary');
const productForm = document.getElementById('productForm');
const productsTable = document.getElementById('productsTable');
const ordersTable = document.getElementById('ordersTable');
const usersTable = document.getElementById('usersTable');
const categorySelect = document.getElementById('productCategory');
const formTitle = document.getElementById('formTitle');
const cancelEdit = document.getElementById('cancelEdit');

let editingId = null;
let productsCache = [];

const notify = (text, type = 'success') => {
  toast(text, type);
  message.innerHTML = `<div class="form-${type === 'error' ? 'error' : 'success'}">${escapeHtml(text)}</div>`;
};

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`panel-${tab.dataset.tab}`).classList.add('active');
  });
});

async function loadSummary() {
  try {
    const data = await api('/admin/summary');
    summaryHost.innerHTML = `
      <div class="stat-card"><span>Produtos</span><strong>${data.products}</strong></div>
      <div class="stat-card"><span>Pedidos</span><strong>${data.orders}</strong></div>
      <div class="stat-card"><span>Faturamento</span><strong style="font-size:22px;">${formatPrice(data.revenue)}</strong></div>
      <div class="stat-card"><span>Usuários</span><strong>${data.users}</strong></div>`;
  } catch (error) {
    showError(summaryHost, error);
  }
}

async function loadCategories() {
  try {
    const categories = await api('/categories');
    categorySelect.innerHTML = categories
      .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  } catch (error) {
    notify(error.message, 'error');
  }
}

async function loadProducts() {
  try {
    productsCache = await api('/admin/products');
    productsTable.innerHTML = `
      <table>
        <thead><tr><th></th><th>Produto</th><th>Categoria</th><th>Preço</th><th>Estoque</th><th>Status</th><th>Ações</th></tr></thead>
        <tbody>${productsCache.map((p) => `
          <tr>
            <td><img src="${escapeHtml(p.image_url)}" alt=""></td>
            <td>${escapeHtml(p.name)}${p.featured ? ' <span class="status">Destaque</span>' : ''}</td>
            <td>${escapeHtml(p.category_name)}</td>
            <td>${formatPrice(p.price)}</td>
            <td>${p.stock}</td>
            <td>${p.active ? 'Ativo' : 'Inativo'}</td>
            <td><div class="table-actions">
              <button class="mini-btn" data-edit="${p.id}">Editar</button>
              <button class="mini-btn danger" data-delete="${p.id}">Excluir</button>
            </div></td>
          </tr>`).join('')}</tbody>
      </table>`;
  } catch (error) {
    showError(productsTable, error);
  }
}

function resetForm() {
  editingId = null;
  productForm.reset();
  formTitle.textContent = 'Novo produto';
  document.getElementById('saveProduct').textContent = 'Salvar produto';
  cancelEdit.hidden = true;
}

productForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(productForm));
  const payload = {
    name: data.name.trim(),
    categoryId: Number(data.categoryId),
    description: data.description.trim(),
    price: Number(data.price),
    stock: Number(data.stock),
    imageUrl: data.imageUrl?.trim() || '',
    badge: data.badge?.trim() || null,
    featured: data.featured === 'true',
    active: data.active === 'true',
  };
  try {
    if (editingId) {
      await api(`/admin/products/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      notify('Produto atualizado.');
    } else {
      await api('/admin/products', { method: 'POST', body: JSON.stringify(payload) });
      notify('Produto criado.');
    }
    resetForm();
    await Promise.all([loadProducts(), loadSummary()]);
  } catch (error) {
    notify(error.message, 'error');
  }
});

cancelEdit.addEventListener('click', resetForm);

productsTable.addEventListener('click', async (event) => {
  const editId = Number(event.target.dataset.edit || 0);
  const deleteId = Number(event.target.dataset.delete || 0);

  if (editId) {
    const product = productsCache.find((p) => p.id === editId);
    if (!product) return;
    editingId = editId;
    productForm.elements.name.value = product.name;
    productForm.elements.categoryId.value = String(product.category_id);
    productForm.elements.description.value = product.description;
    productForm.elements.price.value = product.price;
    productForm.elements.stock.value = product.stock;
    productForm.elements.imageUrl.value = product.image_url;
    productForm.elements.badge.value = product.badge || '';
    productForm.elements.featured.value = product.featured ? 'true' : 'false';
    productForm.elements.active.value = product.active ? 'true' : 'false';
    formTitle.textContent = `Editando: ${product.name}`;
    document.getElementById('saveProduct').textContent = 'Salvar alterações';
    cancelEdit.hidden = false;
    productForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (deleteId) {
    if (!window.confirm('Excluir este produto? Esta ação não pode ser desfeita.')) return;
    try {
      await api(`/admin/products/${deleteId}`, { method: 'DELETE' });
      notify('Produto excluído.');
      await Promise.all([loadProducts(), loadSummary()]);
    } catch (error) {
      notify(error.message, 'error');
    }
  }
});

async function loadOrders() {
  try {
    const orders = await api('/admin/orders');
    const statusOptions = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];
    ordersTable.innerHTML = `
      <table>
        <thead><tr><th>#</th><th>Cliente</th><th>Data</th><th>Itens</th><th>Total</th><th>Status</th></tr></thead>
        <tbody>${orders.map((o) => `
          <tr>
            <td>#${o.id}</td>
            <td>${escapeHtml(o.customer)}</td>
            <td>${new Date(o.created_at).toLocaleDateString('pt-BR')}</td>
            <td>${o.item_types}</td>
            <td>${formatPrice(o.total)}</td>
            <td><select data-order="${o.id}" class="mini-btn" style="background:#0e1119;color:#fff;border:1px solid #263044;">
              ${statusOptions.map((s) => `<option value="${s}" ${o.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select></td>
          </tr>`).join('')}</tbody>
      </table>`;
  } catch (error) {
    showError(ordersTable, error);
  }
}

ordersTable.addEventListener('change', async (event) => {
  const id = event.target.dataset.order;
  if (!id) return;
  try {
    await api(`/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: event.target.value }),
    });
    notify('Status atualizado.');
  } catch (error) {
    notify(error.message, 'error');
  }
});

async function loadUsers() {
  try {
    const users = await api('/admin/users');
    usersTable.innerHTML = `
      <table>
        <thead><tr><th>#</th><th>Nome</th><th>E-mail</th><th>Pedidos</th><th>Perfil</th><th>Ações</th></tr></thead>
        <tbody>${users.map((u) => `
          <tr>
            <td>#${u.id}</td>
            <td>${escapeHtml(u.name)}</td>
            <td>${escapeHtml(u.email)}</td>
            <td>${u.orders}</td>
            <td><select data-user="${u.id}" class="mini-btn" style="background:#0e1119;color:#fff;border:1px solid #263044;">
              <option value="customer" ${u.role === 'customer' ? 'selected' : ''}>Cliente</option>
              <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
            </select></td>
            <td><button class="mini-btn danger" data-remove-user="${u.id}">Excluir</button></td>
          </tr>`).join('')}</tbody>
      </table>`;
  } catch (error) {
    showError(usersTable, error);
  }
}

usersTable.addEventListener('change', async (event) => {
  const id = event.target.dataset.user;
  if (!id) return;
  try {
    await api(`/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role: event.target.value }),
    });
    notify('Perfil atualizado.');
  } catch (error) {
    notify(error.message, 'error');
  }
});

usersTable.addEventListener('click', async (event) => {
  const id = Number(event.target.dataset.removeUser || 0);
  if (!id) return;
  if (!window.confirm('Excluir este usuário?')) return;
  try {
    await api(`/admin/users/${id}`, { method: 'DELETE' });
    notify('Usuário excluído.');
    await Promise.all([loadUsers(), loadSummary()]);
  } catch (error) {
    notify(error.message, 'error');
  }
});

await Promise.all([loadSummary(), loadCategories(), loadProducts(), loadOrders(), loadUsers()]);
