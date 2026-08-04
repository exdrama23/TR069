# src/integrations/ixc/

Integração com **IXC Soft** — ERP (Enterprise Resource Planning) usado por provedores de internet (ISPs) para gestão de clientes, contratos, cobrança e suporte.

---

## Arquivos

### `ixc.service.ts`

**Propósito:** Cliente HTTP para a API REST do IXC. Utiliza autenticação **Basic Auth** com o token do IXC.

**Configuração:**

```ts
const ixc = axios.create({
  baseURL: env.IXC_URL,                          // URL base do IXC
  headers: {
    'Authorization': `Basic ${Buffer.from(`${env.IXC_TOKEN}:`).toString('base64')}`, // Basic Auth
    'Content-Type': 'application/json',
    'ixcsoft': 'listar'                           // Header obrigatório do IXC
  }
});
```

**Métodos estáticos:**

| Método | Parâmetros | Retorno | Descrição |
|--------|------------|---------|-----------|
| `getContract(id)` | `id: string` | `response.data` | Busca contrato por ID no IXC |
| `getClientByCpf(cpf)` | `cpf: string` | `response.data` | Busca cliente por CPF |
| `getContractBySerial(serial)` | `serial: string` | `response.data \| null` | Busca contrato por serial do dispositivo |
| `getPppoeCredentials(contractId)` | `contractId: string` | `{ pppoe_user, pppoe_pass, wifi_ssid, status } \| null` | Busca credenciais PPPoE e SSID WiFi do contrato |

**Formato da requisição IXC (padrão da API):**

```ts
// O IXC espera um POST com parâmetros de busca no body:
{
  qtype: 'cliente_contrato.id',   // Campo para filtrar
  query: id,                       // Valor para buscar
  oper: '=',                       // Operador (=, LIKE, etc)
  page: '1',                       // Página
  rp: '1',                         // Registros por página
  sortname: 'cliente_contrato.id', // Campo de ordenação
  sortorder: 'desc'                // Direção
}
```

**Método `getPppoeCredentials` em detalhe:**

```ts
static async getPppoeCredentials(contractId: string) {
  const response = await ixc.post('/cliente_contrato', { ... });
  const contract = response.data?.registros?.[0];
  if (!contract) return null;

  return {
    pppoe_user: contract.pppoe_user || `user_${contractId}`,              // Fallback se vier vazio
    pppoe_pass: contract.pppoe_pass || 'password123',                      // ⚠️ Hardcoded fallback
    wifi_ssid: contract.wifi_ssid || `PROVEDOR_${contractId.slice(-4)}`,  // Fallback com nome padronizado
    status: contract.status || 'PENDING',
  };
}
```

**Exemplo de uso:**

```ts
import IxcService from '../../integrations/ixc/ixc.service';

// Buscar credenciais PPPoE de um contrato
const creds = await IxcService.getPppoeCredentials('12345');
// creds = { pppoe_user: 'user_12345', pppoe_pass: 'senha123', wifi_ssid: 'PROVEDOR_2345', status: 'ATIVO' }

// Buscar cliente por CPF
const cliente = await IxcService.getClientByCpf('000.000.000-00');
```

**⚠️ Observações importantes:**
- O método `getPppoeCredentials` retorna **fallbacks hardcoded** (`'password123'`) quando o campo vem vazio — em produção, isso deve ser tratado como erro
- O método `getContractBySerial` retorna `null` silenciosamente em caso de erro (não propaga exceção)

**Conceito: Integração com ERP legado**
- APIs de ERPs como IXC costumam ter formatos proprietários (ex: `qtype`, `oper` em vez de query params RESTful)
- O `Buffer.from(token + ':').toString('base64')` é Basic Auth padrão, mas com token como usuário e senha vazia
- O header `ixcsoft: listar` é específico do IXC

---

## Como modificar

- **Adicionar novo endpoint IXC:** crie um método que faz POST com o path correto e os parâmetros `qtype`, `query`, `oper`
- **Melhorar fallback:** substitua `'password123'` por um tratamento de erro adequado (ex: `throw new ValidationError('Credenciais PPPoE não encontradas')`)
- **Fix:** se a requisição retorna erro 401, verifique `IXC_TOKEN` no `.env`
- **Fix:** se o IXC retorna "empty set", o contrato pode não existir ou o campo de busca está errado
