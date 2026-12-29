import { z } from 'zod';
import type { ArtifactsDict, WeaponsDict } from '@shared/types';
import { CharactersFileSchema, type RawCharacter } from './character';
import { ArtifactsDictSchema } from './artifact';
import { WeaponsDictSchema } from './weapon';
import { TeamsDictSchema, type TeamsDict } from './team';

export interface RawGameData {
  characters: unknown;
  artifacts: unknown;
  weapons: unknown;
  teams: unknown;
}

export interface ParsedGameData {
  characters: RawCharacter[];
  artifacts: ArtifactsDict;
  weapons: WeaponsDict;
  teams: TeamsDict;
}

export const GameDataSchema: z.ZodType<ParsedGameData> = z
  .object({
    characters: CharactersFileSchema,
    artifacts: ArtifactsDictSchema,
    weapons: WeaponsDictSchema,
    teams: TeamsDictSchema,
  })
  .strict();

export function parseGameData(raw: RawGameData): ParsedGameData {
  return GameDataSchema.parse(raw);
}
