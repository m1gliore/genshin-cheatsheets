import * as fs from 'fs';
import * as path from 'path';

const envPath = path.join(__dirname, '../../.env');
if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

function parsePort(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === '') return 5000;
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Некорректный PORT "${raw}": ожидалось целое число от 1 до 65535`);
  }
  return port;
}

function parseCorsOrigins(raw: string | undefined): string[] {
  return (raw ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

export const config = {
  port: parsePort(process.env.PORT),
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN),
  // В production JSON-файлы не перечитываются на лету.
  enableDataWatch: process.env.NODE_ENV !== 'production',
};
