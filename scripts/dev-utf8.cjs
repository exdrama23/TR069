/* eslint-disable no-console */
// Inicia `pnpm dev` com saída UTF-8 no console (Windows).
// Em macOS/Linux apenas repassa para `pnpm dev`.
const { spawn } = require('node:child_process');

const isWin = process.platform === 'win32';

// No Windows, ajusta a codepage do console para UTF-8 antes do dev —
// evita mojibake de acentos/emoji nos logs do pino (ex.: "Rota├º├úo").
const command = isWin ? 'chcp 65001 >nul && pnpm dev' : 'pnpm dev';

const child = spawn(command, { shell: true, stdio: 'inherit' });

child.on('error', (err) => {
  console.error('[dev:utf8] Falha ao iniciar:', err.message);
  process.exit(1);
});

child.on('exit', (code) => process.exit(code ?? 0));
