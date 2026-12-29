import { z } from 'zod';

export const NonEmptyStringSchema = z
  .string({ error: 'ожидалась непустая строка' })
  .refine((value) => value.trim().length > 0, { error: 'ожидалась непустая строка' });

export const ImagePathSchema = z
  .string({ error: 'путь к изображению должен быть непустой строкой' })
  .refine((value) => value.trim().length > 0, {
    error: 'путь к изображению должен быть непустой строкой',
  });

export const ElementSchema = z.enum(
  ['Hydro', 'Cryo', 'Pyro', 'Electro', 'Anemo', 'Geo', 'Dendro'],
  { error: 'недопустимое значение' },
);

export const WeaponTypeSchema = z.enum(['Catalyst', 'Sword', 'Claymore', 'Polearm', 'Bow'], {
  error: 'недопустимое значение',
});

export const PrioritySchema = z.enum(['high', 'medium', 'low'], {
  error: 'недопустимое значение',
});
