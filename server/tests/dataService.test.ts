import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WeaponsDict } from '@shared/types';
import { CharactersFileSchema, type RawCharacter } from '../src/schemas/character';
import { WeaponsDictSchema } from '../src/schemas/weapon';
import { createDataService, DATA_FILES } from '../src/services/dataService';

const dataDir = fileURLToPath(new URL('../data', import.meta.url));
const publicDir = fileURLToPath(new URL('../../client/public', import.meta.url));

const tempDirs: string[] = [];
let mtimeOffset = 0;

function createTempDataDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'genshin-data-'));
  tempDirs.push(dir);
  for (const filename of DATA_FILES) {
    fs.copyFileSync(path.join(dataDir, filename), path.join(dir, filename));
  }
  return dir;
}

function readCharacters(dir: string): RawCharacter[] {
  const content = fs.readFileSync(path.join(dir, 'characters.json'), 'utf8');
  return CharactersFileSchema.parse(JSON.parse(content));
}

function writeCharacters(dir: string, characters: RawCharacter[]): void {
  const filePath = path.join(dir, 'characters.json');
  fs.writeFileSync(filePath, `${JSON.stringify(characters, null, 2)}\n`, 'utf8');
  bumpMtime(filePath);
}

function readWeapons(dir: string): WeaponsDict {
  const content = fs.readFileSync(path.join(dir, 'weapons.json'), 'utf8');
  return WeaponsDictSchema.parse(JSON.parse(content));
}

function writeWeapons(dir: string, weapons: WeaponsDict): void {
  const filePath = path.join(dir, 'weapons.json');
  fs.writeFileSync(filePath, `${JSON.stringify(weapons, null, 2)}\n`, 'utf8');
  bumpMtime(filePath);
}

function bumpMtime(filePath: string): void {
  mtimeOffset += 1000;
  const next = new Date(Date.now() + 60_000 + mtimeOffset);
  fs.utimesSync(filePath, next, next);
}

function updateCharacter(dir: string, id: string, update: (character: RawCharacter) => void): void {
  const characters = readCharacters(dir);
  const character = characters.find((item) => item.id === id);
  if (!character) throw new Error(`В тестовых данных нет персонажа ${id}`);
  update(character);
  writeCharacters(dir, characters);
}

afterEach(() => {
  vi.restoreAllMocks();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('dataService', () => {
  it('загружает данные сразу при создании и отдаёт их через getters', () => {
    const service = createDataService({ dataDir, publicDir });

    expect(service.getCharacters().length).toBeGreaterThan(0);
    expect(service.getCharacterSummaries().every((character) => !('gameplay' in character))).toBe(
      true,
    );
    expect(service.getArtifacts()['2_atk_pieces'].image).toHaveLength(2);
    expect(service.getWeapons().silver_light.type).toBe('Sword');

    const vodyanitsa = service.getCharacterById('vodyanitsa');
    expect(vodyanitsa?.gameplay?.teams.map((team) => team.title)).toEqual([
      'Заморозка',
      'Звёздное рассеивание',
    ]);
    expect(service.getCharacterById('unknown')).toBeUndefined();
  });

  it('падает при создании, если ссылка на оружие битая', () => {
    const dir = createTempDataDir();
    const valeriy = readCharacters(dir).find((character) => character.id === 'valeriy');
    if (!valeriy) throw new Error('В тестовых данных нет персонажа valeriy');

    const weapons = readWeapons(dir);
    delete weapons[valeriy.bestWeaponId];
    writeWeapons(dir, weapons);

    expect(() => createDataService({ dataDir: dir, publicDir })).toThrow(
      /не найдено в weapons\.json/,
    );
  });

  it('падает при создании, если gameplay скопирован у другого персонажа', () => {
    const dir = createTempDataDir();
    const characters = readCharacters(dir);
    const vodyanitsa = characters.find((character) => character.id === 'vodyanitsa');
    const mitya = characters.find((character) => character.id === 'mitya');
    if (!vodyanitsa?.gameplay || !mitya) {
      throw new Error('В тестовых данных нет нужных персонажей');
    }

    mitya.gameplay = structuredClone(vodyanitsa.gameplay);
    writeCharacters(dir, characters);

    expect(() => createDataService({ dataDir: dir, publicDir })).toThrow(
      /блок полностью совпадает с gameplay/,
    );
  });

  it('перечитывает изменённый файл по mtime в dev-режиме', () => {
    const dir = createTempDataDir();
    const reloadErrors: Error[] = [];
    const service = createDataService({
      dataDir: dir,
      publicDir,
      watchByMtime: true,
      onReloadError: (error) => reloadErrors.push(error),
    });
    const initialName = service.getCharacterById('valeriy')?.name;
    expect(initialName).toBeTruthy();

    updateCharacter(dir, 'valeriy', (character) => {
      character.name = 'Валерий Обновлённый';
    });

    expect(service.getCharacterById('valeriy')?.name).toBe('Валерий Обновлённый');
    expect(reloadErrors).toEqual([]);
    expect(service.getCharacterSummaries().find((item) => item.id === 'valeriy')?.name).toBe(
      'Валерий Обновлённый',
    );
  });

  it('сохраняет последние валидные данные, если изменённый файл не прошёл валидацию', () => {
    const dir = createTempDataDir();
    const reloadErrors: Error[] = [];
    const service = createDataService({
      dataDir: dir,
      publicDir,
      watchByMtime: true,
      onReloadError: (error) => reloadErrors.push(error),
    });
    const originalWeaponId = service.getCharacterById('valeriy')?.bestWeaponId;
    if (!originalWeaponId) throw new Error('В тестовых данных нет персонажа valeriy');

    updateCharacter(dir, 'valeriy', (character) => {
      character.name = 'Валерий Обновлённый';
    });
    expect(service.getCharacterById('valeriy')?.name).toBe('Валерий Обновлённый');

    updateCharacter(dir, 'valeriy', (character) => {
      character.bestWeaponId = 'missing_weapon';
    });

    expect(service.getCharacterById('valeriy')?.name).toBe('Валерий Обновлённый');
    expect(reloadErrors).toHaveLength(1);
    expect(reloadErrors[0]?.message).toContain('missing_weapon');

    updateCharacter(dir, 'valeriy', (character) => {
      character.name = 'Валерий Исправленный';
      character.bestWeaponId = originalWeaponId;
    });

    expect(service.getCharacterById('valeriy')?.name).toBe('Валерий Исправленный');
    expect(reloadErrors).toHaveLength(1);
  });

  it('без dev-режима не перечитывает файлы до явного reload()', () => {
    const dir = createTempDataDir();
    const service = createDataService({ dataDir: dir, publicDir });
    const initialName = service.getCharacterById('valeriy')?.name;

    updateCharacter(dir, 'valeriy', (character) => {
      character.name = 'Валерий Обновлённый';
    });

    expect(service.getCharacterById('valeriy')?.name).toBe(initialName);

    service.reload();
    expect(service.getCharacterById('valeriy')?.name).toBe('Валерий Обновлённый');
  });

  it('пропускает проверку изображений с предупреждением, если каталога изображений нет', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const missingPublicDir = path.join(createTempDataDir(), 'missing-public');

    const service = createDataService({ dataDir, publicDir: missingPublicDir });

    expect(service.getCharacters().length).toBeGreaterThan(0);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(String(warnSpy.mock.calls[0]?.[0])).toContain(missingPublicDir);
    expect(String(warnSpy.mock.calls[0]?.[0])).toContain('validate:data');
  });

  it('проверяет изображения при создании, если каталог изображений существует', () => {
    const dir = createTempDataDir();
    updateCharacter(dir, 'valeriy', (character) => {
      character.image = '/images/characters/missing.png';
    });

    expect(() => createDataService({ dataDir: dir, publicDir })).toThrow(
      /файл изображения не найден/,
    );
  });

  it('не спамит onReloadError при ошибке statSync и восстанавливается после возврата файла', () => {
    const dir = createTempDataDir();
    const reloadErrors: Error[] = [];
    const service = createDataService({
      dataDir: dir,
      publicDir,
      watchByMtime: true,
      onReloadError: (error) => reloadErrors.push(error),
    });
    const charactersPath = path.join(dir, 'characters.json');
    const originalCharacters = fs.readFileSync(charactersPath, 'utf8');

    fs.rmSync(charactersPath);

    expect(service.getCharacters().length).toBeGreaterThan(0);
    expect(service.getCharacterById('valeriy')).toBeDefined();
    expect(service.getCharacterSummaries().length).toBeGreaterThan(0);
    expect(service.getArtifacts()['2_atk_pieces']).toBeDefined();
    expect(service.getWeapons().silver_light).toBeDefined();

    expect(reloadErrors).toHaveLength(1);
    expect(reloadErrors[0]?.message).toContain('Не удалось получить время изменения');
    expect(reloadErrors[0]?.message).toContain('characters.json');

    const restored = CharactersFileSchema.parse(JSON.parse(originalCharacters));
    const valeriy = restored.find((character) => character.id === 'valeriy');
    if (!valeriy) throw new Error('В тестовых данных нет персонажа valeriy');
    valeriy.name = 'Валерий Восстановленный';
    fs.writeFileSync(charactersPath, `${JSON.stringify(restored, null, 2)}\n`, 'utf8');
    bumpMtime(charactersPath);

    expect(service.getCharacterById('valeriy')?.name).toBe('Валерий Восстановленный');
    expect(reloadErrors).toHaveLength(1);
  });
});
