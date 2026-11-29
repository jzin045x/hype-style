import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, Text, TextInput, TouchableOpacity, View, type StyleProp } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { imageUrl, priceLabel, type Product } from './api';
import { C, s } from './theme';

export function AppLink({
  to,
  children,
  style,
  textStyle,
  active,
  admin,
}: {
  to: string;
  children: ReactNode;
  style?: StyleProp<any>;
  textStyle?: StyleProp<any>;
  active?: boolean;
  admin?: boolean;
}) {
  const navigate = useNavigate();
  const resolvedTextStyle = Array.isArray(textStyle)
    ? textStyle
    : [s.navLink, active && s.navLinkActive, admin && s.navLinkAdmin].filter(Boolean);
  return (
    <TouchableOpacity onPress={() => /^https?:\/\//i.test(to) ? window.location.assign(to) : navigate(to)} activeOpacity={0.7} style={style}>
      {typeof children === 'string' ? <Text style={resolvedTextStyle}>{children}</Text> : children}
    </TouchableOpacity>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  small,
  disabled,
  style,
  textStyle,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'light' | 'danger';
  small?: boolean;
  disabled?: boolean;
  style?: StyleProp<any>;
  textStyle?: StyleProp<any>;
}) {
  const variants = {
    primary: [s.btn, s.btnText],
    outline: [[s.btn, s.btnOutline], [s.btnText, s.btnOutlineText]],
    light: [[s.btn, s.btnLight], [s.btnText, s.btnLightText]],
    danger: [[s.btn, s.btnDanger], [s.btnText, s.btnDangerText]],
  } as const;
  const [buttonStyle, text] = variants[variant];
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      style={[buttonStyle, disabled && s.btnDisabled, small && s.btnSm, style]}
    >
      <Text style={[text, small && s.btnSmText, textStyle]}>{title}</Text>
    </TouchableOpacity>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secure,
  multiline,
  keyboardType,
  autoComplete,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secure?: boolean;
  multiline?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  autoComplete?: 'email' | 'password' | 'name' | 'off';
}) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        style={[s.input, multiline && s.textarea]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#64748B"
        secureTextEntry={secure}
        multiline={multiline}
        keyboardType={keyboardType}
        autoComplete={autoComplete}
      />
    </View>
  );
}

export function SectionHead({ eyebrow, title, text }: { eyebrow?: string; title: string; text?: string }) {
  return (
    <View nativeID="hs-section-head" style={s.sectionHead}>
      <View style={{ flex: 1 }}>
        {eyebrow ? <Text style={s.eyebrow}>{eyebrow}</Text> : null}
        <Text style={s.sectionTitle}>{title}</Text>
      </View>
      {text ? <Text style={s.sectionText}>{text}</Text> : null}
    </View>
  );
}

/** Fotos muito largas (ex.: óculos) aparecem inteiras, com o fundo claro da própria foto. */
export function ProductImage({ uri, style }: { uri: string; style?: StyleProp<any> }) {
  const [fit, setFit] = useState<'cover' | 'contain'>('cover');
  const [fundoClaro, setFundoClaro] = useState(false);
  useEffect(() => {
    let ativo = true;
    setFit('cover');
    setFundoClaro(false);
    Image.getSize(
      uri,
      (width, height) => {
        if (!ativo || width <= 0 || height <= 0) return;
        const larga = width / height > 1.7;
        setFit(larga ? 'contain' : 'cover');
        if (!larga) return;
        const imagem = new window.Image();
        imagem.onload = () => {
          try {
            const tela = document.createElement('canvas');
            tela.width = imagem.naturalWidth;
            tela.height = imagem.naturalHeight;
            const ctx = tela.getContext('2d');
            if (!ctx) return;
            ctx.drawImage(imagem, 0, 0);
            const pixel = ctx.getImageData(2, 2, 1, 1).data;
            if (ativo && pixel[0] > 235 && pixel[1] > 235 && pixel[2] > 235) setFundoClaro(true);
          } catch {
            // imagem sem leitura de pixels mantém o fundo padrão
          }
        };
        imagem.src = uri;
      },
      () => {},
    );
    return () => { ativo = false; };
  }, [uri]);
  return (
    <Image
      source={{ uri }}
      style={[style, fundoClaro && { backgroundColor: '#FFFFFF' }]}
      resizeMode={fit}
    />
  );
}

export function ProductCard({ product, hideName, hideBadge, showBrand }: { product: Product; hideName?: boolean; hideBadge?: boolean; showBrand?: boolean }) {
  const navigate = useNavigate();
  return (
    <TouchableOpacity nativeID="hs-product-card" activeOpacity={0.85} onPress={() => navigate(`/produto/${product.slug}`)} style={s.productCard}>
      <ProductImage uri={imageUrl(product.image_url)} style={s.productImage} />
      {product.badge && !hideBadge ? (
        <View style={s.badge}>
          <Text style={s.badgeText}>{product.badge}</Text>
        </View>
      ) : null}
      <View style={s.productBody}>
        {showBrand && product.brand ? <Text style={s.productBrand}>{product.brand}</Text> : null}
        <Text style={s.productCategory}>{product.category_name}</Text>
        {!hideName ? <Text style={s.productName}>{product.name}</Text> : null}
        <View style={s.rowBetween}>
          <Text style={[s.price, hideName && { marginTop: 18 }]}>{priceLabel(Number(product.effective_price ?? product.price))}</Text>
          <View style={s.roundLink}>
            <Text style={{ color: C.white, fontSize: 16 }}>→</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export function LoadingView({ label = 'Carregando...' }: { label?: string }) {
  return (
    <View style={s.center}>
      <ActivityIndicator
        color={C.blueLight}
        size="large"
        accessibilityLabel={label}
        {...({ 'aria-label': label } as { 'aria-label': string })}
      />
      <Text style={s.loading}>{label}</Text>
    </View>
  );
}

export function EmptyView({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <View style={s.empty}>
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={s.emptyText}>{text}</Text>
      {action ? <View style={{ marginTop: 18 }}>{action}</View> : null}
    </View>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, { style: StyleProp<any>; text: StyleProp<any>; label: string }> = {
    pending: { style: [s.status], text: [s.statusText], label: 'Pendente' },
    paid: { style: [s.status, s.statusOk], text: [s.statusText, s.statusOkText], label: 'Pago' },
    shipped: { style: [s.status], text: [s.statusText], label: 'Enviado' },
    delivered: { style: [s.status, s.statusOk], text: [s.statusText, s.statusOkText], label: 'Entregue' },
    cancelled: { style: [s.status, s.statusBad], text: [s.statusText, s.statusBadText], label: 'Cancelado' },
  };
  const item = map[status] ?? { style: [s.status], text: [s.statusText], label: status };
  return (
    <View style={item.style}>
      <Text style={item.text}>{item.label}</Text>
    </View>
  );
}

export function QtyStepper({ value, onChange, max = 99 }: { value: number; onChange: (value: number) => void; max?: number }) {
  return (
    <View style={s.qtyControl}>
      <TouchableOpacity style={s.qtyBtn} onPress={() => onChange(Math.max(1, value - 1))}>
        <Text style={s.qtyBtnText}>−</Text>
      </TouchableOpacity>
      <TextInput
        style={s.qtyInput}
        accessibilityLabel="Quantidade"
        value={String(value)}
        keyboardType="numeric"
        onChangeText={(text) => {
          const number = Number(text.replace(/\D/g, ''));
          onChange(Math.min(max, Math.max(1, Number.isFinite(number) ? number : 1)));
        }}
      />
      <TouchableOpacity style={s.qtyBtn} onPress={() => onChange(Math.min(max, value + 1))}>
        <Text style={s.qtyBtnText}>+</Text>
      </TouchableOpacity>
    </View>
  );
}
