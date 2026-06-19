import { z } from 'zod';

export const objectId = z.string().length(24, 'ID deve ter 24 caracteres hexadecimais');

export const optionalObjectId = z.string().length(24).optional();

export const deviceId = objectId.describe('MongoDB ObjectId do dispositivo no GenieACS');
