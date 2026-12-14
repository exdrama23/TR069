export function buildNbiResponse(data: unknown) {
  return { data };
}

export function buildNbiTaskResult(status = 'success', detail = 'Imediato') {
  return { status, detail };
}

interface NbiError extends Error {
  response?: {
    status: number;
    data: { message: string };
  };
}

export function buildNbiError(message = 'GenieACS error', status = 500): NbiError {
  const error: NbiError = new Error(message);
  error.response = { status, data: { message } };
  return error;
}
