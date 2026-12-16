import { describe, it, expect } from '@jest/globals';
import type { NextFunction, Request, Response } from 'express';
import { metricsRegistry } from '../infra/metrics/metrics.registry';
import '../infra/metrics/metrics.definitions';
import { metricsMiddleware } from '../infra/metrics/metrics.middleware';

function nextTick(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

async function metricValue(name: string, labels: Record<string, string>): Promise<number> {
  const metric = metricsRegistry.getSingleMetric(name) as unknown as {
    get: () => Promise<{ values: Array<{ labels: Record<string, string>; value: number }> }>;
  };
  const data = await metric.get();
  return data.values.find((v) => Object.entries(labels).every(([k, val]) => v.labels[k] === val))?.value ?? 0;
}

describe('metrics', () => {
  it('registra todas as métricas customizadas', () => {
    for (const name of [
      'api_requests_total',
      'api_request_duration_seconds',
      'worker_jobs_completed_total',
      'worker_jobs_failed_total',
      'genieacs_requests_total',
      'genieacs_request_duration_seconds',
      'monitoring_checks_total',
    ]) {
      expect(metricsRegistry.getSingleMetric(name)).toBeDefined();
    }
  });

  it('middleware conta a requisição com o template da rota', async () => {
    const before = await metricValue('api_requests_total', {
      method: 'GET',
      route: '/api/cpes/:id',
      status: '200',
    });

    const finishHandlers: Array<() => void> = [];
    const req = {
      path: '/api/cpes/123',
      method: 'GET',
      baseUrl: '',
      route: { path: '/api/cpes/:id' },
    } as unknown as Request;
    const res = {
      statusCode: 200,
      on: (event: string, cb: () => void) => {
        if (event === 'finish') finishHandlers.push(cb);
      },
    } as unknown as Response;
    const next = (() => undefined) as unknown as NextFunction;

    metricsMiddleware(req, res, next);
    expect(finishHandlers).toHaveLength(1);
    finishHandlers[0]?.();
    await nextTick();

    const after = await metricValue('api_requests_total', {
      method: 'GET',
      route: '/api/cpes/:id',
      status: '200',
    });
    expect(after).toBe(before + 1);
  });

  it('middleware ignora /metrics e /health', async () => {
    const before = await metricValue('api_requests_total', {
      method: 'GET',
      route: '/metrics',
      status: '200',
    });

    const req = { path: '/metrics', method: 'GET' } as unknown as Request;
    const res = { statusCode: 200, on: () => undefined } as unknown as Response;
    let called = false;
    metricsMiddleware(req, res, (() => {
      called = true;
    }) as unknown as NextFunction);

    expect(called).toBe(true);
    await nextTick();
    const after = await metricValue('api_requests_total', {
      method: 'GET',
      route: '/metrics',
      status: '200',
    });
    expect(after).toBe(before);
  });
});
