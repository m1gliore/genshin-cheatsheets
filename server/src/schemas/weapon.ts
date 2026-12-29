import { z } from 'zod';
import type { Weapon, WeaponsDict } from '@shared/types';
import { ImagePathSchema, NonEmptyStringSchema, WeaponTypeSchema } from './common';

const BaseAtkSchema = z
  .string({ error: 'ожидалась числовая строка' })
  .refine((value) => value.trim() !== '' && Number.isFinite(Number(value)), {
    error: 'ожидалась числовая строка',
  });

const BonusStatSchema = NonEmptyStringSchema.refine((value) => !/\d,\d/.test(value), {
  error: 'десятичная дробь должна записываться через точку',
});

export const WeaponSchema: z.ZodType<Weapon> = z
  .object({
    name: NonEmptyStringSchema,
    type: WeaponTypeSchema,
    image: ImagePathSchema,
    baseAtk: BaseAtkSchema,
    bonusStat: BonusStatSchema,
    skillEffect: NonEmptyStringSchema,
  })
  .strict();

export const WeaponsDictSchema: z.ZodType<WeaponsDict> = z.record(z.string(), WeaponSchema);
