const { execSync } = require('child_process');

try {
  execSync('docker compose -f tests/docker-compose.test.yml up -d ixc-stub genieacs-mock', {
    stdio: 'inherit',
  });
  console.log('[dev] Stubs IXC e GenieACS prontos');
} catch {
  console.warn(
    '[dev] Docker indisponível — seguindo sem os stubs locais (recursos IXC/GenieACS degradados).',
  );
}
