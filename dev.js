// HYPE STYLE — sobe API (:3000) e Site (:5173) com um único comando.
// Uso: npm start   (ou F5 no VS Code)
const { spawn } = require('node:child_process');
const path = require('node:path');

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const servicos = [
  { nome: 'API ', dir: 'backend' },
  { nome: 'SITE', dir: 'web' },
];

const filhos = servicos.map(({ nome, dir }) => {
  const cwd = path.join(__dirname, dir);
  const filho = spawn(npm, ['run', 'dev'], {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  filho.on('error', (erro) => console.error(`[${nome}] falha ao iniciar:`, erro.message));
  return filho;
});

console.log('\n HYPE STYLE iniciado');
console.log('   API  -> http://localhost:3000');
console.log('   Site -> http://localhost:5173');
console.log('   CTRL+C encerra tudo.\n');

function encerrar() {
  for (const filho of filhos) filho.kill('SIGTERM');
  process.exit(0);
}
process.on('SIGINT', encerrar);
process.on('SIGTERM', encerrar);
