import { z } from 'zod';
import type { Character, CharacterGameplay, Constellation, Talent } from '@shared/types';
import {
  ElementSchema,
  ImagePathSchema,
  NonEmptyStringSchema,
  PrioritySchema,
  WeaponTypeSchema,
} from './common';
import { TeamSchema } from './team';

export type RawGameplay = {
  teamIds: string[];
  talents: CharacterGameplay['talents'];
  constellations: CharacterGameplay['constellations'];
};

export type RawCharacter = Omit<Character, 'gameplay'> & { gameplay?: RawGameplay };

const RaritySchema = z.union([z.literal(4), z.literal(5)], { error: 'ожидалось 4 или 5' });

const MainStatsSchema = z
  .object({
    sands: NonEmptyStringSchema,
    goblet: NonEmptyStringSchema,
    circlet: NonEmptyStringSchema,
  })
  .strict();

export const TalentSchema: z.ZodType<Talent> = z
  .object({
    name: NonEmptyStringSchema,
    priority: PrioritySchema,
    desc: NonEmptyStringSchema,
  })
  .strict();

export const ConstellationSchema: z.ZodType<Constellation> = z
  .object({
    level: z
      .number({ error: 'ожидалось целое число от 1 до 6' })
      .int({ error: 'ожидалось целое число от 1 до 6' })
      .min(1, { error: 'ожидалось целое число от 1 до 6' })
      .max(6, { error: 'ожидалось целое число от 1 до 6' }),
    desc: NonEmptyStringSchema,
    isKey: z.boolean({ error: 'ожидался boolean' }),
  })
  .strict();

export const CharacterGameplaySchema: z.ZodType<CharacterGameplay> = z
  .object({
    teams: z.array(TeamSchema, { error: 'ожидался массив команд' }),
    talents: z.array(TalentSchema, { error: 'ожидался массив талантов' }),
    constellations: z.array(ConstellationSchema, { error: 'ожидался массив созвездий' }),
  })
  .strict();

export const RawGameplaySchema: z.ZodType<RawGameplay> = z
  .object({
    teamIds: z.array(NonEmptyStringSchema, { error: 'ожидался массив id команд' }),
    talents: z.array(TalentSchema, { error: 'ожидался массив талантов' }),
    constellations: z.array(ConstellationSchema, { error: 'ожидался массив созвездий' }),
  })
  .strict();

const characterBaseFields = {
  id: NonEmptyStringSchema,
  name: NonEmptyStringSchema,
  element: ElementSchema,
  weaponType: WeaponTypeSchema,
  rarity: RaritySchema,
  image: ImagePathSchema,
  bestWeaponId: NonEmptyStringSchema,
  altWeaponIds: z.array(NonEmptyStringSchema, { error: 'ожидался массив id оружия' }),
  bestArtifactId: NonEmptyStringSchema,
  altArtifactId: z.union([NonEmptyStringSchema, z.null()], {
    error: 'ожидался id артефакта или null',
  }),
  mainStats: MainStatsSchema,
  subStats: z.array(NonEmptyStringSchema, { error: 'ожидался массив строк' }),
  notes: z.array(NonEmptyStringSchema, { error: 'ожидался массив строк' }),
};

export const CharacterSchema: z.ZodType<Character> = z
  .object({
    ...characterBaseFields,
    gameplay: CharacterGameplaySchema.optional(),
  })
  .strict();

export const RawCharacterSchema: z.ZodType<RawCharacter> = z
  .object({
    ...characterBaseFields,
    gameplay: RawGameplaySchema.optional(),
  })
  .strict();

export const CharactersFileSchema: z.ZodType<RawCharacter[]> = z.array(RawCharacterSchema, {
  error: 'ожидался массив персонажей',
});
