// Gera as imagens SVG dos produtos HYPE STYLE (preto, branco e azul).
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const pasta = dirname(fileURLToPath(import.meta.url));

const cabecalho = (titulo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-label="${titulo}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#111827"/>
      <stop offset="1" stop-color="#0B0D12"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <circle cx="300" cy="270" r="210" fill="#2563EB" opacity="0.07"/>
  <text x="30" y="566" font-family="Arial,sans-serif" font-size="20" font-weight="900" letter-spacing="4" fill="#FFFFFF" opacity="0.35">HYPE STYLE</text>
`;

const camiseta = (cor, estampa) => `  <path d="M215 120 L255 100 Q300 135 345 100 L385 120 L445 180 L400 225 L372 195 L372 485 L228 485 L228 195 L200 225 L155 180 Z" fill="${cor}" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="3"/>
  <path d="M255 100 Q300 135 345 100" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="4"/>
  <text x="300" y="320" text-anchor="middle" font-family="Arial,sans-serif" font-size="52" font-weight="900" letter-spacing="3" fill="${estampa}">HYPE</text>
  <text x="300" y="365" text-anchor="middle" font-family="Arial,sans-serif" font-size="30" font-weight="900" letter-spacing="8" fill="${estampa}">STYLE</text>
</svg>
`;

const moletom = (cor, detalhe) => `  <path d="M225 145 Q300 75 375 145 L405 175 L455 225 L410 270 L382 240 L382 490 L218 490 L218 240 L190 270 L145 225 L195 175 Z" fill="${cor}" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="3"/>
  <path d="M225 145 Q300 75 375 145 Q300 120 225 145 Z" fill="${detalhe}"/>
  <path d="M270 190 L270 250 M330 190 L330 250" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="5"/>
  <path d="M218 400 L382 400 L382 445 L218 445 Z" fill="#000000" opacity="0.25"/>
  <text x="300" y="345" text-anchor="middle" font-family="Arial,sans-serif" font-size="42" font-weight="900" letter-spacing="3" fill="${detalhe}">HYPE</text>
</svg>
`;

const jaqueta = (cor, detalhe) => `  <path d="M215 125 L260 100 L300 140 L340 100 L385 125 L445 190 L400 235 L375 210 L375 490 L225 490 L225 210 L200 235 L155 190 Z" fill="${cor}" stroke="#FFFFFF" stroke-opacity="0.2" stroke-width="3"/>
  <path d="M300 140 L300 490" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="4"/>
  <path d="M260 100 L300 140 L340 100" fill="none" stroke="${detalhe}" stroke-width="8"/>
  <path d="M240 300 L285 300 M240 330 L285 330 M315 300 L360 300 M315 330 L360 330" stroke="${detalhe}" stroke-opacity="0.8" stroke-width="5"/>
  <text x="300" y="440" text-anchor="middle" font-family="Arial,sans-serif" font-size="26" font-weight="900" letter-spacing="3" fill="${detalhe}">HYPE</text>
</svg>
`;

const calca = (cor, detalhe) => `  <path d="M195 110 L405 110 L420 490 L320 490 L300 280 L280 490 L180 490 Z" fill="${cor}" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="3"/>
  <path d="M195 150 L405 150" stroke="${detalhe}" stroke-width="8"/>
  <path d="M205 240 L290 240 L280 330 L210 330 Z" fill="#000000" opacity="0.28"/>
  <path d="M310 240 L395 240 L390 330 L320 330 Z" fill="#000000" opacity="0.28"/>
  <text x="300" y="200" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" font-weight="900" letter-spacing="3" fill="${detalhe}">HYPE</text>
</svg>
`;

const bone = (cor, detalhe) => `  <path d="M150 335 Q150 140 300 140 Q450 140 450 335 Z" fill="${cor}" stroke="#FFFFFF" stroke-opacity="0.2" stroke-width="3"/>
  <path d="M140 335 L460 335 Q500 335 500 385 Q500 420 450 420 L150 420 Q100 420 100 385 Q100 335 140 335 Z" fill="${detalhe}"/>
  <path d="M300 150 L300 335" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="4"/>
  <text x="300" y="270" text-anchor="middle" font-family="Arial,sans-serif" font-size="42" font-weight="900" fill="#FFFFFF">HYPE</text>
</svg>
`;

const mochila = (cor, detalhe) => `  <path d="M220 180 Q220 110 300 110 Q380 110 380 180" fill="none" stroke="${detalhe}" stroke-width="14"/>
  <path d="M190 180 Q300 150 410 180 L425 470 Q300 505 175 470 Z" fill="${cor}" stroke="#FFFFFF" stroke-opacity="0.2" stroke-width="3"/>
  <path d="M220 320 L380 320 L380 430 L220 430 Z" fill="#000000" opacity="0.3"/>
  <path d="M250 205 L350 205" stroke="${detalhe}" stroke-width="6"/>
  <text x="300" y="395" text-anchor="middle" font-family="Arial,sans-serif" font-size="30" font-weight="900" letter-spacing="2" fill="${detalhe}">HYPE</text>
</svg>
`;

const produtos = {
  'camiseta-lobo-alpha': ['Camiseta Lobo Alpha', camiseta('#101319', '#3B82F6')],
  'camiseta-hype-core': ['Camiseta Hype Core', camiseta('#F5F7FA', '#0B0D12')],
  'moletom-wolf-premium': ['Moletom Wolf Premium', moletom('#0B0D12', '#3B82F6')],
  'moletom-night-city': ['Moletom Night City', moletom('#172554', '#60A5FA')],
  'jaqueta-blue-edge': ['Jaqueta Blue Edge', jaqueta('#1D4ED8', '#93C5FD')],
  'jaqueta-urban-wind': ['Jaqueta Urban Wind', jaqueta('#111827', '#3B82F6')],
  'calca-cargo-shadow': ['Calça Cargo Shadow', calca('#0B0D12', '#3B82F6')],
  'calca-jogger-hype': ['Calça Jogger Hype', calca('#1E3A8A', '#93C5FD')],
  'bone-lobo-snapback': ['Boné Lobo Snapback', bone('#0B0D12', '#2563EB')],
  'mochila-street-pack': ['Mochila Street Pack', mochila('#111827', '#3B82F6')],
};

for (const [nome, [titulo, corpo]] of Object.entries(produtos)) {
  writeFileSync(join(pasta, `${nome}.svg`), cabecalho(titulo) + corpo, 'utf8');
}
console.log(`${Object.keys(produtos).length} imagens geradas em ${pasta}`);
