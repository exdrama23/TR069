/**
 * Circuit Breaker genérico sem dependências externas
 * Protege GenieACS e outros downstream contra thundering herd a 16k CPEs
 */

export type CircuitBreakerState = "CLOSED" | "OPEN" | "HALF_OPEN";

export interface CircuitBreakerOptions {
    failureThreshold: number;
    resetTimeoutMs: number;
    halfOpenMaxCalls: number;
}

export interface CircuitBreakerStats {
    state: CircuitBreakerState;
    successes: number;
    failures: number;
    openCount: number;
    consecutiveFailures: number;
    consecutiveSuccesses: number;
    halfOpenCalls: number;
    totalCalls: number;
}

export type StateChangeCallback = (prev: CircuitBreakerState, next: CircuitBreakerState) => void;

export class CircuitBreakerOpenError extends Error {
    constructor(public readonly state: CircuitBreakerState = "OPEN") {
        super(`CircuitBreaker is OPEN — call rejected`);
        this.name = "CircuitBreakerOpenError";
    }
}

export class CircuitBreaker {
    private state: CircuitBreakerState = "CLOSED";
    private consecutiveFailures = 0;
    private consecutiveSuccesses = 0;
    private successCount = 0;
    private failureCount = 0;
    private openCount = 0;
    private halfOpenCalls = 0;
    private halfOpenSuccesses = 0;
    private nextAttemptAt = 0;
    private totalCalls = 0;
    private callbacks: StateChangeCallback[] = [];

    constructor(private readonly options: CircuitBreakerOptions) {
        if (options.failureThreshold <= 0) {
            throw new Error("failureThreshold must be > 0");
        }
        if (options.resetTimeoutMs <= 0) {
            throw new Error("resetTimeoutMs must be > 0");
        }
        if (options.halfOpenMaxCalls <= 0) {
            throw new Error("halfOpenMaxCalls must be > 0");
        }
    }

    getState(): CircuitBreakerState {
        // transição lazy de OPEN -> HALF_OPEN quando timeout expirou
        if (this.state === "OPEN" && Date.now() >= this.nextAttemptAt) {
            this.transitionTo("HALF_OPEN");
            this.halfOpenCalls = 0;
            this.halfOpenSuccesses = 0;
        }
        return this.state;
    }

    onStateChange(cb: StateChangeCallback): void {
        this.callbacks.push(cb);
    }

    getStats(): CircuitBreakerStats {
        // força avaliação lazy do estado
        const state = this.getState();
        return {
            state,
            successes: this.successCount,
            failures: this.failureCount,
            openCount: this.openCount,
            consecutiveFailures: this.consecutiveFailures,
            consecutiveSuccesses: this.consecutiveSuccesses,
            halfOpenCalls: this.halfOpenCalls,
            totalCalls: this.totalCalls,
        };
    }

    async execute<T>(fn: () => Promise<T>): Promise<T> {
        this.totalCalls++;

        const current = this.getState();

        if (current === "OPEN") {
            throw new CircuitBreakerOpenError("OPEN");
        }

        if (current === "HALF_OPEN") {
            if (this.halfOpenCalls >= this.options.halfOpenMaxCalls) {
                throw new CircuitBreakerOpenError("HALF_OPEN");
            }
            this.halfOpenCalls++;
        }

        try {
            const result = await fn();
            this.onSuccess();
            return result;
        } catch (err) {
            this.onFailure();
            throw err;
        }
    }

    private onSuccess(): void {
        this.successCount++;
        this.consecutiveSuccesses++;
        this.consecutiveFailures = 0;

        if (this.state === "HALF_OPEN") {
            this.halfOpenSuccesses++;
            // Se sucesso em HALF_OPEN, fecha o circuito.
            // Exige halfOpenMaxCalls sucessos ou, por simplicidade, fecha no primeiro sucesso
            // para evitar latência extra. Aqui fechamos imediatamente no primeiro sucesso
            // para cumprir spec: "se sucesso fecha".
            // Se quiser exigir N sucessos, troque para halfOpenSuccesses >= halfOpenMaxCalls
            this.transitionTo("CLOSED");
            this.halfOpenCalls = 0;
            this.halfOpenSuccesses = 0;
        } else if (this.state === "CLOSED") {
            // permanece fechado, apenas zera falhas consecutivas (já feito)
        }
    }

    private onFailure(): void {
        this.failureCount++;
        this.consecutiveFailures++;
        this.consecutiveSuccesses = 0;

        if (this.state === "HALF_OPEN") {
            // qualquer falha em HALF_OPEN reabre
            this.openCircuit();
            return;
        }

        if (this.state === "CLOSED" && this.consecutiveFailures >= this.options.failureThreshold) {
            this.openCircuit();
        }
    }

    private openCircuit(): void {
        if (this.state !== "OPEN") {
            this.openCount++;
            this.nextAttemptAt = Date.now() + this.options.resetTimeoutMs;
            this.transitionTo("OPEN");
        } else {
            // já aberto, apenas reajusta timer (caso falha em HALF_OPEN)
            this.nextAttemptAt = Date.now() + this.options.resetTimeoutMs;
        }
        this.halfOpenCalls = 0;
        this.halfOpenSuccesses = 0;
    }

    private transitionTo(next: CircuitBreakerState): void {
        if (this.state === next) return;
        const prev = this.state;
        this.state = next;
        for (const cb of this.callbacks) {
            try {
                cb(prev, next);
            } catch {
                // ignora erro de callback para não quebrar circuito
            }
        }
    }

    /** Força reset manual (útil em testes / health) */
    reset(): void {
        this.consecutiveFailures = 0;
        this.consecutiveSuccesses = 0;
        this.halfOpenCalls = 0;
        this.halfOpenSuccesses = 0;
        this.nextAttemptAt = 0;
        this.transitionTo("CLOSED");
    }
}

/**
 * Singleton pré-configurado para GenieACS
 * failureThreshold: 5, resetTimeoutMs: 30000, halfOpenMaxCalls: 3
 */
export const GenieCircuitBreaker = new CircuitBreaker({
    failureThreshold: 5,
    resetTimeoutMs: 30000,
    halfOpenMaxCalls: 3,
});

export default CircuitBreaker;
