import * as fs from 'fs';
import * as path from 'path';
import type {
  ArtifactsDict,
  Character,
  CharacterGameplay,
  CharacterSummary,
  WeaponsDict,
} from '@shared/types';
import { config } from '../config';
import type { RawGameplay } from '../schemas/character';
import type { TeamsDict } from '../schemas/team';
import {
  parseGameData,
  validateGameData,
  type ParsedGameData,
  type RawGameData,
} from './dataValidation';

export type { TeamsDict };

export type DataFileName = 'characters.json' | 'artifacts.json' | 'weapons.json' | 'teams.json';

export const DATA_FILES: readonly DataFileName[] = [
  'characters.json',
  'artifacts.json',
  'weapons.json',
  'teams.json',
];

export const DATA_DIR: string = config.dataDir;

interface GameData {
  characters: Character[];
  summaries: CharacterSummary[];
  artifacts: ArtifactsDict;
  weapons: WeaponsDict;
}

interface FileMtimes {
  'characters.json': number;
  'artifacts.json': number;
  'weapons.json': number;
  'teams.json': number;
}

interface DiskState {
  data: GameData;
  mtimes: FileMtimes;
}

export interface DataServiceOptions {
  dataDir: string;
  /** В dev-режиме проверять mtime файлов и перечитывать изменённые данные. */
  watchByMtime?: boolean;
  /**
   * Каталог с изображениями клиента. Если он недоступен на диске, проверка
   * изображений пропускается с предупреждением (строгая проверка — validate:data).
   */
  publicDir?: string;
  /** Вызывается, если перечитывание по mtime не удалось; старые данные сохраняются. */
  onReloadError?: (error: Error) => void;
}

export interface GameDataService {
  reload(): void;
  getCharacters(): Character[];
  getCharacterSummaries(): CharacterSummary[];
  getCharacterById(id: string): Character | undefined;
  getArtifacts(): ArtifactsDict;
  getWeapons(): WeaponsDict;
}

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

function readJsonFile(dataDir: string, filename: DataFileName): unknown {
  const filePath = path.join(dataDir, filename);
  let content: string;
  try {
    content = fs.readFileSync(filePath, 'utf-8');
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Не удалось прочитать ${filePath}: ${reason}`, { cause: error });
  }
  try {
    const parsed: unknown = JSON.parse(content);
    return parsed;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Некорректный JSON в ${filePath}: ${reason}`, { cause: error });
  }
}

function readFileMtime(dataDir: string, filename: DataFileName): number {
  const filePath = path.join(dataDir, filename);
  try {
    return fs.statSync(filePath).mtimeMs;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Не удалось получить время изменения ${filePath}: ${reason}`, {
      cause: error,
    });
  }
}

function readFileMtimes(dataDir: string): FileMtimes {
  return {
    'characters.json': readFileMtime(dataDir, 'characters.json'),
    'artifacts.json': readFileMtime(dataDir, 'artifacts.json'),
    'weapons.json': readFileMtime(dataDir, 'weapons.json'),
    'teams.json': readFileMtime(dataDir, 'teams.json'),
  };
}

function resolveImageCheckDir(publicDir: string | undefined): string | undefined {
  if (!publicDir) return undefined;
  if (!fs.existsSync(publicDir)) {
    console.warn(
      `Каталог изображений ${publicDir} не найден — проверка наличия изображений при загрузке данных пропущена. ` +
        'Строгая проверка выполняется командой yarn validate:data.',
    );
    return undefined;
  }
  return publicDir;
}

function mtimesChanged(previous: FileMtimes, current: FileMtimes): boolean {
  return DATA_FILES.some((filename) => previous[filename] !== current[filename]);
}

function resolveGameplay(gameplay: RawGameplay, teams: TeamsDict): CharacterGameplay {
  return {
    teams: gameplay.teamIds.map((teamId) => {
      const team = teams[teamId];
      if (!team) {
        throw new Error(`Команда "${teamId}" не найдена в teams.json`);
      }
      return team;
    }),
    talents: gameplay.talents,
    constellations: gameplay.constellations,
  };
}

function buildGameData(raw: ParsedGameData): GameData {
  const characters = raw.characters.map((rawCharacter): Character => {
    const { gameplay, ...character } = rawCharacter;
    if (!gameplay) return character;
    return { ...character, gameplay: resolveGameplay(gameplay, raw.teams) };
  });

  const summaries = raw.characters.map((rawCharacter): CharacterSummary => {
    const { gameplay: _gameplay, ...summary } = rawCharacter;
    return summary;
  });

  return {
    characters,
    summaries,
    artifacts: raw.artifacts,
    weapons: raw.weapons,
  };
}

function loadFromDisk(dataDir: string, publicDir: string | undefined): DiskState {
  // Снимаем mtime до чтения: если файл изменится во время загрузки,
  // следующий запрос увидит расхождение и перечитает данные.
  const mtimes = readFileMtimes(dataDir);
  const raw: RawGameData = {
    characters: readJsonFile(dataDir, 'characters.json'),
    artifacts: readJsonFile(dataDir, 'artifacts.json'),
    weapons: readJsonFile(dataDir, 'weapons.json'),
    teams: readJsonFile(dataDir, 'teams.json'),
  };

  const errors = validateGameData(raw, publicDir ? { publicDir } : {});
  if (errors.length > 0) {
    throw new Error(
      `Ошибка валидации данных (${dataDir}):\n${errors.map((error) => ` - ${error}`).join('\n')}`,
    );
  }

  const parsed = parseGameData(raw);
  return {
    data: buildGameData(parsed),
    mtimes,
  };
}

export function createDataService(options: DataServiceOptions): GameDataService {
  const { dataDir, watchByMtime = false, publicDir, onReloadError } = options;
  const imageCheckDir = resolveImageCheckDir(publicDir);
  // Eager-загрузка и валидация при создании сервиса: ошибка в данных всплывает сразу.
  let state: DiskState = loadFromDisk(dataDir, imageCheckDir);
  let lastMtimeError: string | null = null;

  const refreshIfChanged = (): void => {
    if (!watchByMtime) return;

    let currentMtimes: FileMtimes;
    try {
      currentMtimes = readFileMtimes(dataDir);
      lastMtimeError = null;
    } catch (error) {
      const reloadError = toError(error);
      // Не повторяем одну и ту же ошибку statSync на каждый запрос, пока
      // файл недоступен; после успешного чтения mtime снова сможем сообщить.
      if (lastMtimeError !== reloadError.message) {
        lastMtimeError = reloadError.message;
        onReloadError?.(reloadError);
      }
      return;
    }
    if (!mtimesChanged(state.mtimes, currentMtimes)) return;

    try {
      state = loadFromDisk(dataDir, imageCheckDir);
    } catch (error) {
      // В dev-режиме сохраняем последние валидные данные и запоминаем mtime,
      // чтобы не повторять неудачную загрузку на каждый запрос.
      state = { data: state.data, mtimes: currentMtimes };
      onReloadError?.(toError(error));
    }
  };

  const reload = (): void => {
    state = loadFromDisk(dataDir, imageCheckDir);
    lastMtimeError = null;
  };

  return {
    reload,
    getCharacters: (): Character[] => {
      refreshIfChanged();
      return state.data.characters;
    },
    getCharacterSummaries: (): CharacterSummary[] => {
      refreshIfChanged();
      return state.data.summaries;
    },
    getCharacterById: (id: string): Character | undefined => {
      refreshIfChanged();
      return state.data.characters.find((character) => character.id === id);
    },
    getArtifacts: (): ArtifactsDict => {
      refreshIfChanged();
      return state.data.artifacts;
    },
    getWeapons: (): WeaponsDict => {
      refreshIfChanged();
      return state.data.weapons;
    },
  };
}

const defaultService = createDataService({
  dataDir: DATA_DIR,
  watchByMtime: config.enableDataWatch,
  publicDir: config.checkImagesOnStart ? config.publicDir : undefined,
  onReloadError: (error) => {
    console.error(
      `Не удалось перечитать данные из ${DATA_DIR}, используются предыдущие:\n${error.message}`,
    );
  },
});

export function reloadGameData(): void {
  defaultService.reload();
}

export function getCharacters(): Character[] {
  return defaultService.getCharacters();
}

export function getCharacterSummaries(): CharacterSummary[] {
  return defaultService.getCharacterSummaries();
}

export function getCharacterById(id: string): Character | undefined {
  return defaultService.getCharacterById(id);
}

export function getArtifacts(): ArtifactsDict {
  return defaultService.getArtifacts();
}

export function getWeapons(): WeaponsDict {
  return defaultService.getWeapons();
}
