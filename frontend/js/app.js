// ============================================
// HYPE STYLE - utilitários, API e layout comum
// ============================================

const TOKEN_KEY = 'hype_style_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`/api${path}`, { ...options, headers });
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok) {
    const error = new Error(data?.error || 'Não foi possível concluir a solicitação.');
    error.status = response.status;
    throw error;
  }
  return data;
}

export const formatPrice = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value));

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function toast(message, type = 'success') {
  document.querySelector('.toast')?.remove();
  const element = document.createElement('div');
  element.className = `toast toast-${type}`;
  element.textContent = message;
  document.body.appendChild(element);
  setTimeout(() => element.remove(), 3600);
}

export function requireLogin() {
  if (!getToken()) {
    toast('Entre na sua conta para continuar.', 'error');
    setTimeout(() => { window.location.href = '/login.html'; }, 900);
    return false;
  }
  return true;
}

export function renderProductCard(product) {
  return `
    <article class="product-card">
      <a href="/produto.html?slug=${encodeURIComponent(product.slug)}" class="product-image">
        <img src="${escapeHtml(product.image_url)}" alt="${escapeHtml(product.name)}" loading="lazy">
        ${product.badge ? `<span class="badge">${escapeHtml(product.badge)}</span>` : ''}
      </a>
      <div class="product-body">
        <span class="product-category">${escapeHtml(product.category_name || '')}</span>
        <h3><a href="/produto.html?slug=${encodeURIComponent(product.slug)}">${escapeHtml(product.name)}</a></h3>
        <div class="product-footer">
          <strong>${formatPrice(product.price)}</strong>
          <a class="round-link" href="/produto.html?slug=${encodeURIComponent(product.slug)}" aria-label="Ver ${escapeHtml(product.name)}">→</a>
        </div>
      </div>
    </article>`;
}

export function showError(container, error) {
  container.innerHTML = `<div class="empty-state"><strong>Não foi possível carregar.</strong><p>${escapeHtml(error.message)}</p></div>`;
}

const icons = {
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h2.5l2.3 12h11.4l2.1-8.5H6.2"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.2-3.8 4-5.6 7.5-5.6s6.3 1.8 7.5 5.6"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/></svg>',
};

function headerHtml() {
  return `
  <header class="site-header">
    <div class="container header-inner">
      <a href="/index.html" class="brand" aria-label="HYPE STYLE - início">
        <img src="/assets/logo-oficial.jpg" alt="HYPE STYLE">
      </a>
      <button class="menu-toggle" id="menuToggle" aria-label="Abrir menu">${icons.menu}</button>
      <nav class="main-nav" id="mainNav">
        <a href="/index.html" data-nav="home">Início</a>
        <a href="/catalogo.html" data-nav="catalogo">Catálogo</a>
        <a href="/pedidos.html" data-nav="pedidos">Meus pedidos</a>
        <a href="/admin.html" data-nav="admin" data-admin hidden>Admin</a>
      </nav>
      <div class="header-actions">
        <div data-guest class="guest-links">
          <a href="/login.html" class="icon-link">${icons.user}<span>Entrar</span></a>
          <a href="/cadastro.html" class="btn btn-sm btn-outline">Cadastrar</a>
        </div>
        <div data-auth class="auth-links" hidden>
          <span class="user-name" data-user-name></span>
          <button class="logout-btn" data-logout>Sair</button>
        </div>
        <a href="/carrinho.html" class="cart-link" aria-label="Carrinho">
          ${icons.cart}<span class="cart-count" data-cart-count>0</span>
        </a>
      </div>
    </div>
  </header>`;
}

function footerHtml() {
  return `
  <footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <img src="/assets/logo-oficial.jpg" alt="HYPE STYLE">
        <p>Moda streetwear para quem não tem medo de se destacar. Atitude em cada peça.</p>
      </div>
      <div>
        <h4>Navegação</h4>
        <a href="/index.html">Início</a>
        <a href="/catalogo.html">Catálogo</a>
        <a href="/pedidos.html">Meus pedidos</a>
      </div>
      <div>
        <h4>Categorias</h4>
        <a href="/catalogo.html?categoria=camisetas">Camisetas</a>
        <a href="/catalogo.html?categoria=moletons">Moletons</a>
        <a href="/catalogo.html?categoria=jaquetas">Jaquetas</a>
        <a href="/catalogo.html?categoria=acessorios">Acessórios</a>
      </div>
      <div>
        <h4>Contato</h4>
        <p>contato@hypestyle.com.br</p>
        <p>São Paulo - Brasil</p>
        <p>Seg a Sex, 9h às 18h</p>
      </div>
    </div>
    <div class="container footer-bottom">
      <span>© ${new Date().getFullYear()} HYPE STYLE. Todos os direitos reservados.</span>
      <span>Feito com atitude.</span>
    </div>
  </footer>`;
}

export async function renderLayout() {
  const headerHost = document.getElementById('site-header');
  const footerHost = document.getElementById('site-footer');
  if (headerHost) headerHost.innerHTML = headerHtml();
  if (footerHost) footerHost.innerHTML = footerHtml();

  document.getElementById('menuToggle')?.addEventListener('click', () => {
    document.getElementById('mainNav')?.classList.toggle('open');
  });

  document.querySelector('[data-logout]')?.addEventListener('click', () => {
    clearToken();
    window.location.href = '/index.html';
  });

  const page = document.body.dataset.page || 'home';
  document.querySelector(`[data-nav="${page}"]`)?.classList.add('active');

  if (!getToken()) return null;

  try {
    const user = await api('/auth/me');
    document.querySelectorAll('[data-guest]').forEach((el) => { el.hidden = true; });
    document.querySelectorAll('[data-auth]').forEach((el) => { el.hidden = false; });
    const name = document.querySelector('[data-user-name]');
    if (name) name.textContent = user.name.split(' ')[0];
    if (user.role === 'admin') {
      document.querySelectorAll('[data-admin]').forEach((el) => { el.hidden = false; });
    }
    const cart = await api('/cart');
    const badge = document.querySelector('[data-cart-count]');
    if (badge) badge.textContent = String(cart.count);
    return user;
  } catch {
    clearToken();
    return null;
  }
}
