import { Image, Text, View } from 'react-native';
import { Navigate, useParams } from 'react-router-dom';
import { Button, EmptyView } from '../components';
import { useSiteConfig } from '../site-config';
import { C, s } from '../theme';
import { useNavigate } from 'react-router-dom';

export function CustomPageScreen() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { config } = useSiteConfig();
  const pages: any[] = Array.isArray((config as any).customPages) ? (config as any).customPages : [];
  const page = pages.find((p) => String(p?.slug || '').toLowerCase() === slug.toLowerCase() && p?.enabled !== false);
  if (!page) return <View style={[s.container, { paddingVertical: 60 }]}><EmptyView title="Página não encontrada" text="Esta página não existe ou está indisponível." /></View>;

  const blocks: any[] = Array.isArray(page.blocks) ? page.blocks : [];
  return (
    <View style={[s.container, { paddingVertical: 48 }]}>
      <Text style={s.eyebrow}>Página</Text>
      <Text style={[s.sectionTitle, { fontSize: 38, marginBottom: 16 }]}>{String(page.title || 'Página')}</Text>
      {blocks.length === 0 ? <Text style={s.pageText}>Nenhum conteúdo publicado nesta página.</Text> : null}
      <View style={{ gap: 20 }}>
        {blocks.map((b: any, i: number) => (
          <View key={String(b?.id || i)} style={{ borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: 16, padding: 22, gap: 12 }}>
            {b?.image ? <Image source={{ uri: String(b.image) }} style={{ width: '100%', height: 260, borderRadius: 12, backgroundColor: C.surface2 } as any} resizeMode="cover" /> : null}
            {b?.title ? <Text style={{ color: C.white, fontSize: 24, fontWeight: '900' }}>{String(b.title)}</Text> : null}
            {b?.text ? <Text style={{ color: C.muted, fontSize: 15, lineHeight: 24 }}>{String(b.text)}</Text> : null}
            {b?.ctaLabel && b?.ctaTo ? (
              <View style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                <Button title={String(b.ctaLabel)} onPress={() => {
                  const to = String(b.ctaTo);
                  if (/^https?:\/\//i.test(to)) window.open(to, '_blank', 'noopener,noreferrer');
                  else navigate(to.startsWith('/') ? to : `/${to}`);
                }} />
              </View>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}
