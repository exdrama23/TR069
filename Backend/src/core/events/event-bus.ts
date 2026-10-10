import logger from "../logger/logger";

/**
 * Evento de domínio genérico.
 * Compatível com futuro Outbox/BullMQ — apenas serializável e com metadata mínima.
 */
export interface DomainEvent<T = unknown> {
    type: string;
    payload: T;
    occurredAt: Date;
    aggregateId: string;
    correlationId?: string;
}

export type EventHandler<T = unknown> = (event: DomainEvent<T>) => Promise<void> | void;

/**
 * EventBus in-memory.
 * - Handlers são chamados sequencialmente na ordem de subscription
 * - Erro em um handler NÃO interrompe os demais (logado via logger.error)
 * - Sem dependência externa; pronto para ser adaptado para Outbox/BullMQ
 */
export class EventBus {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private handlers = new Map<string, Set<EventHandler<any>>>();

    /**
     * Inscreve handler para um tipo. Retorna função de unsubscribe.
     */
    subscribe<T>(type: string, handler: EventHandler<T>): () => void {
        let set = this.handlers.get(type);
        if (!set) {
            set = new Set();
            this.handlers.set(type, set);
        }
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        set.add(handler as EventHandler<any>);

        let unsubscribed = false;
        return () => {
            if (unsubscribed) return;
            unsubscribed = true;
            const s = this.handlers.get(type);
            if (!s) return;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            s.delete(handler as EventHandler<any>);
            if (s.size === 0) {
                this.handlers.delete(type);
            }
        };
    }

    /**
     * Publica evento para todos os handlers do `event.type`.
     * Chamada sequencial com try/catch isolado por handler.
     */
    async publish<T>(event: DomainEvent<T>): Promise<void> {
        const set = this.handlers.get(event.type);
        if (!set || set.size === 0) return;

        // snapshot para permitir unsubscribe durante iteração
        const handlers = [...set];
        for (const handler of handlers) {
            try {
                await handler(event);
            } catch (err) {
                logger.error(
                    {
                        eventType: event.type,
                        aggregateId: event.aggregateId,
                        correlationId: event.correlationId,
                        err,
                    },
                    `EventBus handler failed for "${event.type}"`,
                );
            }
        }
    }

    /**
     * Inscreve handler que executa apenas uma vez.
     * Retorna unsubscribe antecipado.
     */
    once<T>(type: string, handler: EventHandler<T>): () => void {
        let unsubscribe: () => void = () => {};
        const wrapper: EventHandler<T> = async event => {
            unsubscribe();
            await handler(event);
        };
        unsubscribe = this.subscribe<T>(type, wrapper);
        return unsubscribe;
    }

    /**
     * Remove handlers.
     * - clear(type): remove apenas do tipo
     * - clear(): remove todos
     */
    clear(type?: string): void {
        if (type) {
            this.handlers.delete(type);
        } else {
            this.handlers.clear();
        }
    }

    hasHandlers(type: string): boolean {
        const set = this.handlers.get(type);
        return !!set && set.size > 0;
    }

    /** Útil para testes: quantidade de handlers de um tipo */
    handlerCount(type: string): number {
        return this.handlers.get(type)?.size ?? 0;
    }
}

/** Singleton usado em toda a aplicação */
export const eventBus = new EventBus();

/**
 * Factory helper para criar DomainEvent com occurredAt = now.
 */
export function createDomainEvent<T>(
    type: string,
    aggregateId: string,
    payload: T,
    correlationId?: string,
): DomainEvent<T> {
    return {
        type,
        payload,
        aggregateId,
        correlationId,
        occurredAt: new Date(),
    };
}

export default eventBus;
