import { z } from 'zod';
import type { Team, TeamCharacter } from '@shared/types';
import { ImagePathSchema, NonEmptyStringSchema } from './common';

export type TeamsDict = Record<string, Team>;

export const TeamCharacterSchema: z.ZodType<TeamCharacter> = z
  .object({
    name: NonEmptyStringSchema,
    image: ImagePathSchema,
    reason: NonEmptyStringSchema,
  })
  .strict();

export const TeamSchema: z.ZodType<Team> = z
  .object({
    title: NonEmptyStringSchema,
    characters: z
      .array(TeamCharacterSchema, { error: 'ожидался непустой массив' })
      .min(1, { error: 'ожидался непустой массив' }),
  })
  .strict();

export const TeamsDictSchema: z.ZodType<TeamsDict> = z.record(z.string(), TeamSchema);
