import { z } from 'zod';

export const serialNumber = z.string().min(1).max(64);

export const tr069Path = z.string().regex(
  /^(Device\.|InternetGatewayDevice\.)/,
  'Parâmetro deve começar com Device. ou InternetGatewayDevice.',
);
