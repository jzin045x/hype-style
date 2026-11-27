import { lazy, Suspense, type ReactElement } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './Layout';
import { useSiteConfig } from './site-config';
import { AccessibilityProvider } from './accessibility';
import { AuthProvider, useAuth } from './auth';
import { CartProvider } from './cart';
import { ContentProvider } from './content';
import { SiteConfigProvider } from './site-config';
import { SeasonalProvider } from './seasonal';
import { ToastProvider } from './toast';
import { Home } from './screens/Home';
import { Catalog } from './screens/Catalog';
import { ProductScreen } from './screens/Product';
import { AuthScreen } from './screens/Auth';
import { CartScreen } from './screens/Cart';
import { CanceladosScreen, OrderDetailScreen, OrdersScreen } from './screens/Orders';
import { AboutScreen } from './screens/About';
import { RedeSocialScreen } from './screens/RedeSocial';
import { NossaEquipeScreen } from './screens/NossaEquipe';
import { WishlistScreen } from './screens/Wishlist';
import { ProfileScreen } from './screens/Profile';
import { GuardianAuthorizationScreen } from './screens/GuardianAuthorization';
import { HypeFindScreen } from './screens/HypeFind';
import { ForgotPasswordScreen } from './screens/ForgotPassword';
import { ResetPasswordScreen } from './screens/ResetPassword';
import { CustomPageScreen } from './screens/CustomPage';
import { EmptyView, LoadingView } from './components';
import { View } from 'react-native';
import { s } from './theme';

const AdminScreen = lazy(() => import('./screens/Admin').then((mod) => ({ default: mod.AdminScreen })));
const CheckoutScreen = lazy(() => import('./screens/Checkout').then((mod) => ({ default: mod.CheckoutScreen })));

function FeatureGate({ feature, children }: { feature: string; children: ReactElement }) {
  const { config } = useSiteConfig();
  const features: any = config.features ?? {};
  if (features[feature] === false) {
    return <View style={[s.container, { paddingVertical: 80 }]}><EmptyView title="Recurso indisponível" text="Este recurso está desativado no momento." /></View>;
  }
  return children;
}

function AppRoutes() {
  const { loading } = useAuth();
  if (loading) return <View style={[s.container, { paddingVertical: 80 }]}><LoadingView /></View>;
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/catalogo" element={<Catalog />} />
        <Route path="/novidades" element={<Catalog mode="novidades" />} />
        <Route path="/vestuario" element={<Catalog mode="vestuario" />} />
        <Route path="/acessorios" element={<Catalog mode="acessorios" />} />
        <Route path="/produto/:slug" element={<ProductScreen />} />
        <Route path="/login" element={<FeatureGate feature="login"><AuthScreen mode="login" /></FeatureGate>} />
        <Route path="/admin-login" element={<AuthScreen mode="admin" />} />
        <Route path="/cadastro" element={<FeatureGate feature="login"><AuthScreen mode="register" /></FeatureGate>} />
        <Route path="/carrinho" element={<FeatureGate feature="cart"><CartScreen /></FeatureGate>} />
        <Route path="/checkout" element={<FeatureGate feature="cart"><Suspense fallback={<View style={[s.container, { paddingVertical: 80 }]}><LoadingView /></View>}><CheckoutScreen /></Suspense></FeatureGate>} />
        <Route path="/pedidos" element={<FeatureGate feature="orders"><OrdersScreen /></FeatureGate>} />
        <Route path="/pedidos/cancelados" element={<FeatureGate feature="orders"><CanceladosScreen /></FeatureGate>} />
        <Route path="/pedidos/:id" element={<FeatureGate feature="orders"><OrderDetailScreen /></FeatureGate>} />
        <Route path="/admin" element={<Suspense fallback={<View style={[s.container, { paddingVertical: 80 }]}><LoadingView /></View>}><AdminScreen /></Suspense>} />
        <Route path="/sobre" element={<AboutScreen />} />
        <Route path="/redes/:slug" element={<RedeSocialScreen />} />
        <Route path="/nossa-equipe" element={<NossaEquipeScreen />} />
        <Route path="/favoritos" element={<FeatureGate feature="wishlist"><WishlistScreen /></FeatureGate>} />
        <Route path="/perfil" element={<FeatureGate feature="login"><ProfileScreen /></FeatureGate>} />
        <Route path="/hype-find" element={<FeatureGate feature="hypeFind"><HypeFindScreen /></FeatureGate>} />
        <Route path="/autorizacao-responsavel" element={<GuardianAuthorizationScreen />} />
        <Route path="/esqueceu-senha" element={<FeatureGate feature="login"><ForgotPasswordScreen /></FeatureGate>} />
        <Route path="/redefinir-senha" element={<FeatureGate feature="login"><ResetPasswordScreen /></FeatureGate>} />
        <Route path="/pagina/:slug" element={<CustomPageScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <AccessibilityProvider>
      <SiteConfigProvider>
        <ContentProvider>
          <SeasonalProvider>
            <ToastProvider>
              <AuthProvider>
                <CartProvider>
                  <AppRoutes />
                </CartProvider>
              </AuthProvider>
            </ToastProvider>
          </SeasonalProvider>
        </ContentProvider>
      </SiteConfigProvider>
    </AccessibilityProvider>
  );
}
