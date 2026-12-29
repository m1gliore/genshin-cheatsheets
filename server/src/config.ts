import * as fs from 'fs';
import * as path from 'path';

const envPath = path.join(__dirname, '../../.env');
if (fs.existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

export interface AppConfig {
  port: number;
  corsOrigins: string[];
  dataDir: string;
  publicDir: string;
  checkImagesOnStart: boolean;
  enableDataWatch: boolean;
}

const DEFAULT_DATA_DIR = path.join(__dirname, '../data');
const DEFAULT_PUBLIC_DIR = path.join(__dirname, '../../client/public');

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

function parseDataDir(raw: string | undefined): string {
  if (raw === undefined || raw.trim() === '') return DEFAULT_DATA_DIR;
  return path.resolve(raw);
}

function parsePublicDir(raw: string | undefined): string {
  if (raw === undefined || raw.trim() === '') return DEFAULT_PUBLIC_DIR;
  return path.resolve(raw);
}

function parseCheckImagesOnStart(raw: string | undefined): boolean {
  if (raw === undefined || raw.trim() === '') return true;
  const normalized = raw.trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  throw new Error(
    `Некорректный CHECK_IMAGES_ON_START "${raw}": ожидалось true/false (1/0, yes/no, on/off)`,
  );
}

export function createConfig(env: NodeJS.ProcessEnv): AppConfig {
  return {
    port: parsePort(env.PORT),
    corsOrigins: parseCorsOrigins(env.CORS_ORIGIN),
    dataDir: parseDataDir(env.DATA_DIR),
    publicDir: parsePublicDir(env.PUBLIC_DIR),
    checkImagesOnStart: parseCheckImagesOnStart(env.CHECK_IMAGES_ON_START),
    // В production JSON-файлы не перечитываются на лету.
    enableDataWatch: env.NODE_ENV !== 'production',
  };
}

export const config: AppConfig = createConfig(process.env);
