import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { TemplateService } from '../../modules/template/template.service';
import CpeTemplate from '../../modules/template/template.model';

function mockQuery<T>(result: T) {
  const q = {
    sort: jest.fn().mockReturnThis(),
    exec: jest.fn<() => Promise<T>>().mockResolvedValue(result),
    then: <R>(resolve: (val: T) => R, reject?: (err: unknown) => R) => Promise.resolve(result).then(resolve, reject),
  };
  return q as never;
}

const mockTemplate = {
  _id: '507f191e810c19729de860ea',
  name: 'PPPoE Config',
  parameters: { 'pppoe_user': '{{pppoe_user}}', 'pppoe_pass': '{{pppoe_pass}}' },
  requiredVariables: ['pppoe_user', 'pppoe_pass'],
  save: jest.fn<() => Promise<unknown>>().mockResolvedValue(undefined),
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('TemplateService', () => {
  describe('buildConfig', () => {
    it('should replace dynamic variables in template parameters', async () => {
      jest.spyOn(CpeTemplate, 'findById').mockResolvedValue(mockTemplate as never);

      const result = await TemplateService.buildConfig('507f191e810c19729de860ea', {
        pppoe_user: 'user@isp',
        pppoe_pass: 'secret123',
      });

      expect(result.parsedParameters).toEqual({
        pppoe_user: 'user@isp',
        pppoe_pass: 'secret123',
      });
    });

    it('should throw when required variables are missing', async () => {
      jest.spyOn(CpeTemplate, 'findById').mockResolvedValue(mockTemplate as never);

      await expect(
        TemplateService.buildConfig('507f191e810c19729de860ea', { pppoe_user: 'user' }),
      ).rejects.toThrow('Variáveis obrigatórias ausentes');
    });

    it('should throw when template not found', async () => {
      jest.spyOn(CpeTemplate, 'findById').mockResolvedValue(null);

      await expect(
        TemplateService.buildConfig('nonexistent', {}),
      ).rejects.toThrow('Template não encontrado');
    });
  });

  describe('createTemplate', () => {
    it('should create and return a template', async () => {
      jest.spyOn(CpeTemplate.prototype, 'save').mockResolvedValue(mockTemplate as never);

      const template = await TemplateService.createTemplate({
        name: 'PPPoE Config',
        parameters: {},
        requiredVariables: [],
      } as never);

      expect(template.name).toBe('PPPoE Config');
    });
  });

  describe('listTemplates', () => {
    it('should return all templates sorted by name', async () => {
      jest.spyOn(CpeTemplate, 'find').mockReturnValue(mockQuery([mockTemplate]));

      const templates = await TemplateService.listTemplates();
      expect(templates).toHaveLength(1);
      expect(templates[0]!.name).toBe('PPPoE Config');
    });
  });

  describe('updateTemplate', () => {
    it('should update and return template', async () => {
      jest.spyOn(CpeTemplate, 'findByIdAndUpdate').mockResolvedValue({
        ...mockTemplate,
        name: 'Updated Config',
      } as never);

      const template = await TemplateService.updateTemplate('507f191e810c19729de860ea', { name: 'Updated Config' } as never);
      expect(template?.name).toBe('Updated Config');
    });
  });

  describe('deleteTemplate', () => {
    it('should delete template by id', async () => {
      jest.spyOn(CpeTemplate, 'findByIdAndDelete').mockResolvedValue(mockTemplate as never);

      const result = await TemplateService.deleteTemplate('507f191e810c19729de860ea');
      expect(result?._id).toBe('507f191e810c19729de860ea');
    });
  });
});
