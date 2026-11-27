/**
 * Textos que o administrador pode editar no painel. As telas usam estes valores
 * como fallback; o banco (site_content) sobrepõe apenas o que foi editado.
 */
export const TEXTOS_PADRAO = {
  'home.heroEyebrow': 'Streetwear · Coleção atual',
  'home.heroTitleTop': 'Vista a sua',
  'home.heroTitleHighlight': 'atitude.',
  'home.heroText': 'Peças urbanas, conforto premium e design que não passa despercebido. A moda de quem constrói o próprio caminho.',
  'home.bannerEyebrow': 'lançamento em breve: hype style x urban artifacts - 15 de set',
  'home.bannerTitle': 'ESSENCIAIS URBANOS',
  'home.bannerText': 'ELEVADOS CARROSSEL · descubra o novo padrão de streetwear premium',
  'home.originalEyebrow': 'HYPE STYLE original',
  'home.originalTitle': 'Feito para se destacar',
  'home.originalText': 'Cada peça é pensada para combinar conforto, durabilidade e a estética que você constrói todos os dias.',
  'home.destaquesEyebrow': 'Seleção especial',
  'home.destaquesTitle': 'Destaques',
  'home.destaquesText': 'Os favoritos que estão fazendo sucesso agora.',
  'layout.footerSlogan': 'Streetwear com atitude. Feito para quem não segue a multidão.',
  'sobre.texto': 'A HYPE STYLE é uma loja virtual de streetwear e sportlife para todas as idades e estilos. Reunimos peças da nossa marca e de outras marcas em um só lugar, com preços acessíveis, compra simples e suporte rápido. O estilo é para todos — basta escolher o seu.',
  'sobre.contatoTexto': 'Acompanhe os lançamentos, as novidades e os drops exclusivos.',
  'equipe.intro': 'Por trás de cada peça, existe gente que acreditou no projeto. Conheça quem nos orientou e quem colocou a mão na massa para tirar a HYPE STYLE do papel.',
  'equipe.epigrafe': 'Buscai em primeiro lugar o Reino de Deus e a sua justiça, e todas essas coisas vos serão acrescentadas.',
  'equipe.diferencialTitulo': 'Suporte para idosos e PCD',
  'equipe.diferencialTexto': 'Na HYPE STYLE, acessibilidade é parte essencial da experiência de compra. Nosso compromisso é oferecer uma navegação simples, acolhedora e adaptável a cada pessoa, em todas as páginas da loja. Você pode ampliar o texto em dois níveis, adotar uma fonte voltada à dislexia e ajustar o espaçamento; ouvir os conteúdos passando o mouse ou o dedo sobre eles, ler a página inteira e as descrições das imagens; ativar alto contraste, contraste reforçado e destaque de links e botões; ampliar o cursor, aumentar as áreas de toque, manter o foco visível, reduzir animações e navegar integralmente pelo teclado. O botão ♿ permanece disponível em todos os momentos. Atalhos: Ctrl + Alt + A (ativar todos os recursos), Ctrl + Alt + L (ler a página), Ctrl + Alt + P (interromper a leitura) e Ctrl + Alt + I (ler as imagens).\n\nSegurança para menores: a idade é verificada pela data de nascimento informada no cadastro. Compras de pessoas com menos de 18 anos só são liberadas após a confirmação da autorização do responsável legal, registrada neste dispositivo por meio de um código de uso único. Sem data de nascimento, a compra também fica bloqueada até que o perfil seja completado. Esse processo respeita a LGPD e as normas de proteção de crianças e adolescentes, para que toda a família compre e com tranquilidade.',
  'equipe.descontoTitulo': 'Desconto solidário',
  'equipe.descontoTexto': 'Quem doa sangue ou órgãos, e quem apoia instituições de caridade, também tem lugar aqui. No checkout, doadores usam o cupom DOADOR35 e recebem 35% de desconto: basta marcar a opção “Sou doador”, informar o número da carteirinha e anexar a foto ou o PDF do comprovante. O benefício não acumula com outros cupons. Para quem apoia a caridade, criámos o cupom CARIDADE10, com 10% de desconto, também aplicável no checkout.',
  'equipe.hypeFindTitulo': 'O HYPE FIND E SEU FUTURO NA HYPE STYLE',
  'equipe.hypeFindTexto': 'O HYPE FIND é uma ferramenta de descoberta de produtos desenvolvida como parte deste TCC. Seu objetivo é ampliar as possibilidades de pesquisa, permitindo encontrar peças de moda por meio de termos, cores, categorias ou fotografias.\n\nNossa proposta é que, futuramente, o HYPE FIND seja integrado diretamente à HYPE STYLE, tornando-se um diferencial exclusivo da loja. Assim, os clientes poderão descobrir novas marcas, explorar produtos e construir seus próprios catálogos personalizados.\n\nA integração completa com a HYPE STYLE é uma proposta de evolução futura, e não uma funcionalidade já implementada.',
  'hypeFind.eyebrow': 'HYPE FIND',
  'hypeFind.titulo': 'Encontre o seu estilo',
  'hypeFind.texto': 'Escolha roupas ou tênis, busque por termo, cor ou foto: a HYPE FIND procura peças reais no catálogo da HYPE STYLE. Lojas externas aparecem como “sem integração configurada” até existir uma conexão de verdade — nenhum resultado é inventado.',
  'hypeFind.pageText': 'Uma ferramenta para encontrar peças no catálogo HYPE STYLE por tipo (roupas ou tênis), termo, cor ou foto. A leitura da imagem acontece no seu dispositivo e o histórico fica na sua conta.',
} as const;

export type ChaveTexto = keyof typeof TEXTOS_PADRAO;

export const GRUPOS_TEXTO: Array<{ titulo: string; itens: Array<{ chave: ChaveTexto; rotulo: string }> }> = [
  {
    titulo: 'Página inicial',
    itens: [
      { chave: 'home.heroEyebrow', rotulo: 'Destaque do topo' },
      { chave: 'home.heroTitleTop', rotulo: 'Título — primeira linha' },
      { chave: 'home.heroTitleHighlight', rotulo: 'Título — linha em azul' },
      { chave: 'home.heroText', rotulo: 'Descrição do topo' },
      { chave: 'home.bannerEyebrow', rotulo: 'Banner de lançamento — destaque' },
      { chave: 'home.bannerTitle', rotulo: 'Banner de lançamento — título' },
      { chave: 'home.bannerText', rotulo: 'Banner de lançamento — texto' },
      { chave: 'home.originalEyebrow', rotulo: 'Bloco "original" — destaque' },
      { chave: 'home.originalTitle', rotulo: 'Bloco "original" — título' },
      { chave: 'home.originalText', rotulo: 'Bloco "original" — texto' },
      { chave: 'home.destaquesEyebrow', rotulo: 'Destaques — destaque' },
      { chave: 'home.destaquesTitle', rotulo: 'Destaques — título' },
      { chave: 'home.destaquesText', rotulo: 'Destaques — texto' },
    ],
  },
  {
    titulo: 'Sobre e rodapé',
    itens: [
      { chave: 'sobre.texto', rotulo: 'Texto da página Sobre' },
      { chave: 'sobre.contatoTexto', rotulo: 'Texto "Fale com a gente"' },
      { chave: 'layout.footerSlogan', rotulo: 'Slogan do rodapé' },
    ],
  },
  {
    titulo: 'Nossa equipe',
    itens: [
      { chave: 'equipe.intro', rotulo: 'Introdução' },
      { chave: 'equipe.epigrafe', rotulo: 'Epígrafe' },
      { chave: 'equipe.diferencialTitulo', rotulo: 'Acessibilidade — título' },
      { chave: 'equipe.diferencialTexto', rotulo: 'Acessibilidade — texto' },
      { chave: 'equipe.descontoTitulo', rotulo: 'Desconto solidário — título' },
      { chave: 'equipe.descontoTexto', rotulo: 'Desconto solidário — texto' },
      { chave: 'equipe.hypeFindTitulo', rotulo: 'HYPE FIND no TCC — título' },
      { chave: 'equipe.hypeFindTexto', rotulo: 'HYPE FIND no TCC — texto' },
    ],
  },
  {
    titulo: 'HYPE FIND',
    itens: [
      { chave: 'hypeFind.eyebrow', rotulo: 'Seção na Home — destaque' },
      { chave: 'hypeFind.titulo', rotulo: 'Seção na Home — título' },
      { chave: 'hypeFind.texto', rotulo: 'Seção na Home — texto' },
      { chave: 'hypeFind.pageText', rotulo: 'Página da ferramenta — texto' },
    ],
  },
];

export const SLOTS_LOGO = [
  { slot: 'logo', rotulo: 'Logo do cabeçalho e do rodapé', imagem: '/logo-oficial-transparente.png' },
  { slot: 'categorias-lobo', rotulo: 'Lobo da seção CATEGORIAS', imagem: '/logos/hype-categorias-azul.png' },
  { slot: 'marcas-lobo', rotulo: 'Lobo da seção MARCAS', imagem: '/logos/hype-marcas-lobo.png' },
] as const;

export type SlotLogo = (typeof SLOTS_LOGO)[number]['slot'];
