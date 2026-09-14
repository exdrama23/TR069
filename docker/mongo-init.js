// Inicialização do MongoDB em produção: cria o usuário da aplicação
// com acesso restrito ao banco de dados operacional.
// As credenciais vêm das variáveis de ambiente do compose
// (MONGO_ROOT_USER/MONGO_ROOT_PASSWORD como admin, MONGO_APP_USER/
// MONGO_APP_PASSWORD/MONGO_DB para a aplicação).
// Executado UMA vez, apenas quando o volume de dados está vazio.
const appDb = process.env.MONGO_DB || 'tr069_acs';
const appUser = process.env.MONGO_APP_USER || 'tr069app';
const appPass = process.env.MONGO_APP_PASSWORD;

if (!appPass) {
  throw new Error('MONGO_APP_PASSWORD não definido — abortando init do MongoDB');
}

db.getSiblingDB(appDb).createUser({
  user: appUser,
  pwd: appPass,
  roles: [{ role: 'readWrite', db: appDb }],
});

print('Usuário da aplicação criado no banco ' + appDb);
