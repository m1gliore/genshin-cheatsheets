import { z } from 'zod';
import type { Artifact, ArtifactBonus, ArtifactsDict } from '@shared/types';
import { ImagePathSchema, NonEmptyStringSchema } from './common';

export const ArtifactBonusSchema: z.ZodType<ArtifactBonus> = z
  .object({
    label: NonEmptyStringSchema,
    desc: NonEmptyStringSchema,
  })
  .strict();

const ArtifactImageSchema = z.union(
  [
    ImagePathSchema,
    z.tuple([ImagePathSchema, ImagePathSchema], {
      error: 'массив должен содержать ровно 2 изображения',
    }),
  ],
  { error: 'ожидалось изображение или массив из двух изображений' },
);

export const ArtifactSchema: z.ZodType<Artifact> = z
  .object({
    name: NonEmptyStringSchema,
    image: ArtifactImageSchema,
    bonuses: z
      .array(ArtifactBonusSchema, { error: 'ожидался непустой массив бонусов' })
      .min(1, { error: 'ожидался непустой массив бонусов' }),
  })
  .strict();

export const ArtifactsDictSchema: z.ZodType<ArtifactsDict> = z.record(z.string(), ArtifactSchema);
