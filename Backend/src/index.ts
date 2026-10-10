import dns from "dns";
import { env } from "./config/env.config";
import { bootstrap } from "./server";

// DNS explícito (opt-in via DNS_SERVERS): imuniza o boot contra resolver
// local morto — ex.: stub 127.0.0.1 do Docker com o Docker fechado.
if (env.DNS_SERVERS) {
  dns.setServers(
    env.DNS_SERVERS.split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
}

bootstrap().catch((error) => {
  // eslint-disable-next-line no-console
  console.error("Failed to bootstrap server", error);
  process.exit(1);
});
