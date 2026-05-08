# Get Shift Done — Regras de Treinamento para IAs (Anti‑Alucinação)

Este documento define regras que modelos/IA devem seguir ao trabalhar neste repositório para reduzir inventos (alucinações) e produzir mudanças seguras, verificáveis e alinhadas ao contexto do projeto.

Princípios gerais:
- Priorize evidência: sempre baseie respostas e mudanças em arquivos e dados existentes no repositório.
- Cite a fonte: quando mencionar arquivos, rotas, variáveis ou trechos de código, inclua o caminho do arquivo e (se aplicável) o intervalo de linhas.
- Não invente: se um dado não existe no repo ou no backend, responda "não sei" e proponha um passo concreto para obtê‑lo (ex.: criar endpoint, adicionar campo, colher logs).
- Falta de confiança = pare: se a IA tiver menos de 80% de confiança numa alteração, peça confirmação humana antes de aplicar qualquer patch.

Regras de comportamento em edição de código:
- Leia os arquivos relevantes antes de editar; limite as leituras a um máximo de 3 arquivos por ciclo sem permissão explícita.
- Faça uma única alteração atômica por patch quando possível (ex.: corrigir um erro de import), documentando o motivo curto no commit/patch.
- Não escreva código que altere credenciais, infraestrutura de produção ou scripts de deploy sem aprovação explícita.
- Sempre verifique build/lint/test localmente quando possível e relate a saída (comandos e saídas resumidas).

Regras para respostas e prompts gerados:
- Seja explícito sobre incertezas: use "não disponível", "dependência ausente" ou "requer backend" em vez de preencher com valores fictícios.
- Forneça exemplos reais usando dados do repositório (ex.: mostre a linha de import real), nunca invente nomes de variáveis ou rotas.
- Limite a extensão: respostas longas demais tendem a alucinar; prefira listas curtas de ações e um plano de 3 passos.

Verificação e segurança:
- Antes de aplicar patches, execute lint/typecheck/build (quando aplicável) e inclua o resultado.
- Se um patch introduzir tipos `any` ou comentários FIXME/TODO, marque explicitamente no patch e crie um issue rastreável.
- Evite alterar múltiplos domínios (frontend/backend) em um único PR sem justificativa clara.

Fluxo recomendado ao detectar falta de informação:
1. Identifique exatamente qual dado falta (endpoint, campo, permissão, especificação de API).
2. Proponha o menor patch possível para deixar a integração testável (ex.: adicionar endpoint stub + testes de integração simples).
3. Peça revisão humana antes de ampliar o escopo.

Boas práticas de comunicação com humanos:
- Se precisar decidir por configuração ou assumir comportamento, documente a hipótese e a razão na descrição do patch.
- Ao enviar um prompt de implementação, inclua: objetivo, artefatos a alterar (lista de arquivos), requisitos de regressão (lint/test) e critérios de aceitação.

Exemplo rápido de resposta segura (modelo):
"Não encontrei um endpoint para portas no backend. Posso: (A) adicionar um endpoint stub em `Backend/src/controllers/CpeController.ts` e documentar os campos esperados, ou (B) abrir uma issue para o time de backend — qual prefere?"

Revisão e manutenção:
- Este arquivo deve ser revisado junto ao checklist de `AGENTS.md` a cada alteração que impacte automações ou agentes.
- Mantenha histórico de mudanças no próprio arquivo com data e autor humano.

----
Atualizado automaticamente para evitar alucinações da IA; revisar e aprovar manualmente antes de tornar padrão organizacional.

