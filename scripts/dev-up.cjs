// Sobe apenas o stub do IXC para o `pnpm dev`.
// Mongo/Redis/GenieACS vêm das variáveis de ambiente (Atlas/Cloud/real) —
// nenhum outro container é necessário em desenvolvimento.
// Se o Docker estiver fechado, apenas avisa e segue (recursos IXC degradados).
const { execSync } = require('child_process');

try {
  execSync('docker compose -f tests/docker-compose.test.yml up -d ixc-stub', {
    stdio: 'inherit',
  });
  console.log('[dev] Stub IXC pronto em http://localhost:3002');
} catch {
  console.warn(
    '[dev] Docker indisponível — seguindo sem o stub IXC (recursos IXC degradados).',
  );
}
