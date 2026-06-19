export function buildAuditLog(overrides?: Record<string, unknown>) {
  return {
    _id: '507f191e810c19729de860ec',
    deviceId: '507f191e810c19729de860ea',
    serialNumber: 'GPON12345678',
    action: 'Reboot Device',
    details: 'Comando enviado (Imediato)',
    user: 'admin@tr069.com.br',
    status: 'Sucesso',
    timestamp: new Date('2026-06-17T10:00:00.000Z'),
    ...overrides,
  };
}
