import { api, renderLayout, setToken, escapeHtml, toast } from '../app.js';

await renderLayout();

const form = document.getElementById('authForm');
const message = document.getElementById('formMessage');
const mode = document.body.dataset.auth;
const redirect = new URLSearchParams(window.location.search).get('redirect');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  message.innerHTML = '';
  const data = Object.fromEntries(new FormData(form));

  if (mode === 'register' && data.password !== data.confirm) {
    message.innerHTML = '<div class="form-error">As senhas não coincidem.</div>';
    return;
  }

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Aguarde...';

  try {
    const payload = mode === 'register'
      ? { name: data.name, email: data.email, password: data.password }
      : { email: data.email, password: data.password };
    const result = await api(`/auth/${mode === 'register' ? 'register' : 'login'}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setToken(result.token);
    toast(mode === 'register' ? 'Conta criada com sucesso!' : 'Você entrou na sua conta.');
    const target = redirect && redirect.startsWith('/') ? redirect : '/index.html';
    setTimeout(() => { window.location.href = target; }, 600);
  } catch (error) {
    message.innerHTML = `<div class="form-error">${escapeHtml(error.message)}</div>`;
    button.disabled = false;
    button.textContent = mode === 'register' ? 'Criar minha conta' : 'Entrar na conta';
  }
});
