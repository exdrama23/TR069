# Requirements: Sistema de Gerenciamento TR-069

## Requisitos Funcionais

### Gerenciamento de Dispositivos (CPEs)
- Listar todos os CPEs cadastrados (MongoDB + GenieACS)
- Visualizar detalhes completos de cada dispositivo (status, sinal, uptime, IP, firmware, CPU, memoria, trafego)
- Filtrar CPEs por numero serial, modelo, firmware, status, IP, PPPoE, MAC
- Executar comandos remotos (Reboot, Sync, Factory Reset) via GenieACS NBI
- Coletar metricas de performance em tempo real
- Visualizar historico de metricas com intervalos configuraveis

### Configuracao WiFi
- Configurar redes WiFi 2.4GHz e 5GHz (SSID, senha, canal, seguranca)
- Visualizar dispositivos conectados por interface WiFi
- Operacao assincrona com fila de retry (BullMQ)

### Gerenciamento de Firmware
- Upload de arquivos de firmware
- Listagem de firmwares disponiveis
- Aplicacao remota de firmware em dispositivos
- Atualizacao em massa com agendamento

### Backup e Restore
- Backup da configuracao de CPEs
- Restauracao de backup em dispositivos
- Rotacao automatica de backups antigos

### Acoes em Lote
- Reboot em massa de multiplos CPEs
- Atualizacao de firmware em lote
- Configuracao em massa por grupo
- Agendamento de execucao

### Automacoes
- Triggers baseados em eventos
- Workflows com sequencias de acoes
- Agendamento cron

### Autenticacao e Autorizacao
- Login com email e senha (JWT)
- Niveis de acesso: Administrador, Supervisor, Tecnico, Viewer
- Permissoes granulares por recurso e acao

### Auditoria
- Registro de todas as acoes de operadores NOC
- Filtros por dispositivo, usuario, tipo, periodo
- Exportavel para compliance

### Integracoes Externas
- **GenieACS**: Comunicacao com NBI (porta 7557) para gerenciamento TR-069
- **IXC Soft**: Recebimento de webhooks do ERP (criacao de clientes, planos, status)
- **Zabbix**: Correlacao de alertas de monitoramento

### Script Engine
- Execucao de scripts em JavaScript, Python e Go
- Validacao de sintaxe com whitelist de comandos
- Integracao com dispositivos TR-069

### Mapa
- Visualizacao geografica de CPEs (Leaflet)
- Status por cor (Online, Offline, Alerta)
- Agrupamento por cluster

### Credenciais
- Armazenamento seguro de credenciais de dispositivos
- Templates por fabricante/modelo
- Controle de acesso as credenciais

### Templates
- Templates de configuracao para novos CPEs
- Templates de mensagem para notificacoes (SMS, email)
- Protocolos USP e CWMP

### Provisionamento
- Provisionamento de novos dispositivos
- Presets de configuracao
- Integracao com IXC para dados PPPoE

## Requisitos Nao-Funcionais

### Seguranca
- Separacao estrita entre Backend e Frontend
- Criptografia de senhas com bcrypt
- Headers de seguranca (Helmet)
- Rate limiting contra abuso
- JWT com expiracao
- CORS configurado por ambiente

### Performance
- Cache com Redis
- Processamento assincrono com BullMQ
- Real-time via Socket.io
- Polling eficiente com React Query (cache + stale-while-revalidate)

### Confiabilidade
- Retry automatico com backoff exponencial (BullMQ)
- Fallback para conexao agendada se connection request falhar
- Healthchecks em todos os servicos Docker
- Tratamento global de erros (errorHandler middleware)

### Observabilidade
- Logging estruturado com Pino
- Logs de auditoria no MongoDB
- Metricas no TimescaleDB
- Eventos em tempo real via Socket.io

### Manutenibilidade
- TypeScript estrito em todo codigo
- Validacao de schemas com Zod
- Monorepo com pnpm workspace
- Testes de integracao com Jest
