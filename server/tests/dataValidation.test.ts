import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { RawGameplay } from '../src/schemas/character';
import {
  parseGameData,
  parseStatAtoms,
  validateGameData,
  type ParsedGameData,
} from '../src/services/dataValidation';

const dataDir = fileURLToPath(new URL('../data', import.meta.url));
const publicDir = fileURLToPath(new URL('../../client/public', import.meta.url));

function readJson(filename: string): unknown {
  const parsed: unknown = JSON.parse(fs.readFileSync(path.join(dataDir, filename), 'utf8'));
  return parsed;
}

function loadValidData(): ParsedGameData {
  return parseGameData({
    characters: readJson('characters.json'),
    artifacts: readJson('artifacts.json'),
    weapons: readJson('weapons.json'),
    teams: readJson('teams.json'),
  });
}

function validate(data: ParsedGameData): string[] {
  return validateGameData(data, { publicDir });
}

function getCharacter(data: ParsedGameData, id: string) {
  const character = data.characters.find((item) => item.id === id);
  if (!character) throw new Error(`В тестовых данных нет персонажа ${id}`);
  return character;
}

function getGameplay(data: ParsedGameData, id: string): RawGameplay {
  const gameplay = getCharacter(data, id).gameplay;
  if (!gameplay) throw new Error(`В тестовых данных нет gameplay персонажа ${id}`);
  return gameplay;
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
    // Намеренно ломаем тип поля, чтобы проверить zod-схему.
    Reflect.set(data.weapons.summit_shaper, 'baseAtk', 620);
    getCharacter(data, 'valeriy').bestWeaponId = 'hymn_of_the_maelstrom';

    const errors = validate(data);

    expectError(errors, 'baseAtk: ожидалась числовая строка');
    expectError(errors, 'несовместимый с типом персонажа');
  });

  it('ловит лишние поля благодаря strict-схемам', () => {
    const data = loadValidData();
    Reflect.set(data.weapons.staff_of_homa, 'unexpectedField', true);

    expectError(validate(data), 'лишние поля: unexpectedField');
  });

  it('требует ровно два изображения в кортеже артефакта', () => {
    const data = loadValidData();
    Reflect.set(data.artifacts['2_atk_pieces'], 'image', [
      "/images/artifacts/gladiator's_finale.png",
    ]);

    expectError(validate(data), 'массив должен содержать ровно 2 изображения');
  });

  it('проверяет ссылки на команды и дубликаты gameplay', () => {
    const data = loadValidData();
    const vodyanitsa = getCharacter(data, 'vodyanitsa');
    getGameplay(data, 'vodyanitsa').teamIds = ['missing_team'];
    getCharacter(data, 'mitya').gameplay = structuredClone(vodyanitsa.gameplay);

    const errors = validate(data);

    expectError(errors, 'команда "missing_team" не найдена в teams.json');
    expectError(errors, 'блок полностью совпадает с gameplay персонажа');
  });

  it('ловит ссылки на несуществующие оружие и артефакт', () => {
    const data = loadValidData();
    const valeriy = getCharacter(data, 'valeriy');
    valeriy.altWeaponIds = ['missing_weapon'];
    valeriy.bestArtifactId = 'missing_artifact';

    const errors = validate(data);

    expectError(errors, 'оружие "missing_weapon" не найдено в weapons.json');
    expectError(errors, 'артефакт "missing_artifact" не найден в artifacts.json');
  });

  it('ловит отсутствующий файл изображения', () => {
    const data = loadValidData();
    getCharacter(data, 'valeriy').image = '/images/characters/missing.png';

    expectError(validate(data), 'файл изображения не найден');
  });

  it('ловит упоминание другого персонажа в gameplay', () => {
    const data = loadValidData();
    getGameplay(data, 'vodyanitsa').talents[0].desc = 'Синергия с Митя.';

    const errors = validate(data);

    expectError(errors, 'упоминается другой персонаж "Митя"');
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

  it('разбирает составные статы и ловит неизвестный атомарный стат', () => {
    expect(parseStatAtoms('Процент от силы атаки / Шанс крит. попадания (Фавоний)')).toEqual([
      'Процент от силы атаки',
      'Шанс крит. попадания',
    ]);

    const data = loadValidData();
    getCharacter(data, 'vodyanitsa').subStats.push('Скорость атаки');

    expectError(validate(data), 'неизвестный стат "Скорость атаки"');
  });

  it('ловит дубликаты subStats, notes, талантов, команд и участников', () => {
    const data = loadValidData();
    const vodyanitsa = getCharacter(data, 'vodyanitsa');
    const vodyanitsaGameplay = getGameplay(data, 'vodyanitsa');
    vodyanitsa.subStats.push(vodyanitsa.subStats[0]);
    vodyanitsa.notes.push(vodyanitsa.notes[0]);
    vodyanitsaGameplay.talents[1].name = vodyanitsaGameplay.talents[0].name;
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
