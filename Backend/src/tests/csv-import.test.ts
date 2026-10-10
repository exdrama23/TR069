import { describe, it, expect } from '@jest/globals';
import { csvDeviceRowSchema } from '../modules/csv-import/dto/csv-import.schema';
import { parseBuffer, validateRows } from '../modules/csv-import/csv-import.parse';

// Módulo puro: sem imports de banco, cache ou fila — hermético por construção,
// imune à saturação de conexões que derruba suites com I/O real.

function buf(content: string): Buffer {
  return Buffer.from(content, 'utf-8');
}

describe('csv-import', () => {
  describe('csvDeviceRowSchema', () => {
    it('aceita linha completa', () => {
      const result = csvDeviceRowSchema.safeParse({
        serialNumber: 'GPON1',
        modelName: 'F670L',
        ipAddress: '192.168.1.2',
        pppoeUser: 'user@isp',
        city: 'Recife',
        address: 'Rua A',
        state: 'PE',
      });
      expect(result.success).toBe(true);
    });

    it('rejeita sem serialNumber/modelName', () => {
      expect(csvDeviceRowSchema.safeParse({ serialNumber: '', modelName: 'F' }).success).toBe(false);
      expect(csvDeviceRowSchema.safeParse({ serialNumber: 'S', modelName: '' }).success).toBe(false);
    });
  });

  describe('parseBuffer + validateRows', () => {
    it('processa CSV com vírgula', () => {
      const raw = parseBuffer(buf('serialNumber,modelName,ipAddress,pppoeUser,city\nGPON1,F670L,10.0.0.1,u1@isp,Recife\nGPON2,F670L,,,Olinda'));
      const result = validateRows(raw);
      expect(result.total).toBe(2);
      expect(result.valid).toHaveLength(2);
      expect(result.errors).toHaveLength(0);
      expect(result.valid[0]?.serialNumber).toBe('GPON1');
    });

    it('processa CSV com ponto-e-vírgula', () => {
      const raw = parseBuffer(buf('serialNumber;modelName;city\nGPON1;F670L;Recife'));
      const result = validateRows(raw);
      expect(result.total).toBe(1);
      expect(result.valid).toHaveLength(1);
      expect(result.valid[0]?.city).toBe('Recife');
    });

    it('sinaliza linhas inválidas e duplicadas no arquivo', () => {
      const raw = parseBuffer(buf('serialNumber,modelName\nGPON1,F670L\n,SEM-SERIAL\nGPON1,F670L'));
      const result = validateRows(raw);
      expect(result.total).toBe(3);
      expect(result.valid).toHaveLength(1);
      expect(result.skippedDuplicatesInFile).toBe(1);
      expect(result.errors.length).toBeGreaterThanOrEqual(2);
    });

    it('rejeita conteúdo sem cabeçalho válido', () => {
      expect(() => parseBuffer(buf(''))).toThrow();
    });
  });
});
