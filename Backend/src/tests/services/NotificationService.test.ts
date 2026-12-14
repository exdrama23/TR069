import { jest, beforeEach, describe, it, expect } from '@jest/globals';
import axios from 'axios';
import NotificationService from '../../modules/notification/notification.service';
import logger from '../../core/logger/logger';

const OLD_ENV = process.env;

beforeEach(() => {
  jest.restoreAllMocks();
  process.env = { ...OLD_ENV };
});

describe('NotificationService', () => {
  describe('sendAlert', () => {
    it('should send alert via webhook when WEBHOOK_URL is set', async () => {
      process.env.WEBHOOK_URL = 'https://hooks.example.com/alert';
      jest.spyOn(axios, 'post').mockResolvedValue({ data: {} } as never);

      await NotificationService.sendAlert('GPON123', 'OFFLINE', 'Dispositivo offline');

      expect(axios.post).toHaveBeenCalledWith(
        'https://hooks.example.com/alert',
        expect.objectContaining({ serial: 'GPON123', type: 'OFFLINE' }),
      );
    });

    it('should not send when WEBHOOK_URL is not set', async () => {
      delete process.env.WEBHOOK_URL;
      jest.spyOn(axios, 'post');

      await NotificationService.sendAlert('GPON123', 'OFFLINE', 'Dispositivo offline');

      expect(axios.post).not.toHaveBeenCalled();
    });

    it('should not throw when webhook request fails', async () => {
      process.env.WEBHOOK_URL = 'https://hooks.example.com/alert';
      jest.spyOn(axios, 'post').mockRejectedValue(new Error('Network error'));

      await expect(
        NotificationService.sendAlert('GPON123', 'OFFLINE', 'Dispositivo offline'),
      ).resolves.toBeUndefined();
    });
  });

  describe('sendRegionalAlert', () => {
    it('should log a regional alert message', async () => {
      const infoSpy = jest.spyOn(logger, 'info').mockImplementation(() => logger);

      await NotificationService.sendRegionalAlert('Centro', 15);

      expect(infoSpy).toHaveBeenCalledWith('[Notification] [INCIDENTE REGIONAL] 15 dispositivos offline na região Centro');
    });
  });
});
