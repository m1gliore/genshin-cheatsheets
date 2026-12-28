import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { validateGameData, type RawGameData } from '../src/services/dataValidation';

const dataDir = fileURLToPath(new URL('../data', import.meta.url));
const publicDir = fileURLToPath(new URL('../../client/public', import.meta.url));

interface MutableData {
  characters: Array<Record<string, any>>;
  artifacts: Record<string, any>;
  weapons: Record<string, any>;
  teams: Record<string, any>;
}

function readJson<T>(filename: string): T {
  return JSON.parse(fs.readFileSync(path.join(dataDir, filename), 'utf8')) as T;
}

function loadValidData(): MutableData {
  return {
    characters: readJson('characters.json'),
    artifacts: readJson('artifacts.json'),
    weapons: readJson('weapons.json'),
    teams: readJson('teams.json'),
  };
}

function validate(data: MutableData): string[] {
  return validateGameData(data as RawGameData, { publicDir });
}

function getCharacter(data: MutableData, id: string): Record<string, any> {
  const character = data.characters.find((item) => item.id === id);
  if (!character) throw new Error(`В тестовых данных нет персонажа ${id}`);
  return character;
}

function expectError(errors: string[], fragment: string): void {
  expect(
    errors.some((error) => error.includes(fragment)),
    `Ожидалась ошибка с текстом «${fragment}», получено:\n${errors.join('\n')}`,
  ).toBe(true);
}

describe('validateGameData', () => {
  it('принимает реальные данные проекта', () => {
    expect(validate(loadValidData())).toEqual([]);
  });

  it('ловит неверный baseAtk и несовместимый тип оружия', () => {
    const data = loadValidData();
    data.weapons.summit_shaper.baseAtk = 620;
    getCharacter(data, 'valeriy').bestWeaponId = 'hymn_of_the_maelstrom';

    const errors = validate(data);

    expectError(errors, 'baseAtk: ожидалась числовая строка');
    expectError(errors, 'несовместимый с типом персонажа');
  });

  it('требует ровно два изображения в кортеже артефакта', () => {
    const data = loadValidData();
    data.artifacts['2_atk_pieces'].image = ["/images/artifacts/gladiator's_finale.png"];

    expectError(validate(data), 'массив должен содержать ровно 2 изображения');
  });

  it('проверяет ссылки на команды и дубликаты gameplay', () => {
    const data = loadValidData();
    const vodyanitsa = getCharacter(data, 'vodyanitsa');
    vodyanitsa.gameplay.teamIds = ['missing_team'];
    getCharacter(data, 'mitya').gameplay = structuredClone(vodyanitsa.gameplay);

    const errors = validate(data);

    expectError(errors, 'команда "missing_team" не найдена в teams.json');
    expectError(errors, 'блок полностью совпадает с gameplay персонажа');
  });

  it('запрещает дублировать приоритет талантов в notes', () => {
    const data = loadValidData();
    getCharacter(data, 'vodyanitsa').notes.push('Приоритет талантов: Скилл -> Ульта.');

    expectError(validate(data), 'уберите дубликат из notes');
  });

  it('ловит десятичную запятую в bonusStat и проценты в названиях статов', () => {
    const data = loadValidData();
    data.weapons.staff_of_homa.bonusStat = 'Крит. урон 66,2%';
    getCharacter(data, 'vodyanitsa').subStats.push('HP%');

    const errors = validate(data);

    expectError(errors, 'десятичная дробь должна записываться через точку');
    expectError(errors, 'используйте словесное обозначение стата без "%"');
  });

  it('ловит дубликаты subStats, notes, талантов, команд и участников', () => {
    const data = loadValidData();
    const vodyanitsa = getCharacter(data, 'vodyanitsa');
    vodyanitsa.subStats.push(vodyanitsa.subStats[0]);
    vodyanitsa.notes.push(vodyanitsa.notes[0]);
    vodyanitsa.gameplay.talents[1].name = vodyanitsa.gameplay.talents[0].name;
    data.teams.freeze.title = data.teams.star_dispersion.title;
    data.teams.freeze.characters[1].name = data.teams.freeze.characters[0].name;

    const errors = validate(data);

    expectError(errors, 'subStats[');
    expectError(errors, 'notes[');
    expectError(errors, 'указан повторно');
    expectError(errors, 'уже используется командой');
    expectError(errors, 'участник');
  });
});
