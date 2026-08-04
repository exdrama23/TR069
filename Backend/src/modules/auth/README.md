# src/modules/auth/

Módulo de **autenticação e autorização**. Gerencia login de usuários, geração de tokens JWT e verificação de identidade.

---

## Arquivos

### `auth.routes.ts`

**Propósito:** Define os endpoints de autenticação.

**Endpoints:**

```
POST /api/auth/login    → login
GET  /api/auth/me       → me
```

**Observação:** Ambos usam `@Auth()` — mas no `login`, o decorator está com `@Auth()` sem `required: false`. Isso porque o decorator `@Auth()` com `required: true` (default) significa que a rota **tem autenticação disponível** no contexto (`req.user`), mas no login o fluxo ainda não validou o token. Isso precisa ser corrigido — login deveria ser `@Auth(false)` (público).

---

### `auth.controller.ts`

**Propósito:** Controller HTTP para autenticação.

**Classe:** `AuthController` (métodos estáticos)

**Métodos:**

| Método | Decorators | Descrição |
|--------|------------|-----------|
| `login(req, res)` | `@Auth()`, `@RateLimit(5/15min)` | Autentica usuário com email + password. **Rate limit de 5 tentativas a cada 15 minutos** |
| `me(req, res)` | `@Auth()` | Retorna dados do usuário logado a partir do JWT |

---

### `auth.service.ts`

**Propósito:** Lógica de negócio para autenticação.

**Classe:** `AuthService` (métodos estáticos)

**Interfaces:**

```ts
interface LoginResult {
  token: string;
  user: {
    id: unknown;
    name: string;
    email: string;
    accessLevel: unknown;
  };
}

interface MeResult {
  id: unknown;
  name: string;
  email: string;
  accessLevel: unknown;
}
```

**Métodos:**

| Método | Parâmetros | Retorno | Descrição |
|--------|------------|---------|-----------|
| `login(email, password)` | `email: string`, `password: string` | `Promise<LoginResult>` | Valida credenciais, gera JWT, registra login no AuditLog |
| `me(userId)` | `userId: string` | `Promise<MeResult>` | Busca dados do usuário pelo ID (sem senha) |

**Fluxo de login detalhado:**

```ts
static async login(email: string, password: string): Promise<LoginResult> {
  // 1. Busca usuário com populate do nível de acesso
  const user = await User.findOne({ email }).populate('accessLevelId');
  if (!user || !user.isActive) throw new AuthError('Credenciais inválidas');

  // 2. Verifica senha com bcrypt
  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw new AuthError('Credenciais inválidas');

  // 3. Gera JWT com expiração de 8 horas
  const token = jwt.sign(
    { id: user._id, email: user.email },
    env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  // 4. Atualiza último login
  user.lastLogin = new Date();
  await user.save();

  // 5. Registra no log de auditoria
  await AuditLog.create({ ... });

  // 6. Retorna token + dados do usuário
  return { token, user: { id: user._id, name: user.name, email: user.email, accessLevel: user.accessLevelId } };
}
```

**Conceito: JWT (JSON Web Token)**
- O token contém `{ id, email }` — payload mínimo
- Expira em 8 horas (`expiresIn: '8h'`)
- A assinatura usa `JWT_SECRET` (mínimo 32 caracteres validado por Zod)
- Nunca armazene senha ou dados sensíveis no payload (não é criptografado, só assinado)

**Segurança:**
- Mensagem de erro genérica: `'Credenciais inválidas'` (não revela se o email existe ou não)
- Rate limit de 5 tentativas a cada 15 minutos (no controller)

---

## Como modificar

- **Adicionar novo provedor de auth (ex: OAuth2, LDAP):** crie novo método em `AuthService` + nova rota
- **Mudar tempo de expiração do JWT:** altere `expiresIn: '8h'` (ex: `'24h'`, `'7d'`)
- **Adicionar refresh token:** crie novo endpoint `POST /api/auth/refresh` com segundo token de maior duração
- **Implementar 2FA:** adicione verificação adicional após o login bem-sucedido
- **Fix:** se login está retornando `Credenciais inválidas` mesmo com dados corretos, verifique (1) se o hash bcrypt está correto, (2) se o campo `password` está sendo populado na query, (3) se `isActive` não está `false`
- **Fix:** atualmente `login` está com `@Auth()` que exige JWT — isso é um bug conceitual. Login deve ser público (`@Auth(false)`). Se você estiver recebendo 401 ao tentar logar, esse é o motivo
