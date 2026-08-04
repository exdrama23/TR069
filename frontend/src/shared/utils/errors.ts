
function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function getErrorMessage(error: unknown, fallback: string): string {
  if (!isObject(error)) return fallback;

  const response = isObject(error.response) ? error.response : undefined;

  if (!response) {
    if (error instanceof Error) return error.message;
    return fallback;
  }

  const data = isObject(response.data) ? response.data : undefined;
  if (!data) return fallback;

  if (typeof data.message === 'string' && data.message.length > 0) {
    return data.message;
  }

  const errVal = data.error;

  if (Array.isArray(errVal)) {
    const messages = errVal
      .filter((item): item is { message: string } => isObject(item) && typeof item.message === 'string')
      .map(item => item.message);
    if (messages.length > 0) return messages.join('; ');
  }

  if (typeof errVal === 'string') {
    return errVal;
  }

  if (isObject(errVal) && typeof errVal.message === 'string') {
    return errVal.message;
  }

  if (Array.isArray(data.details)) {
    const messages = data.details
      .filter((item): item is { message: string } => isObject(item) && typeof item.message === 'string')
      .map(item => item.message);
    if (messages.length > 0) return messages.join('; ');
  }

  if (error instanceof Error) return error.message;

  return fallback;
}
