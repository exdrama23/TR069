# Treinamento para agentes de IA — índice

Este diretório existe para que **qualquer IA** (OpenCode, Cursor, Copilot, Claude,
GPT etc.) que caia neste projeto:

1. programe no estilo do dono do projeto (backend do **Vivaju**);
2. entenda TR-069/CWMP e rede de ISP o suficiente para **achar erro de verdade**;
3. valide o projeto contra o comportamento de referência do **Oktopus**;
4. não destrua o que já funciona.

## Ordem de leitura

| # | Documento | Tempo | Quando ler |
|---|---|---|---|
| 0 | [`../../AGENTS.md`](../../AGENTS.md) | 5 min | **Sempre primeiro.** Regras, comandos, DoD. |
| 1 | [`TREINAMENTO_BACKEND.md`](TREINAMENTO_BACKEND.md) | 40 min | Antes de escrever/alterar código. |
| 2 | [`TREINAMENTO_REDES_TR069.md`](TREINAMENTO_REDES_TR069.md) | 60 min | Antes de diagnosticar CPE, ACS, fila, rede ou "não funciona". |
| 3 | [`../../project.md`](../../project.md) | 20 min | Estado real, dívidas P0/P1 e plano. |
| 4 | [`../Padrao_do_projeto.md`](../Padrao_do_projeto.md) | 15 min | Padrões arquiteturais já adotados. |

## Regra de uso

- Os treinamentos **não substituem o código**. Se o documento divergir do código,
  o código vence — e o documento deve ser corrigido no mesmo PR.
- `Vivaju_backend` e `oktopus-main` são **somente leitura**. São referência de
  estilo e de comportamento, não código a ser copiado literalmente.
- Toda afirmação técnica precisa de evidência: arquivo:linha, comando, saída.
- Antes de qualquer mudança, rode o gate mínimo do `AGENTS.md`.

## O que cada treinamento cobre

**Backend:** princípios do dono, camadas, nomenclatura, envelope de resposta,
erros, validação, RBAC, dados, filas, integrações, eventos, testes, receitas,
anti-padrões e rubrica de review.

**Redes/TR-069:** modelo TCP/IP aplicado, CWMP sessão a sessão, Connection
Request, NAT/CGNAT, PPPoE/MTU, DHCP option 43, TLS, Wi-Fi, FTTH, códigos de
falha, modelo Oktopus vs NBI do GenieACS, playbook de diagnóstico por camada,
checklist de auditoria do projeto, labs com resposta e template de veredito.
