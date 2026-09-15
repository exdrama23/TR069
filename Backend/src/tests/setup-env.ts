import dns from 'dns';
import dotenv from 'dotenv';

// Carrega o .env antes dos testes (os arquivos de teste também chamam
// dotenv, mas o setup roda primeiro e precisa das vars aqui).
dotenv.config({ quiet: true });

// Espelha o index.ts: DNS explícito opt-in via DNS_SERVERS.
// Sem isso, se o resolver do SO for um stub local morto (ex.: DNS embutido
// do Docker com o Docker fechado), o mongoose não resolve o SRV do Atlas
// e os hooks de conexão estouram timeout.
const servers = (process.env.DNS_SERVERS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

if (servers.length > 0) {
  try {
    dns.setServers(servers);
  } catch {
    // Mantém o padrão do sistema.
  }
}
