# Especificacao de Diagnostico - Conectividade WAN

## Objetivo

Fornecer ao NOC ferramentas seguras para validar configuracao WAN antes de aplicar em dispositivos, evitando perda de gerenciamento (dispositivo ficar offline apos configuracao incorreta).

## Problema Resolvido

Uma configuracao incorreta de VLAN ou PPPoE pode fazer o roteador perder conectividade WAN, resultando em:

- Perda de gerenciamento remoto via GenieACS
- Necessidade de visita tecnica presencial
- Custo operacional de R$ 300-500 por ocorrencia

## Fluxo de Validacao

```
NOC inicia diagnostico
    |
    v
Passo 1: Validar VLAN
  - Backend consulta IXC: "Qual VLAN deste cliente?"
  - Compara com configuracao atual do roteador
  - Se divergente, alerta o operador
    |
    v
Passo 2: Validar PPPoE
  - Backend consulta IXC: "Credenciais PPPoE existem?"
  - Verifica se usuario/senha estao ativos no ERP
    |
    v
Passo 3: Testar Conectividade
  - Ping para gateway/nuvem
  - Speed test (se suportado)
  - Traceroute para diagnostico de rota
    |
    v
Resultado exibido na UI com recomendacoes
```

## Componentes Implementados

### Backend

- `CpeController.runPingDiagnostic()` - Diagnostico de ping
- `CpeController.runTracerouteDiagnostic()` - Traceroute
- `CpeController.getDiagnosticResults()` - Resultados de diagnostico
- `EventCorrelation.ts` - Correlacao de eventos Zabbix

### Frontend

- `pages/DeviceDetail/tabs/DiagnosticTab.tsx` - Aba de diagnostico
- `components/DiagnosticResultModal.tsx` - Modal de resultados
- `hooks/useDiagnostics.ts` - Hook para execucao de diagnosticos

## Endpoints

| Method | Endpoint | Descricao |
|---|---|---|
| POST | `/api/cpes/:id/diagnostics/ping` | Executar ping |
| POST | `/api/cpes/:id/diagnostics/traceroute` | Executar traceroute |
| GET | `/api/cpes/:id/diagnostics/:type` | Obter resultados |
