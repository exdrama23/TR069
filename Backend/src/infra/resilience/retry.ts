/**
 * Retry com backoff exponencial + jitter
 * Só retenta em erros de rede / timeout / 5xx / 429. Nunca em 4xx.
 */
import axios, { AxiosError } from "axios";

export interface RetryOptions {
    retries: number;
    baseDelayMs: number;
    maxDelayMs: number;
    jitter: boolean;
    retryIf?: (err: unknown) => boolean;
}

const DEFAULT_RETRY_OPTIONS: Required<Omit<RetryOptions, "retryIf">> & {
    retryIf?: (err: unknown) => boolean;
} = {
    retries: 2,
    baseDelayMs: 200,
    maxDelayMs: 2000,
    jitter: true,
    retryIf: undefined,
};

function isAxiosError(err: unknown): boolean {
    return axios.isAxiosError(err);
}

/**
 * Determina se o erro é retryable:
 * - sem response (rede, DNS, timeout, ECONN* )
 * - status 5xx, 429, 408
 * - códigos axios: ECONNABORTED, ETIMEDOUT, ENOTFOUND, ECONNREFUSED, EAI_AGAIN
 * Nunca retry em 4xx (exceto 408/429 que já são contemplados)
 */
export function isRetryableError(err: unknown): boolean {
    if (isAxiosError(err)) {
        const axiosErr = err as AxiosError;

        // Timeout explícito do axios
        if (axiosErr.code === "ECONNABORTED" || axiosErr.code === "ETIMEDOUT") {
            return true;
        }

        if (
            axiosErr.code === "ENOTFOUND" ||
            axiosErr.code === "ECONNREFUSED" ||
            axiosErr.code === "ECONNRESET" ||
            axiosErr.code === "EAI_AGAIN" ||
            axiosErr.code === "ERR_NETWORK"
        ) {
            return true;
        }

        // Sem resposta = erro de rede (GenieACS caiu, DNS, etc)
        if (!axiosErr.response) {
            // Se tem request mas sem response, é rede/timeout
            if (axiosErr.request) return true;
            // Axios error sem response mas com mensagem de timeout
            if (axiosErr.message && /timeout|network|econn/i.test(axiosErr.message)) return true;
            return true;
        }

        const status: number = axiosErr.response.status;
        if (status === 408 || status === 429) return true;
        if (status >= 500 && status <= 599) return true;
        // 4xx não retryable
        return false;
    }

    // Erros genéricos de rede (fetch, node)
    if (err instanceof Error) {
        const msg = err.message.toLowerCase();
        if (
            msg.includes("timeout") ||
            msg.includes("econn") ||
            msg.includes("network") ||
            msg.includes("etimedout") ||
            msg.includes("enotfound")
        ) {
            return true;
        }
    }

    return false;
}

function sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function computeDelay(attempt: number, opts: RetryOptions): number {
    const base = opts.baseDelayMs ?? DEFAULT_RETRY_OPTIONS.baseDelayMs;
    const max = opts.maxDelayMs ?? DEFAULT_RETRY_OPTIONS.maxDelayMs;
    // exponencial: base * 2^attempt
    let delay = base * Math.pow(2, attempt);
    if (delay > max) delay = max;

    if (opts.jitter) {
        // jitter full: 0.5 * delay .. 1.0 * delay  (evita thundering herd)
        // ou randomização simples: delay * (0.5 + Math.random()*0.5)
        const jitterFactor = 0.5 + Math.random() * 0.5;
        delay = Math.floor(delay * jitterFactor);
        // alternativa: add ± 25%
        // delay = delay + Math.floor(Math.random() * 0.5 * delay) - Math.floor(0.25 * delay);
    }

    return Math.max(0, delay);
}

export async function retry<T>(fn: () => Promise<T>, opts: RetryOptions): Promise<T> {
    const merged: RetryOptions = {
        retries: opts.retries ?? DEFAULT_RETRY_OPTIONS.retries,
        baseDelayMs: opts.baseDelayMs ?? DEFAULT_RETRY_OPTIONS.baseDelayMs,
        maxDelayMs: opts.maxDelayMs ?? DEFAULT_RETRY_OPTIONS.maxDelayMs,
        jitter: opts.jitter ?? DEFAULT_RETRY_OPTIONS.jitter,
        retryIf: opts.retryIf,
    };

    let lastError: unknown;

    // tentativas = 1 inicial + retries
    const maxAttempts = merged.retries + 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
            return await fn();
        } catch (err) {
            lastError = err;

            const isLast = attempt === maxAttempts - 1;
            if (isLast) break;

            const shouldRetry = merged.retryIf ? merged.retryIf(err) : isRetryableError(err);

            if (!shouldRetry) {
                throw err;
            }

            const delay = computeDelay(attempt, merged);
            await sleep(delay);
        }
    }

    throw lastError;
}

export default retry;
