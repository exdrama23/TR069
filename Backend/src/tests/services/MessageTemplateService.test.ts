import 'reflect-metadata';
import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import { MessageTemplateService } from '../../modules/message-template/message-template.service';
import MessageTemplate from '../../modules/message-template/message-template.model';
import AuditLog from '../../modules/audit/audit.model';
import { NotFoundError } from '../../core/utils/errorClasses';

jest.spyOn(AuditLog, 'create').mockResolvedValue([] as never);

function mockQuery<T>(result: T) {
  return {
    exec: jest.fn<() => Promise<T>>().mockResolvedValue(result),
  } as never;
}

const mockTemplate = {
  _id: '507f191e810c19729de860ea',
  name: 'Welcome Message',
  subject: 'Bem-vindo',
  body: 'Olá {{name}}, bem-vindo ao sistema!',
  type: 'email',
  enabled: true,
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('MessageTemplateService', () => {
  describe('list', () => {
    it('should return all templates', async () => {
      jest.spyOn(MessageTemplate, 'find').mockReturnValue(mockQuery([mockTemplate]));
      const templates = await MessageTemplateService.list();
      expect(templates).toHaveLength(1);
      expect(templates[0]!.name).toBe('Welcome Message');
    });
  });

  describe('getById', () => {
    it('should return template when found', async () => {
      jest.spyOn(MessageTemplate, 'findById').mockReturnValue(mockQuery(mockTemplate));
      const template = await MessageTemplateService.getById('507f191e810c19729de860ea');
      expect(template.name).toBe('Welcome Message');
    });

    it('should throw NotFoundError when not found', async () => {
      jest.spyOn(MessageTemplate, 'findById').mockReturnValue(mockQuery(null));
      await expect(MessageTemplateService.getById('nonexistent')).rejects.toThrow(NotFoundError);
    });
  });

  describe('create', () => {
    it('should create and return a template', async () => {
      jest.spyOn(MessageTemplate, 'create').mockResolvedValue(mockTemplate as never);

      const template = await MessageTemplateService.create({
        name: 'Welcome Message',
        subject: 'Bem-vindo',
        body: 'Olá {{name}}, bem-vindo ao sistema!',
        type: 'email',
      } as never);

      expect(template.name).toBe('Welcome Message');
    });
  });

  describe('update', () => {
    it('should update and return template when found', async () => {
      const updated = { ...mockTemplate, name: 'Updated Template' };
      jest.spyOn(MessageTemplate, 'findByIdAndUpdate').mockReturnValue(mockQuery(updated));

      const template = await MessageTemplateService.update('507f191e810c19729de860ea', { name: 'Updated Template' } as never);
      expect(template.name).toBe('Updated Template');
    });

    it('should throw NotFoundError when not found', async () => {
      jest.spyOn(MessageTemplate, 'findByIdAndUpdate').mockReturnValue(mockQuery(null));
      await expect(MessageTemplateService.update('nonexistent', {} as never)).rejects.toThrow(NotFoundError);
    });
  });

  describe('delete', () => {
    it('should delete template and create audit log', async () => {
      jest.spyOn(MessageTemplate, 'findByIdAndDelete').mockReturnValue(mockQuery(mockTemplate));

      await MessageTemplateService.delete('507f191e810c19729de860ea', 'admin');

      expect(AuditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'Message Template Deleted' }),
      );
    });

    it('should throw NotFoundError when template not found', async () => {
      jest.spyOn(MessageTemplate, 'findByIdAndDelete').mockReturnValue(mockQuery(null));
      await expect(MessageTemplateService.delete('nonexistent', 'admin')).rejects.toThrow(NotFoundError);
    });
  });
});
