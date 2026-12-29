import * as fs from 'fs';
import * as path from 'path';
import { config } from '../config';
import { parseGameData, validateGameData } from '../services/dataValidation';

const dataDir = config.dataDir;
const publicDir = config.publicDir;

function readJson(filename: string): unknown {
  const filePath = path.join(dataDir, filename);
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    return parsed;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Не удалось прочитать или разобрать ${filePath}: ${reason}`);
    process.exit(1);
  }
}

const raw = {
  characters: readJson('characters.json'),
  artifacts: readJson('artifacts.json'),
  weapons: readJson('weapons.json'),
  teams: readJson('teams.json'),
};

function checkPublicDir(): string | null {
  if (!fs.existsSync(publicDir)) {
    return `каталог изображений PUBLIC_DIR не найден: ${publicDir}`;
  }
  if (!fs.statSync(publicDir).isDirectory()) {
    return `PUBLIC_DIR не является каталогом: ${publicDir}`;
  }
  return null;
}

const errors = validateGameData(raw, { publicDir });
const publicDirError = checkPublicDir();
if (publicDirError) {
  errors.unshift(publicDirError);
}

if (errors.length > 0) {
  console.error(`Валидация данных не пройдена (${errors.length} ошибок):`);
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

const data = parseGameData(raw);
console.log(
  `Данные валидны: персонажей — ${data.characters.length}, оружия — ${Object.keys(data.weapons).length}, ` +
    `артефактов — ${Object.keys(data.artifacts).length}, команд — ${Object.keys(data.teams).length}, ` +
    `блоков gameplay — ${data.characters.filter((character) => character.gameplay !== undefined).length}.`,
);
