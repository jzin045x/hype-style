export type RedeSocial = {
  slug: string;
  nome: string;
  usuario: string;
  descricao: string;
  destaque: string;
  detalhe: string;
  icone: string;
  perfil: string;
  bio: string;
  cor: string;
  posts: Array<{ imagem: string; curtidas: string; legenda: string }>;
};

const posts = [
  { imagem: '/assets/produtos/camiseta-lobo-alpha.jpg', curtidas: '2.814', legenda: 'Camiseta HYPE STYLE Alpha' },
  { imagem: '/assets/produtos/moletom-wolf-elite.jpg', curtidas: '1.932', legenda: 'Moletom Wolf Elite' },
  { imagem: '/assets/produtos/conjunto-alpha-night.jpg', curtidas: '3.506', legenda: 'Conjunto Alpha Night' },
  { imagem: '/assets/produtos/jaqueta-edge-pro.jpg', curtidas: '1.248', legenda: 'Jaqueta Edge Pro' },
  { imagem: '/assets/produtos/calca-cargo-curve.jpg', curtidas: '987', legenda: 'Calça Cargo Curve' },
  { imagem: '/assets/produtos/tenis-urban-flow.jpg', curtidas: '2.103', legenda: 'Tênis Urban Flow' },
];

export const redes: RedeSocial[] = [
  {
    slug: 'instagram',
    nome: 'Instagram',
    usuario: '@hypestyle.oficial',
    descricao: 'Novidades, drops e bastidores da loja.',
    destaque: '214 mil',
    detalhe: 'seguidores',
    icone: '/icons/instagram.svg',
    perfil: '/logo-oficial.jpg',
    bio: 'Streetwear e sportlife para todos os estilos. Drops exclusivos e novidades toda semana.',
    cor: '#833AB4',
    posts,
  },
  {
    slug: 'whatsapp',
    nome: 'WhatsApp',
    usuario: '+55 (11) 4002-8922',
    descricao: 'Atendimento comercial: +55 (11) 4002-8922',
    destaque: '+45 mil',
    detalhe: 'membros',
    icone: '/icons/whatsapp.svg',
    perfil: '/logo-oficial.jpg',
    bio: 'Atendimento comercial formal e direto. Receba avisos de lançamentos e dos drops exclusivos.',
    cor: '#25D366',
    posts,
  },
  {
    slug: 'tiktok',
    nome: 'TikTok',
    usuario: '@hypestyle.oficial',
    descricao: 'Vídeos, tendências e novidades.',
    destaque: '320 mil',
    detalhe: 'seguidores',
    icone: '/icons/tiktok.svg',
    perfil: '/logo-oficial.jpg',
    bio: 'Looks, tendências e bastidores da HYPE STYLE em vídeo. Novidade todo dia.',
    cor: '#FE2C55',
    posts,
  },
];

export function redePorSlug(slug?: string): RedeSocial | undefined {
  return redes.find((rede) => rede.slug === slug);
}
