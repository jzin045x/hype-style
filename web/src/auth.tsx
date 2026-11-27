import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  api, clearToken, getToken, setToken,
  renderApi, clearRenderToken, getRenderToken, getRenderUser, RENDER_BASE_URL,
  type RegisterFlags, type RenderUsuario, type User,
} from './api';

function userFromRender(usuario: RenderUsuario): User {
  return {
    id: 0,
    name: usuario.nome,
    email: usuario.email,
    // A elevação administrativa só acontece em /admin-login. Um campo remoto
    // não pode transformar a sessão em admin e depois quebrar no backend.
    role: 'customer',
    // Conta do Render não tem data de nascimento: não presume maioridade.
    missingBirthDate: true,
    needsGuardianAuthorization: true,
  };
}

// Quem entra pelo Render tambem precisa de um token local para usar
// carrinho, checkout e pedidos. O backend local valida o token do Render.
// Quando ele responde, /auth/me traz as flags de idade calculadas no servidor.
async function liberarCompras(usuario: RenderUsuario): Promise<User | null> {
  try {
    const local = await api.loginComRender(usuario.nome, usuario.email);
    setToken(local.token);
    try {
      return { ...(await api.me()), role: 'customer' };
    } catch {
      return null;
    }
  } catch {
    // Backend local fora: a sessao do Render continua valendo.
    return null;
  }
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  adminLogin: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
    dropAlerts?: boolean,
    flags?: RegisterFlags,
  ) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      const renderUser = getRenderUser();
      if (getRenderToken() && renderUser) {
        // Garante o token local antes de liberar a interface (carrinho usa ele).
        const local = await liberarCompras(renderUser);
        if (active) setUser(local ?? userFromRender(renderUser));
        if (active) setLoading(false);
        return;
      }
      if (getRenderToken() && !renderUser) clearRenderToken();

      if (!getToken()) {
        if (active) setLoading(false);
        return;
      }
      try {
        const current = await api.me();
        if (active) setUser(current);
      } catch {
        clearToken();
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    // Ponte Render: ativa em prod/same-origin, ou em dev só quando URL explícita.
    const canUseRenderBridge = !!RENDER_BASE_URL || !import.meta.env.DEV;
    if (canUseRenderBridge) {
      try {
        const result = await renderApi.login(email, password);
        if (result?.usuario) {
          const local = await liberarCompras(result.usuario);
          setUser(local ?? userFromRender(result.usuario));
        }
        return;
      } catch {
        clearRenderToken();
      }
    }
    const result = await api.login(email, password);
    setToken(result.token);
    setUser(result.user);
  }, []);

  const adminLogin = useCallback(async (email: string, password: string) => {
    const result = await api.adminLogin(email.trim(), password);
    // Só troca a sessão depois que o backend validou as credenciais: um erro
    // de senha não pode derrubar o login comum do visitante.
    clearRenderToken();
    setToken(result.token);
    setUser(result.user);
  }, []);

  const register = useCallback(async (
    name: string,
    email: string,
    password: string,
    dropAlerts = false,
    flags?: RegisterFlags,
  ) => {
    const canUseRenderBridge = !!RENDER_BASE_URL || !import.meta.env.DEV;
    if (canUseRenderBridge) {
      try {
        const result = await renderApi.cadastrar({ nome: name, email, senha: password });
        if (result?.usuario) {
          const local = await liberarCompras(result.usuario);
          setUser(local ?? userFromRender(result.usuario));
        }
      } catch {
        clearRenderToken();
        const result = await api.register(name, email, password, flags);
        setToken(result.token);
        setUser(result.user);
      }
    } else {
      const result = await api.register(name, email, password, flags);
      setToken(result.token);
      setUser(result.user);
    }
    // Preferências opcionais do cadastro: o Render não recebe esses campos,
    // então elas são gravadas no perfil local nos dois caminhos de cadastro.
    if (dropAlerts || flags) {
      try {
        const atualizado = await api.saveProfile({
          ...(dropAlerts ? { dropAlerts: true } : {}),
          ...(flags ?? {}),
        });
        setUser((atual) => (atual ? { ...atual, ...atualizado, role: atual.role } : atualizado));
      } catch { /* preferência opcional */ }
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const perfil = await api.profile();
      // /profile devolve o papel do banco; a elevação do painel vive no token.
      // Mantém o papel atual para não derrubar o Admin após recarregar.
      setUser((atual) => (atual ? { ...atual, ...perfil, role: atual.role } : atual));
    } catch { /* mantém a sessão atual */ }
  }, []);

  const logout = useCallback(() => {
    clearToken();
    clearRenderToken();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, adminLogin, register, logout, refreshUser, isAdmin: user?.role === 'admin' }),
    [user, loading, login, adminLogin, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return context;
}
