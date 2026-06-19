export function buildNbiResponse(data: unknown) {
  return { data };
}

export function buildNbiTaskResult(status = 'success', detail = 'Imediato') {
  return { status, detail };
}

export function buildNbiError(message = 'GenieACS error', status = 500) {
  const error = new Error(message) as any;
  error.response = { status, data: { message } };
  return error;
}
