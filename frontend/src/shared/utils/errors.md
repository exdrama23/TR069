# `getErrorMessage` — Extração Robusta de Mensagens de Erro

## Propósito

Centralizar a lógica de extração de mensagens de erro de respostas HTTP, evitando que objetos
sejam renderizados como React children (causando `"Objects are not valid as a React child"`).

## Formato esperado do backend

O backend sempre responde com:

```json
{
  "success": false,
  "data": null,
  "message": "string legível",
  "error": { "code": "ERROR_CODE", "details": ... }
}
```

O campo `message` é sempre uma string. O campo `error` é **sempre um objeto**,
mas em outros contextos (validação, serviços externos) pode ser:

- Uma string direta
- Um array de `{ message: string }`

## Chain de fallback

A função tenta, em ordem:

1. **`data.message`** — campo raiz string (nosso backend)
2. **`data.error` como array** — extrai `.message` de cada item, junta com `; `
3. **`data.error` como string** — usa diretamente
4. **`data.error` como objeto** — extrai `.message` do objeto
5. **`data.details` como array** — extrai `.message` de cada item, junta com `; `
6. **`error.message`** — erro nativo (ex: rede)
7. **`fallback`** — string padrão fornecida pelo caller

## Type Safety

Nenhum uso de `any`. Usa type guards (`isObject`, `is Array`, `typeof` narrowing)
e type predicates (`item is { message: string }`) para narrowing progressivo.
