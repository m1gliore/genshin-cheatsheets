import * as fs from 'fs';
import * as path from 'path';
import type {
  ArtifactsDict,
  Character,
  CharacterGameplay,
  CharacterSummary,
  Team,
  WeaponsDict,
} from '@shared/types';
import { validateGameData } from './dataValidation';

export const DATA_DIR = path.join(__dirname, '../../data');
export const DATA_FILES = [
  'characters.json',
  'artifacts.json',
  'weapons.json',
  'teams.json',
] as const;

export type TeamsDict = Record<string, Team>;

type RawGameplay = {
  teamIds: string[];
  talents: CharacterGameplay['talents'];
  constellations: CharacterGameplay['constellations'];
};

type RawCharacter = Omit<Character, 'gameplay'> & { gameplay?: RawGameplay };

interface RawGameData {
  characters: RawCharacter[];
  artifacts: ArtifactsDict;
  weapons: WeaponsDict;
  teams: TeamsDict;
}

interface GameData {
  characters: Character[];
  summaries: CharacterSummary[];
  artifacts: ArtifactsDict;
  weapons: WeaponsDict;
}

function readJsonFile(filename: string): unknown {
  const filePath = path.join(DATA_DIR, filename);
  let content: string;
  try {
    content = fs.readFileSync(filePath, 'utf-8');
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Не удалось прочитать ${filePath}: ${reason}`);
  }
  try {
    return JSON.parse(content) as unknown;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Некорректный JSON в ${filePath}: ${reason}`);
  }
}

function resolveGameplay(gameplay: RawGameplay, teams: TeamsDict): CharacterGameplay {
  return {
    teams: gameplay.teamIds.map((teamId) => teams[teamId]),
    talents: gameplay.talents,
    constellations: gameplay.constellations,
  };
}

function buildGameData(raw: RawGameData): GameData {
  const characters = raw.characters.map((rawCharacter): Character => {
    const { gameplay, ...character } = rawCharacter;
    if (!gameplay) return character;
    return { ...character, gameplay: resolveGameplay(gameplay, raw.teams) };
  });
  const summaries = raw.characters.map(({ gameplay: _gameplay, ...summary }) => summary);

  return {
    characters,
    summaries,
    artifacts: raw.artifacts,
    weapons: raw.weapons,
  };
}

function loadGameDataFromDisk(): GameData {
  const raw = {
    characters: readJsonFile('characters.json'),
    artifacts: readJsonFile('artifacts.json'),
    weapons: readJsonFile('weapons.json'),
    teams: readJsonFile('teams.json'),
  };

  const errors = validateGameData(raw);
  if (errors.length > 0) {
    throw new Error(
      `Ошибка валидации данных (${DATA_DIR}):\n${errors.map((error) => ` - ${error}`).join('\n')}`,
    );
  }

  // Данные проверены validateGameData, поэтому приведение безопасно.
  return buildGameData(raw as unknown as RawGameData);
}

// Данные читаются и валидируются при старте приложения (fail fast).
let gameData = loadGameDataFromDisk();

/** Перечитывает и валидирует JSON; при ошибке оставляет предыдущие данные. */
export function reloadGameData(): void {
  gameData = loadGameDataFromDisk();
}

export const getCharacters = (): Character[] => gameData.characters;

export const getCharacterSummaries = (): CharacterSummary[] => gameData.summaries;

export const getCharacterById = (id: string): Character | undefined =>
  gameData.characters.find((character) => character.id === id);

export const getArtifacts = (): ArtifactsDict => gameData.artifacts;

export const getWeapons = (): WeaponsDict => gameData.weapons;
