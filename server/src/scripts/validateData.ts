import * as fs from 'fs';
import * as path from 'path';
import { validateGameData } from '../services/dataValidation';

const dataDir = path.join(__dirname, '../../data');
const publicDir = path.join(__dirname, '../../../client/public');

function readJson(filename: string): unknown {
  const filePath = path.join(dataDir, filename);
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as unknown;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error(`Не удалось прочитать или разобрать ${filePath}: ${reason}`);
    process.exit(1);
  }
}

const characters = readJson('characters.json');
const artifacts = readJson('artifacts.json');
const weapons = readJson('weapons.json');
const teams = readJson('teams.json');

const errors = validateGameData({ characters, artifacts, weapons, teams }, { publicDir });

if (errors.length > 0) {
  console.error(`Валидация данных не пройдена (${errors.length} ошибок):`);
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

const characterCount = Array.isArray(characters) ? characters.length : 0;
const weaponCount = weapons && typeof weapons === 'object' ? Object.keys(weapons).length : 0;
const artifactCount =
  artifacts && typeof artifacts === 'object' ? Object.keys(artifacts).length : 0;
const teamCount = teams && typeof teams === 'object' ? Object.keys(teams).length : 0;
const gameplayCount = Array.isArray(characters)
  ? characters.filter(
      (character) => typeof character === 'object' && character !== null && 'gameplay' in character,
    ).length
  : 0;

console.log(
  `Данные валидны: персонажей — ${characterCount}, оружия — ${weaponCount}, ` +
    `артефактов — ${artifactCount}, команд — ${teamCount}, блоков gameplay — ${gameplayCount}.`,
);
