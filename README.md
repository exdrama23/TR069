# TR-069 Management System

**Plataforma Completa para Gestão de Dispositivos de Telecomunicações via Protocolo TR-069**

Este repositório contém a aplicação de orquestração e gerenciamento massivo de roteadores/CPEs. Projetado para Provedores de Internet (ISPs), ele atua em conjunto com o motor do **GenieACS**, traduzindo sua complexidade em uma API RESTful modular, rápida e escalável, suportando topologias de TR-181 e TR-098 de forma transparente.

---

## Tecnologias Utilizadas

**Backend:**
- **Node.js** com **Express** e **TypeScript**
- **Clean Architecture** (Inversão de Dependências via Tsyringe)
- **MongoDB (Mongoose)** para dados primários, templates e perfis
- **TimescaleDB (PostgreSQL)** para métricas de latência e sinal óptico (Telemetria)
- **Redis + BullMQ** para mensageria asíncrona, Rate Limiting e Cache
- **Zod** para validagao robusta de entradas e Webhooks

**Integrações:**
- Adaptadores nativos para **GenieACS NBI** (REST) e Webhooks IXC.
- Padrões de Resiliência: Circuit Breaker, Exponential Backoff.

**Frontend:**
- **React.js** com **Vite** e TypeScript
- UI limpa e veloz com suporte a mapas topológicos e Modelos 3D

---

## Documentação do Projeto

Aprofunde-se no sistema explorando nossa documentação técnica:

- **[Padrões de Projeto e Arquitetura](./docs/Padrao_do_projeto.md)** *(Leitura recomendada para Desenvolvedores)*+ - Explicação profunda sobre a Arquitetura Limpa, Padrão Fachada, Adapters, EventBus e Resiliência.
- **[Especificações de API e Endpoints](./docs/)** (Swagger nativo rodando na rota /api-docs)

---

## Features Principais

1. **Gestão Transparente:** Trabalhe com Wi-Fi, Reinicialização ou Troca de Senhas sem se preocupar se o roteador de destino é o padrão legado (TR-098) ou o padrão novo (TR-181). A plataforma decide as rotas sozinhas.
2. **Monitoramento e NOC (Network Operations Center):** Coleta e histórico ininterrupto de saúde da rede. Armazena sinais ópticos, perda de pacotes e tráfego.
3. **Mutações Massivas e Provisionamento:** Acesso a ações em lote (Bulk Actions) protegidas por um sistema de Filas (BullMQ) para não saturar o servidor CWMP.
4. **Trilhas de Auditoria (Event Bus):** Cada ação tomada na plataforma ou via TR-069 aciona nosso EventBus, guardando os logs para auditoria de forma isolada, em tempo real.
5. **Autenticação Segura (Argon2):** Hashing de ponta com suporte a Sessões Multi-dispositivos e Rate Limit dinâmico para combater brute-force.

---

## Como Executar Localmente

### 1. Requisitos
- **Node.js** >= 18
- **pnpm** (Gerenciador de pacotes)
- **Docker e Docker Compose** (para levantar os Bancos de Dados locais)

3/# 2. Levantando a Infraestrutura (Bancos e Redis)
Acesse a raiz do projeto e inicie a infraestrutura de apoio:
```bash
pnpm infrastructure:up
```

### 3. Instalando as Dependências
Como este projeto funciona no modelo Monorepo, o comando a seguir instala para o Backend e Frontend:
```bash
pnpm install
```

### 4. Rodando o Projeto (Backend + Frontend juntos)
```bash
pnpm dev
```
Isso levantará:
- **Backend API:** `  http://localhost:3005  (*Atualizado para evitar conflitos*)`
- **Frontend App:** `  http://localhost:5173  `

*(Nota: Certifique-se de configurar as vaRiaveis nos arquivos .env presentes tanto na raiz do Backend quanto na raiz do frontend)*

---

## Testes

O projeto contém uma suíte de centenas de testes unitários desenvolvidos em **Jest**, cobrindo validações e regras de negócio complexas.

Para executar o pipeline de testes:
```bash
cd Backend
pnpm run test
```

---
*Este sistema é mantido pela equipe de engenharia para assegurar controle de rede robusto com alta disponibilidade.*