import { useEffect, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useNavigate } from 'react-router-dom';
import { api, imageUrl, money, type Coupon, type MeuCatalogoCatalog, type MeuCatalogoItem, type Profile } from '../api';
import { Button, Field, LoadingView } from '../components';
import { useAuth } from '../auth';
import { useToast } from '../toast';
import { C, s } from '../theme';
import { dataBRParaISO, dataBRValida, isoParaDataBR, mascararDataBR } from '../dateBR';

function Check({ value, label, onChange }: { value: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <TouchableOpacity onPress={() => onChange(!value)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 }}>
      <Text style={{ color: value ? C.blueLight : C.muted, fontSize: 18 }}>{value ? '☑' : '☐'}</Text>
      <Text style={{ color: C.white, fontSize: 13 }}>{label}</Text>
    </TouchableOpacity>
  );
}

export function ProfileScreen() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const { show } = useToast();
  const [form, setForm] = useState({ name: '', phone: '', cpf: '', birthDate: '', coupon: '' });
  const [isDonor, setIsDonor] = useState(false);
  const [dropAlerts, setDropAlerts] = useState(false);
  const [cupons, setCupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [catalogos, setCatalogos] = useState<MeuCatalogoCatalog[]>([]);
  const [itensCatalogo, setItensCatalogo] = useState<MeuCatalogoItem[]>([]);
  const [catalogoMsg, setCatalogoMsg] = useState('');

  async function carregarCatalogo() {
    try {
      const [cats, itens] = await Promise.all([api.meuCatalogoCatalogs(), api.meuCatalogoItems()]);
      setCatalogos(cats);
      setItensCatalogo(itens);
      setCatalogoMsg('');
    } catch (e) {
      const msg = (e as Error).message || 'Não foi possível carregar o Meu Catálogo.';
      setCatalogoMsg(msg);
    }
  }

  useEffect(() => {
    api.coupons().then(setCupons).catch(() => undefined);
    if (user) {
      api.profile()
        .then((p: Profile) => {
          setForm({ name: p.name ?? '', phone: p.phone ?? '', cpf: p.cpf ?? '', birthDate: isoParaDataBR(p.birthDate ?? ''), coupon: p.coupon ?? '' });
          setIsDonor(Boolean(p.isDonor));
          setDropAlerts(Boolean(p.dropAlerts));
        })
        .catch(() => undefined)
        .finally(() => setLoading(false));
      void carregarCatalogo();
    } else {
      setLoading(false);
    }
  }, [user]);

  function set(key: keyof typeof form, value: string) {
    setForm((atual) => ({ ...atual, [key]: value }));
  }

  async function salvar() {
    const nascimento = form.birthDate.trim();
    if (nascimento && !dataBRValida(nascimento)) {
      show('Informe a data de nascimento no formato 00/00/0000.', true);
      return;
    }
    setBusy(true);
    try {
      const salvo = await api.saveProfile({
        ...form,
        birthDate: dataBRParaISO(nascimento) || undefined,
        coupon: form.coupon || undefined,
        dropAlerts,
      });
      setForm({ name: salvo.name, phone: salvo.phone ?? '', cpf: salvo.cpf ?? '', birthDate: isoParaDataBR(salvo.birthDate ?? ''), coupon: salvo.coupon ?? '' });
      await refreshUser();
      show('Perfil atualizado!');
    } catch (err) {
      show((err as Error).message, true);
    } finally {
      setBusy(false);
    }
  }

  async function alternarFavorito(item: MeuCatalogoItem) {
    try {
      await api.meuCatalogoAtualizarItem(item.id, { isFavorite: !item.isFavorite });
      setItensCatalogo((prev) => prev.map((i) => i.id === item.id ? { ...i, isFavorite: !i.isFavorite } : i));
    } catch (e) { show((e as Error).message, true); }
  }

  async function excluirItem(item: MeuCatalogoItem) {
    try {
      await api.meuCatalogoExcluirItem(item.id);
      setItensCatalogo((prev) => prev.filter((i) => i.id !== item.id));
      setCatalogos((prev) => prev.map((c) => c.id === item.catalogId ? { ...c, itemsCount: Math.max(0, c.itemsCount - 1) } : c));
      show('Item removido do Meu Catálogo.');
    } catch (e) { show((e as Error).message, true); }
  }

  if (!user) {
    return <View style={[s.container, { paddingTop: 60 }]}><Text style={s.pageText}>Entre na sua conta para ver o perfil.</Text></View>;
  }
  if (loading) return <View style={[s.container, { paddingVertical: 60 }]}><LoadingView /></View>;

  return (
    <ScrollView contentContainerStyle={[s.container, { paddingTop: 50, paddingBottom: 60 }]}>
      <Text style={s.eyebrow}>HYPE STYLE / Minha conta</Text>
      <Text style={s.pageTitle}>Meu perfil</Text>
      <Text style={s.pageText}>Seus dados, preferências e descontos.</Text>
      <View style={[s.formCard, { marginTop: 24 }]}>
        <Field label="Nome completo" value={form.name} onChangeText={(v) => set('name', v)} placeholder="Seu nome" />
        <Field label="E-mail" value={user.email} placeholder="voce@email.com" onChangeText={() => undefined} />
        <Field label="Telefone" value={form.phone} onChangeText={(v) => set('phone', v)} placeholder="(00) 00000-0000" keyboardType="phone-pad" />
        <Field label="CPF" value={form.cpf} onChangeText={(v) => set('cpf', v)} placeholder="000.000.000-00" keyboardType="numeric" />
        <Field label="Data de nascimento" value={form.birthDate} onChangeText={(v) => set('birthDate', mascararDataBR(v))} placeholder="00/00/0000" keyboardType="numeric" autoComplete="off" />
        <Text style={[s.mutedText, { marginTop: -2, marginBottom: 10, fontSize: 11 }]}>
          Usada apenas para verificar a maioridade. Menores de 18 anos precisam da autorização do responsável.
        </Text>
        <Text style={[s.label, { marginTop: 12 }]}>Cupom de desconto</Text>
        <TouchableOpacity onPress={() => set('coupon', '')} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 8, padding: 12, marginBottom: 8 }}>
          <Text style={{ color: C.white }}>{form.coupon || 'Nenhum cupom aplicado'}</Text>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {cupons.map((cupom) => (
            <TouchableOpacity key={cupom.code} onPress={() => set('coupon', cupom.code)}
              style={{ borderWidth: 1, borderColor: form.coupon === cupom.code ? C.blue : C.line, borderRadius: 6, paddingVertical: 8, paddingHorizontal: 10 }}>
              <Text style={{ color: form.coupon === cupom.code ? C.blueLight : C.muted, fontSize: 12 }}>{cupom.code} · {cupom.percent}%</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={{ marginTop: 16 }}>
          <View style={{ paddingVertical: 10 }}>
            <Text style={{ color: C.white, fontSize: 13 }}>
              Doador de sangue/órgãos: {isDonor ? 'confirmado' : 'não confirmado'}
            </Text>
            <Text style={{ color: C.muted, fontSize: 11, marginTop: 4 }}>
              O desconto de 35% é ativado no checkout, com carteirinha e comprovante válidos.
            </Text>
          </View>
          <Check value={dropAlerts} label="Receber alertas de drop exclusivo" onChange={setDropAlerts} />
        </View>
        <View style={{ marginTop: 20 }}>
          <Button title={busy ? 'Salvando...' : 'Salvar alterações'} onPress={() => void salvar()} disabled={busy} />
        </View>
      </View>

      <View style={[s.formCard, { marginTop: 24 }]}>
        <Text style={s.eyebrow}>MEU CATÁLOGO</Text>
        <Text style={[s.formTitle, { fontSize: 24, marginTop: 6 }]}>Produtos salvos e pesquisas</Text>
        <Text style={s.formText}>
          Seus itens salvos do HYPE FIND ficam aqui. Dados isolados por usuário. Se o ambiente ainda não tiver a migração aplicada, esta seção ficará indisponível com aviso.
        </Text>
        {catalogoMsg ? <Text style={{ color: '#FCA5A5', fontSize: 13, marginTop: 10 }}>{catalogoMsg}</Text> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
          {catalogos.map((c) => (
            <View key={c.id} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 }}>
              <Text style={{ color: C.white, fontSize: 12 }}>{c.name} · {c.itemsCount}</Text>
            </View>
          ))}
        </View>
        {itensCatalogo.length === 0 ? (
          <Text style={{ color: C.muted, fontSize: 13, marginTop: 14 }}>Nenhum item salvo ainda. Use o HYPE FIND para salvar produtos.</Text>
        ) : (
          <View style={{ marginTop: 14, gap: 12 }}>
            {itensCatalogo.map((item) => (
              <View key={item.id} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 12, backgroundColor: '#0A0A0A' }}>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  {item.imageUrl ? <img src={imageUrl(item.imageUrl)} alt={item.title} style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 8 }} /> : null}
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.white, fontWeight: '800', fontSize: 14 }}>{item.title}</Text>
                    <Text style={{ color: C.muted, fontSize: 12, marginTop: 2 }}>
                      {item.itemType === 'produto_interno' ? 'Produto interno' : item.itemType === 'resultado_externo' ? 'Resultado externo' : 'Foto/pesquisa'}
                      {item.price !== null ? ` · ${money(item.price)}` : ''}
                    </Text>
                    {item.availability ? <Text style={{ color: '#BFDBFE', fontSize: 12, marginTop: 2 }}>{item.availability}</Text> : null}
                    {typeof item.similarity === 'number' ? <Text style={{ color: '#93C5FD', fontSize: 12, marginTop: 2 }}>Similaridade estimada: {item.similarity}%</Text> : null}
                  </View>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                  {item.productId ? <Button title="Ver produto" small variant="outline" onPress={() => {
                    const slug = typeof item.metadata?.slug === 'string' ? item.metadata.slug : null;
                    if (slug) navigate(`/produto/${slug}`);
                    else navigate(`/produtos`);
                  }} /> : null}
                  {item.productUrl ? <Button title="Abrir link" small variant="outline" onPress={() => window.open(item.productUrl!, '_blank', 'noopener,noreferrer')} /> : null}
                  <Button title={item.isFavorite ? '★ Favorito' : '☆ Favoritar'} small variant="outline" onPress={() => void alternarFavorito(item)} />
                  <Button title="Excluir" small variant="outline" onPress={() => void excluirItem(item)} />
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}