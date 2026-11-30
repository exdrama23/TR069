# Treinamento — Redes avançadas aplicadas a TR-069/CWMP

> Público: IAs/devs que precisam **achar erro de rede/protocolo** neste projeto e
> provar se ele funciona de verdade.
> Referência funcional (somente leitura): `C:\Users\pc_ac\OneDrive\Desktop\oktopus-main`.
> Regra: sem evidência (comando + saída + data), não existe diagnóstico.

---

## 0. Modelo mental antes de qualquer conclusão

Este repositório **não é o ACS**. Ele é a camada de gestão que conversa com o
**GenieACS**, e o GenieACS é quem fala CWMP com o CPE.

```text
Frontend/API  →  Backend TR-069  →  GenieACS NBI (:7557, REST)
                                        │
                                        └─ CWMP (:7547, SOAP/HTTP) ⇄ CPE/ONT
```

Consequências que evitam 80% dos erros de diagnóstico:

1. `POST /devices/{id}/tasks` no NBI **enfileira**; não executa.
2. Quem abre sessão CWMP é o **CPE** (Inform). O ACS não "empurra" nada fora de
   uma sessão.
3. Connection Request é o ACS pedindo que o CPE abra sessão — e depende de o CPE
   ser alcançável (IP público/porta/rota) e das credenciais de connection request.
4. "Task criada" ≠ "configuração aplicada". Só o retorno do CPE (ou ausência de
   fault + parâmetro atualizado) prova aplicação.
5. Portas diferentes: **7547 = CWMP**, **7557 = NBI REST**, 7567 = file server,
   3000 = UI do GenieACS (padrão). Não confunda ao testar.

O Oktopus **é** um ACS (Go). Ele serve para entender o comportamento correto de
sessão, fila, cookie, 204, timeout e connection request — não para copiar código
para este backend.

---

## 1. Camadas e o que realmente quebra

| Camada | Componente | Falha típica | Como aparece |
|---|---|---|---|
| L1/L2 | ONT, OLT, VLAN, PPPoE | fibra suja, VLAN errada, sessão PPPoE caindo | CPE offline, PPPoE drop, CRC |
| L3 | IP, NAT/CGNAT, rota | CPE atrás de CGNAT sem porta; rota management ausente | Connection Request timeout |
| L3 | MTU/PMTUD | PPPoE 1492, firewall bloqueando ICMP | handshake OK, payload grande trava |
| L4 | TCP | SYN sem resposta, RST, retransmissão | `Test-NetConnection` falha/lento |
| L5–7 | DNS, HTTP, TLS | DNS errado, cert expirado, SNI | Inform não chega; TLS handshake error |
| Aplicação | CWMP/SOAP | XML inválido, fault 9005/9007, sessão sem 204 | task presa, `_faults` |
| Aplicação | GenieACS NBI | query errada, task malformada, 404 device | 4xx no backend |
| Aplicação | Backend | permissão, validação, envelope, fila | 400/403/500, job preso |
| Dados | Mongo/Redis/PG | conexão, porta, índice, enum | boot falha, auditoria some |

**Nunca comece pelo backend.** Comece pela camada mais baixa que você consegue
testar e suba. Um erro de RBAC (403) e um CPE offline podem produzir o mesmo
"não funciona" no frontend.

---

## 2. TR-069/CWMP de verdade

### 2.1 Atores

- **CPE/ONT/roteador**: cliente CWMP. Inicia a sessão.
- **ACS**: servidor CWMP (aqui, GenieACS).
- **NBI**: API REST do ACS usada pelo backend.
- **Backend**: orquestrador, RBAC, filas, auditoria, UI.

### 2.2 Descoberta do ACS

O CPE precisa saber a URL do ACS. Origens comuns:

- configuração de fábrica / provisioning do ISP;
- **DHCP option 43** (sub-opções vendor-specific; comum: 1 = ACS URL,
  2 = provisioning code) ou **option 125**;
- option 60 (vendor class, ex. `dslforum.org`) para o DHCP identificar o CPE;
- configuração manual.

Se o CPE não informa, antes de culpar o GenieACS confirme DHCP/DNS/rota.

### 2.3 Sessão CWMP (state machine)

```text
CPE                                          ACS
 |--- TCP connect :7547 (TLS opcional) ------->|
 |--- HTTP POST Inform (SOAP) ---------------->|  valida DeviceId, evento, auth
 |<-- 200 InformResponse ----------------------|
 |--- HTTP POST vazio ------------------------>|  "estou pronto"
 |<-- 200 RPC (SetParameterValues/...) --------|  OU 204 No Content (fim)
 |--- HTTP POST Response/Fault --------------->|
 |<-- próximo RPC ou 204 ----------------------|
 |--- fecha TCP -------------------------------|
```

Regras que você precisa saber de cor:

- **204 No Content encerra a sessão.** Não é erro.
- O CPE pode enviar várias requisições na mesma conexão (keep-alive) até o 204.
- `MaxEnvelopes` limita quantos SOAP por conexão; ao atingir, o CPE reabre.
- Autenticação CPE→ACS é HTTP (Basic/Digest) configurada no CPE, e/ou TLS mútuo.
- ACS→CPE só ocorre via **Connection Request** (HTTP GET na
  `ConnectionRequestURL`, autenticado com `ConnectionRequestUsername/Password`).
  Sucesso = 200; o CPE então abre sessão com evento `6 CONNECTION REQUEST`.
- Se o CPE está atrás de NAT/CGNAT e não há port forward, Connection Request
  **não funciona**. A solução correta é periodic inform + fila de tasks, não
  "aumentar timeout".

### 2.4 Event codes do Inform (principais)

| Código | Evento | Uso no diagnóstico |
|---|---|---|
| `0 BOOTSTRAP` | primeira configuração | provisionamento inicial |
| `1 BOOT` | reinício | reboot aplicado? |
| `2 PERIODIC` | inform periódico | CPE vivo; janela para tasks |
| `3 SCHEDULED` | agendado | ScheduleInform |
| `4 VALUE CHANGE` | valor mudou | parâmetro aplicado/alterado |
| `5 KICKED` | ACS pediu | connection request bem-sucedido |
| `6 CONNECTION REQUEST` | ACS pediu sessão | idem |
| `7 TRANSFER COMPLETE` | download/upload terminou | firmware/backup |
| `8 DIAGNOSTICS COMPLETE` | diagnóstico terminou | ping/traceroute |

### 2.5 RPCs que importam

`GetParameterValues`, `SetParameterValues`, `GetParameterNames`,
`SetParameterAttributes`, `GetParameterAttributes`, `AddObject`, `DeleteObject`,
`Reboot`, `Download`, `Upload`, `FactoryReset`, `ScheduleInform`,
`GetQueuedTransfers`, `CancelQueuedTransfer`.

`SetParameterValues` envia `ParameterList` de `{Name, Value, Type}` + `ParameterKey`.
Tipo errado (`xsd:string` vs `xsd:unsignedInt` vs `xsd:boolean`) gera fault
`9006`; path inexistente gera `9005`; valor fora da faixa gera `9007`.

### 2.6 TR-098 vs TR-181

| Conceito | TR-098 (legado) | TR-181 (novo) |
|---|---|---|
| Raiz | `InternetGatewayDevice.` | `Device.` |
| Wi-Fi rádio | `LANDevice.1.WLANConfiguration.{i}.` | `WiFi.Radio.{i}.` |
| SSID | `WLANConfiguration.{i}.SSID` | `WiFi.SSID.{i}.SSID` |
| Senha | `PreSharedKey.1.KeyPassphrase` | `WiFi.AccessPoint.{i}.Security.KeyPassphrase` |
| Canal | `WLANConfiguration.{i}.Channel` | `WiFi.Radio.{i}.Channel` |
| Potência | `TransmitPower` | `Radio.{i}.TransmitPower` |

O mapeamento `SSID index ↔ AccessPoint index` **varia por vendor**. Não assuma
`i` igual nos dois. O backend já tem estratégia por modelo
(`modules/wifi/strategies/`); se você criar path novo, teste nos dois modelos.

O `genie-task.factory.ts` bloqueia escrita em `Device.DeviceInfo.*`,
`ManagementServer.*`, `Users.*`, `X_*` e `VoiceService.*`, e só permite Wi-Fi,
diagnostics, Ethernet e Hosts. Se um path legítimo for bloqueado, a correção é
ampliar a allowlist com teste — não desligar a validação.

### 2.7 Faults CWMP

| Código | Significado | Ação típica |
|---|---|---|
| 9001 | Request denied | CPE recusou; checar política/estado |
| 9002 | Internal error | bug do CPE; tentar de novo e coletar log |
| 9003 | Invalid arguments | payload/SOAP inválido |
| 9004 | Resources exceeded | limite do CPE (objetos/sessões) |
| 9005 | Invalid parameter name | path errado para o data model |
| 9006 | Invalid parameter type | `xsd:` errado |
| 9007 | Invalid parameter value | faixa/formato |
| 9008 | Non-writable parameter | tentou escrever read-only |
| 9009 | Notification request rejected | attributes inválidos |
| 9010 | Download failure | URL/arquivo/firmware |
| 9011 | Upload failure | destino/credencial |
| 9012 | File transfer auth failure | usuário/senha do file server |
| 9013 | Unsupported protocol | HTTP/FTP/TFTP não suportado |
| 9014 | File transfer server error | 5xx do servidor |
| 9015 | Disk full | CPE sem espaço |
| 9016 | Checksum error | arquivo corrompido |
| 9017 | Timeout | rede/lentidão |
| 9018 | Unexpected | vendor-specific |
| 9019 | Invalid URL | URL malformada/inalcançável |

Diagnóstico de fault: pegue o **XML cru** da resposta e o path exato. Sem isso é
chute.

---

## 3. Oktopus como referência de comportamento

Arquivos úteis (leitura):

- `backend/services/acs/internal/server/handler/cwmp.go`
- `backend/services/acs/internal/bridge/bridge.go`
- `backend/services/acs/internal/cwmp/cwmp.go`
- `backend/services/acs/internal/auth/auth.go`
- `backend/services/acs/internal/config/config.go`

Comportamentos que você deve reconhecer como "corretos":

| Comportamento Oktopus | Por que importa |
|---|---|
| Cookie `oktopus=<serial>` após Inform, validade ~1 dia | amarra a sessão HTTP ao CPE; sem cookie em mensagem não-Inform → **401** |
| `InformResponse` e depois fila por CPE | uma sessão por vez por dispositivo |
| Sem task na fila → **204** e `Connection: close` | encerramento limpo da sessão |
| Com task → envia RPC e guarda `Waiting` | resposta seguinte é correlacionada |
| Resposta após timeout é descartada | evita aplicar resposta velha em contexto novo |
| Bridge responde **409** se o CPE está ocupado | não empilha comandos concorrentes |
| Bridge responde **404** se device não existe | falha explícita |
| Bridge responde **408** se o CPE não responde no timeout | timeout é estado, não exceção genérica |
| Connection Request com auth Digest | sem credencial correta, não abre sessão |
| RTT via `TCP_INFO` | mede latência de rede real, não ping ICMP |
| Subject NATS por serial (`...<sn>.api`) | roteamento por dispositivo, request/reply |

Limites/curiosidades do Oktopus (não copie cegamente):

- Estado do CPE em memória (`map`) → reinício perde fila; não é durável.
- Device desconhecido em mensagem não-Inform apenas loga e segue (pode mascarar
  erro de cookie).
- `ConnectionRequest` faz `Dequeue` em falha de auth (comportamento discutível).
- RTT depende de `TCP_INFO` (Linux); não é portátil.

**Como usar:** compare o fluxo, não a implementação. Neste projeto, a sessão é do
GenieACS; o que você replica é a disciplina: uma sessão por CPE, timeout,
encerramento com 204, conflito explícito, sem comando concorrente.

---

## 4. GenieACS NBI (o que este projeto realmente usa)

Base: `GENIEACS_URL` (ex.: `http://127.0.0.1:7557`). Autenticação opcional
Basic (`GENIEACS_USER`/`GENIEACS_PASS`).

Endpoints conceituais:

```http
GET  /devices/?query={"_id":"..."}&projection=_id,_lastInform,_faults
POST /devices/{id}/tasks
     {"name":"setParameterValues","parameterValues":[["Device.WiFi.Radio.1.Enable",true,"xsd:boolean"]]}
GET  /tasks/?query={"device":"..."}
DELETE /tasks/{id}
```

Campos que você deve olhar:

- `_id` — identificador do device no GenieACS (normalmente OUI-ProductClass-Serial).
- `_lastInform` — última sessão; se está velho, o CPE não está informando.
- `_faults` — falhas de task (código/mensagem/timestamp).
- `_deviceId` — Manufacturer/OUI/ProductClass/SerialNumber.

Semântica:

- Criar task = persistir intenção. Executa na próxima sessão.
- Task pode ficar pendente por horas se o CPE não informa.
- Task pode ser removida/sobrescrita; idempotência é responsabilidade do backend.
- `_faults` é a fonte de verdade para "por que não aplicou".
- Projeção evita puxar árvore inteira de parâmetros (pesado).

Erros comuns no backend:

1. tratar `POST /tasks` 200 como sucesso da configuração;
2. não consultar `_faults` e reportar "aplicado";
3. query malformada (JSON sem escape) → 400;
4. timeout de 30s no adapter para operação que é assíncrona por natureza;
5. dois clientes GenieACS com retries diferentes (hoje: `genieacs.service.ts` e
   `genie-nbi.adapter.ts`).

---

## 5. Oktopus vs GenieACS: o mapa de responsabilidades

| Tema | Oktopus (ACS) | GenieACS (ACS) | Backend TR-069 |
|---|---|---|---|
| Sessão CWMP | implementa | implementa | não implementa |
| Fila por CPE | em memória | interna/persistida | não deve criar fila paralela de CWMP |
| Connection Request | faz | faz | pede via task/API ou não interfere |
| Task assíncrona | fila + NATS | `tasks` no NBI | enfileira, consulta, reporta |
| Cookie de sessão | `oktopus` | interno | irrelevante |
| 204 | encerra | encerra | não vê |
| Timeout | config | config | timeout do adapter/fila |
| Persistência | pouca | Mongo | Mongo/Timescale/Redis |
| RBAC | não tem | UI própria | **é aqui que vive o RBAC** |

Conclusão prática: se o sintoma é "CPE não aplica", investigue GenieACS/CPE, não
o controller Express. Se o sintoma é "403/400/500", investigue o backend.

---

## 6. Rede de acesso ISP/FTTH — o que afeta o CPE

### 6.1 PPPoE e MTU

- PPPoE overhead 8 bytes → MTU **1492**, MSS 1452.
- Sintoma clássico: ping pequeno funciona, HTTP/TLS grande trava (PMTUD
  blackhole). Teste com DF:

```powershell
ping -f -l 1464 8.8.8.8   # deve passar em PPPoE saudável
ping -f -l 1472 8.8.8.8   # falha esperada em PPPoE (1500)
```

Se 1464 falha e 1400 passa, há MTU/MSS errado no meio. Não é bug do TR-069.

### 6.2 VLAN e OLT

- VLAN de gerência vs VLAN de cliente; CPE na VLAN errada não alcança ACS.
- ONT com potencia óptica ruim pode autenticar PPPoE e cair em seguida.
- CRC/FEC crescendo indica fibra/connector, não aplicação.

### 6.3 NAT/CGNAT

- Faixa CGNAT: `100.64.0.0/10`.
- Sem port forward, Connection Request inbound é impossível.
- CGNAT com pool esgotado: novas sessões falham, existentes seguem.
- Hairpin NAT quebra testes de URL pública a partir da própria rede.

### 6.4 DHCP/DNS

- Option 43/125 entrega ACS URL; option 60 identifica vendor.
- DNS do CPE errado → `acs.provedor.com.br` não resolve → nenhum Inform.
- Teste: `Resolve-DnsName acs...` na estação; no CPE, olhar log/DHCP lease.

### 6.5 TCP/TLS

- `Test-NetConnection host -Port 7547` testa L4, não HTTP.
- `curl -v http://host:7547/` mostra status HTTP e headers.
- TLS: `openssl s_client -connect host:7547 -servername host -brief`.
  Cert expirado, cadeia incompleta, relógio do CPE errado e SNI ausente são
  causas comuns.
- Firewall stateful pode deixar SYN passar e resposta não; teste dos dois lados.

### 6.6 Wi-Fi (quando o problema é "cliente lento", não CPE)

| Métrica | Bom | Aceitável | Ruim |
|---|---|---|---|
| RSSI | > -50 dBm | -50 a -67 | < -70 |
| SNR | > 25 dB | 15–25 | < 15 |
| Utilização de canal | < 50% | 50–70% | > 70% |
| Jitter | < 5 ms | 5–20 | > 20 |
| Perda | < 0,1% | 0,1–1% | > 1% |

- 2.4 GHz: só canais 1/6/11 sem sobreposição.
- 5 GHz: 80 MHz só em ambiente limpo; DFS pode derrubar.
- 6 GHz: menor alcance, exige WPA3/HE.

### 6.7 Óptica (GPON — faixas de referência, variam por classe/vendor)

| Medida | Típico | Atenção |
|---|---|---|
| Rx ONT | -8 a -27 dBm (classe B+) | < -27 marginal; < -30 sem link |
| Tx ONT | +0,5 a +5 dBm | fora disso: laser/ONT |
| Overload | > -8 dBm | saturação |
| CRC/FEC | ~0 / baixo | crescendo = fibra/connector |

Sempre confirme a classe óptica do equipamento antes de sentenciar.

### 6.8 Latência/perda

- Acesso FTTH saudável: < 5–10 ms no primeiro salto regional.
- > 50 ms constante: saturação/rota.
- Perda > 1% já afeta VoIP/TV; > 5% é severo.
- `ping` ICMP pode ser priorizado diferente; confirme com TCP/UDP e com o
  diagnóstico do próprio CPE (IPPingDiagnostics).

---

## 7. Playbook de diagnóstico por camada

Execute na ordem; pare no primeiro FAIL.

```powershell
# 0) O backend está de pé?
curl.exe -i http://127.0.0.1:3001/health
curl.exe -i http://127.0.0.1:3001/api/status

# 1) Portas locais esperadas
Get-NetTCPConnection -State Listen |
  Where-Object LocalPort -in 3001,3005,5432,5435,6379,7557,7547

# 2) DNS
Resolve-DnsName acs.exemplo.com.br

# 3) L4
Test-NetConnection acs.exemplo.com.br -Port 7547
Test-NetConnection 127.0.0.1 -Port 7557

# 4) HTTP NBI
curl.exe -s -o NUL -w "%{http_code}`n" http://127.0.0.1:7557/devices
curl.exe -s "http://127.0.0.1:7557/devices/?query=%7B%22_id%22%3A%22SEU-ID%22%7D&projection=_id,_lastInform,_faults"

# 5) TLS (se aplicável)
openssl s_client -connect acs.exemplo.com.br:7547 -servername acs.exemplo.com.br -brief

# 6) MTU/PMTUD
ping -f -l 1464 8.8.8.8
ping -n 20 -l 1400 8.8.8.8

# 7) Rota/qualidade
tracert -d 8.8.8.8
pathping -n 8.8.8.8

# 8) Redis/Postgres
redis-cli -h 127.0.0.1 -p 6379 ping
psql "postgresql://postgres:postgres@127.0.0.1:5432/tr069_metrics" -c "select 1"
```

Interpretação rápida:

| Resultado | Significa |
|---|---|
| `Test-NetConnection` TCP falha | firewall/rota/serviço morto (L3/L4) |
| TCP OK, HTTP 000/ reset | proxy/TLS/HTTP no meio |
| HTTP 401/403 | credencial/permissão — não é rede |
| HTTP 404 no NBI | device/rota inexistente |
| HTTP 200 sem task | intenção não criada |
| Task criada, `_lastInform` velho | CPE não informa (NAT/DHCP/ACS URL) |
| `_faults` com 9005/9006/9007 | path/tipo/valor errado |
| ping 1464 falha, 1400 passa | MTU/PMTU |
| perda só em horário de pico | saturação/upstream |

---

## 8. Triagem: sintoma → causa provável → verificação

| Sintoma | Hipóteses (ordem) | Verificação | Esperado se saudável |
|---|---|---|---|
| CPE nunca aparece | ACS URL/DNS/DHCP; VLAN; firewall | lease/DHCP, `Resolve-DnsName`, `Test-NetConnection 7547` | Inform chega, device no NBI |
| CPE aparece e fica velho | CPE atrás de CGNAT; periodic inform longo; ACS inacessível de dentro | `_lastInform`, tráfego 7547, logs GenieACS | inform dentro do período |
| Task criada e nada muda | CPE não informa; task inválida; fault | `_faults`, estado da task, próximo Inform | task some, parâmetro muda |
| 9005 | path TR-098 vs TR-181 errado | comparar com árvore do device | path existe |
| 9006 | tipo `xsd` errado | conferir `ParameterValueStruct` | tipo do modelo |
| 9007 | valor fora da faixa | comparar enum/range | valor aceito |
| Connection Request falha | NAT/porta/credencial/URL velha | testar URL do Inform, auth, firewall | 200 e novo Inform |
| Sessão fica "pendurada" | sem 204; CPE esperando; timeout | captura HTTP, logs | 204 encerra |
| 409 "device busy" | task concorrente | fila/duplicidade | uma por CPE |
| Firmware não aplica | URL inacessível, checksum, espaço, tipo | fault 9010/9012/9016/9017 | TransferComplete 7 |
| Wi-Fi não muda | índice SSID≠AP; path vendor; rádio desabilitado | árvore de parâmetros, strategy | SSID/KeyPassphrase mudam |
| Cliente lento, CPE ok | Wi-Fi/óptica/upstream | RSSI, SNR, canal, Rx dBm, CRC | dentro das faixas |
| Tudo 200 mas tela vazia | envelope/contrato; paginação | resposta crua vs frontend | `data`/`meta` corretos |
| 403 inesperado | permissão ausente/token antigo | decodificar JWT, `roleId`, AccessLevel | permissão presente |
| Auditoria sem registro | enum inválido; subscriber engoliu | `ValidationError` no log, doc no Mongo | registro persistido |
| Boot falha em prod | env ausente; PG 5435 | log Zod, porta conectada | env validada |

---

## 9. Auditoria do projeto: o que verificar e como

Use `rg` (ou `Select-String`). Marque **PASSA/FALHA/BLOQUEADO** com evidência.
Os itens abaixo refletem o estado de 30/11/2026; re-meça, não confie.

### 9.1 Segurança e contrato

| # | Check | Comando/arquivo | Critério |
|---|---|---|---|
| A1 | RBAC em toda rota de negócio | `rg -n "@RequirePermissions" Backend/src/modules` vs `rg -n "applyRoute\("` | 100% das rotas de negócio |
| A2 | Rotas manuais protegidas | `wifi.routes.ts`, `firmware.routes.ts`, `csv-import.routes.ts` | auth + permissão + CSRF |
| A3 | Webhook fail-closed | `webhookSecret.ts`; sem segredo/header | 401, nunca 200 |
| A4 | Registro não escolhe nível | `auth-registration.service.ts`, `auth.schema.ts` | `accessLevelId` ignorado/rejeitado |
| A5 | Claim de permissões | login → JWT | `permissions: string[]` presente |
| A6 | Fallback de token antigo | token sem claim + `roleId` | resolve no Mongo; sem `roleId` → `[]` |
| A7 | Revogação | alterar nível/senha/status | **hoje não revoga** (P0/P1) |
| A8 | Escalada em `user:manage` | `updateUserSchema` | **hoje aceita `accessLevelId`** |
| A9 | Validação de query/params | rota com `@Validate(...,"query")` | **hoje `Object.assign` não substitui** |
| A10 | Envelope único | `rg -n "res\.json\(" Backend/src/modules` | código novo 100% envelope |
| A11 | Erro não vaza interno | `wifi.routes.ts`, `firmware.routes.ts` | **hoje vaza `error.message`** |
| A12 | Permissões sem typo | `permissions.ts` vs usos | toda string existe no catálogo |

### 9.2 Dados e infraestrutura

| # | Check | Evidência | Critério |
|---|---|---|---|
| B1 | `PG_PORT` no schema | `env.config.ts` | **ausente hoje**; default deve ser 5432 |
| B2 | Porta do Timescale | `infra/database/pg.ts` | **hoje cai em 5435 sem env** |
| B3 | Seed seguro | `seed.ts` | guarda `NODE_ENV`, senha por env, sem usuário fixo |
| B4 | Enum de auditoria | `audit.model.ts` vs subscriber | aceita `"Parcial"` ou mapeia |
| B5 | Subscriber não engole | `audit.subscriber.ts` | erro logado com contexto e sem perda silenciosa |
| B6 | Paginação em `/cpes` | `cpe-query.service.ts` | `limit`/`skip`/`total` |
| B7 | Um cliente GenieACS | `rg "genieacs.service|GenieNbiAdapter"` | código novo só adapter |
| B8 | Allowlist CWMP | `genie-task.factory.ts` | management/deviceinfo bloqueados |
| B9 | Filas registradas | `workers.ts` | 8 workers ativos |
| B10 | Índices de auditoria | `audit.model.ts` | timestamp/action/device/user |

### 9.3 Funciona de verdade? (prova ponta a ponta)

Um fluxo só é **PASSA** se todos os passos abaixo forem observados:

1. CPE envia Inform e aparece em `GET /devices` do NBI (`_lastInform` recente).
2. Backend lista o CPE (`GET /api/cpes`) com envelope e paginação.
3. Operador sem permissão recebe **403**; com permissão recebe **200**.
4. `POST` de configuração responde **202 + jobId** (ou task criada).
5. CPE informa de novo; task executa; `_faults` não cresce.
6. Parâmetro consultado reflete o valor aplicado.
7. Auditoria registra a ação (documento no Mongo, status válido).
8. Métrica/log mostra a operação (`genieacs_requests_total`, job concluído).

Se qualquer passo não tiver evidência, o veredito é **BLOQUEADO**, não "deve
funcionar".

---

## 10. Labs (com resposta)

1. **Sessão vazia.** CPE manda Inform; ACS não tem task. Qual resposta encerra?
   **204 No Content.**
2. **CGNAT.** CPE em `100.64.x.x`, sem port forward. Connection Request funciona?
   **Não.** Dependa de periodic inform/fila.
3. **NBI 200, CPE inalterado.** Por quê?
   **Task só enfileira; executa no próximo Inform.** Verifique `_lastInform`/`_faults`.
4. **Fault 9005 no Wi-Fi.** Causa?
   **Path do data model errado** (TR-098 vs TR-181) ou índice inexistente.
5. **Ping 1472 falha, 1464 passa.** MTU?
   **1492 (PPPoE).** MSS 1452; verifique clamp/PMTUD.
6. **Rx óptico -29 dBm.** Veredito?
   **Marginal/fora de faixa** (classe-dependente); checar connector/splitter/ONT.
7. **Operador recebe 200 em `/users`.** O que concluir?
   **RBAC quebrado** (deveria ser 403 sem `user:view`). Verifique claim/rota.
8. **Delete de CPE parcial não aparece na auditoria.** Causa?
   **Enum de `status` rejeita `"Parcial (somente MongoDB)"`; erro engolido.**
9. **Prod sobe sem `PG_PORT` e conecta em 5435.** O que houve?
   **Fallback de teste no `pg.ts`.** Declare a env e remova o fallback.
10. **Duas tasks concorrentes no mesmo CPE.** O que o ACS deve fazer?
    **409/busy ou fila serializada**; nunca executar em paralelo no mesmo CPE.

---

## 11. Template de veredito (use sempre)

```text
VEREDITO: PASSA | FALHA | BLOQUEADO
Escopo: <o que foi testado>
Ambiente: <local/homolog/prod> em <data/hora>
Evidência:
  - comando: <...>
  - saída: <...>
  - arquivo:linha: <...>
Causa raiz: <uma frase>
Impacto: <quem quebra e como>
Correção mínima: <1–3 passos>
Como impedir regressão: <teste/check>
O que NÃO foi verificado: <explícito>
```

Sem essa estrutura, é opinião — e opinião não fecha incidente.

---

## 12. Limites e segurança

- Não faça scan, fuzz ou força bruta em IP público/produção sem autorização.
- Não rode `seed` em banco real; ele cria usuários com senha fixa.
- Não cole serial, PPPoE, CPF, senha ou token em log/issue.
- Teste rede em laboratório/mock (`tests/docker-compose.test.yml`,
  `genieacs-mock`, `ixc-stub`).
- Respeite rate limit e concorrência: o ACS atende milhares de CPEs; seu teste
  não pode virar negação de serviço.
- LGPD: dado de assinante é pessoal; minimize e proteja.
