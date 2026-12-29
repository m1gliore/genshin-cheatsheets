import * as fs from 'fs';
import * as path from 'path';
import type { ZodIssue } from 'zod';
import { GameDataSchema, type ParsedGameData, type RawGameData } from '../schemas/gameData';

export type { ParsedGameData, RawGameData };
export { parseGameData } from '../schemas/gameData';

export interface ValidationOptions {
  /** Если указан, проверяется наличие файлов изображений в public-каталоге клиента. */
  publicDir?: string;
}

const CANONICAL_ATOMIC_STATS = new Set([
  'HP',
  'Сила атаки',
  'Защита',
  'Процент от HP',
  'Процент от силы атаки',
  'Процент от защиты',
  'Мастерство стихий',
  'Восст. энергии',
  'Шанс крит. попадания',
  'Крит. урон',
  'Бонус лечения',
  'Бонус физ. урона',
  'Бонус элем. урона',
  'Бонус Гидро урона',
  'Бонус Крио урона',
  'Бонус Пиро урона',
  'Бонус Электро урона',
  'Бонус Анемо урона',
  'Бонус Гео урона',
  'Бонус Дендро урона',
]);

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

/** Разбирает строку стата на атомарные названия: «/» разделяет варианты, скобки — уточнения. */
export function parseStatAtoms(value: string): string[] {
  return value
    .replace(/\([^)]*\)/g, '')
    .split('/')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

interface FormattedIssue {
  path: string;
  message: string;
  basicTypeError: boolean;
}

function formatIssuePath(segments: ReadonlyArray<PropertyKey>): string {
  let result = '';
  for (const segment of segments) {
    if (typeof segment === 'number') {
      result += `[${segment}]`;
    } else {
      const key = String(segment);
      result = result ? `${result}.${key}` : key;
    }
  }
  return result || 'данные';
}

function collectIssues(
  issue: ZodIssue,
  parentPath: ReadonlyArray<PropertyKey> = [],
): FormattedIssue[] {
  const path = [...parentPath, ...issue.path];

  if (issue.code === 'invalid_union') {
    const deepNested = issue.errors.flatMap((group) =>
      group.filter((nestedIssue) => nestedIssue.path.length > 0),
    );
    if (deepNested.length > 0) {
      return deepNested.flatMap((nestedIssue) => collectIssues(nestedIssue, path));
    }

    const nested = issue.errors.flatMap((group) =>
      group.flatMap((nestedIssue) => collectIssues(nestedIssue, path)),
    );
    const specific = nested.filter((item) => !item.basicTypeError);
    if (specific.length > 0) {
      return specific;
    }
    return [{ path: formatIssuePath(path), message: issue.message, basicTypeError: false }];
  }

  const basicTypeError = issue.code === 'invalid_type' || issue.code === 'invalid_value';
  let message = issue.message;
  if (issue.code === 'unrecognized_keys') {
    message = `лишние поля: ${issue.keys.join(', ')}`;
  } else if (basicTypeError && /^Invalid input/.test(message)) {
    message = 'недопустимое значение';
  }

  return [{ path: formatIssuePath(path), message, basicTypeError }];
}

function formatSchemaErrors(issues: readonly ZodIssue[]): string[] {
  const messages = new Set<string>();
  for (const issue of issues) {
    for (const formatted of collectIssues(issue)) {
      messages.add(`${formatted.path}: ${formatted.message}`);
    }
  }
  return [...messages];
}

function checkImage(
  value: unknown,
  where: string,
  publicDir: string | undefined,
  errors: string[],
): void {
  if (!isNonEmptyString(value)) return;

  if (!value.startsWith('/images/')) {
    errors.push(`${where}: путь к изображению должен начинаться с /images/ (${value})`);
    return;
  }
  if (!publicDir) return;

  const root = path.resolve(publicDir);
  const absolutePath = path.join(root, value);
  if (
    !absolutePath.startsWith(root + path.sep) ||
    !fs.existsSync(absolutePath) ||
    !fs.statSync(absolutePath).isFile()
  ) {
    errors.push(`${where}: файл изображения не найден: ${value}`);
  }
}

function checkUniqueStrings(value: unknown, where: string, errors: string[]): void {
  if (!Array.isArray(value)) return;
  const seen = new Set<string>();
  value.forEach((item, index) => {
    if (typeof item !== 'string') return;
    if (seen.has(item)) {
      errors.push(`${where}[${index}]: значение "${item}" повторяется`);
    }
    seen.add(item);
  });
}

function checkStatName(value: unknown, where: string, errors: string[]): void {
  if (!isNonEmptyString(value)) return;
  if (value.includes('%')) {
    errors.push(
      `${where}: используйте словесное обозначение стата без "%" (например, "Процент от HP")`,
    );
    return;
  }

  const withoutNotes = value.replace(/\([^)]*\)/g, '');
  if (/[()]/.test(withoutNotes)) {
    errors.push(`${where}: некорректные скобки в стате "${value}"`);
    return;
  }
  if (withoutNotes.split('/').some((part) => part.trim().length === 0)) {
    errors.push(`${where}: пустой стат в составной строке "${value}"`);
    return;
  }

  for (const atom of parseStatAtoms(value)) {
    if (!CANONICAL_ATOMIC_STATS.has(atom)) {
      errors.push(`${where}: неизвестный стат "${atom}" (строка "${value}")`);
    }
  }
}

function checkForeignCharacterMention(
  name: string,
  desc: string,
  characterId: string,
  characterNames: Map<string, string>,
  where: string,
  errors: string[],
): void {
  const text = `${name} ${desc}`.toLowerCase();
  for (const [id, foreignName] of characterNames) {
    if (id === characterId) continue;
    if (text.includes(foreignName.toLowerCase())) {
      errors.push(`${where}: упоминается другой персонаж "${foreignName}" (${id})`);
    }
  }
}

function checkGameplay(
  character: Record<string, unknown>,
  characterId: string,
  characterNames: Map<string, string>,
  teamIds: Set<string>,
  errors: string[],
): void {
  const where = `characters.${characterId}.gameplay`;
  const { gameplay } = character;
  if (!isObject(gameplay)) return;

  if (Array.isArray(gameplay.teamIds)) {
    const seenTeamIds = new Set<string>();
    gameplay.teamIds.forEach((teamId, index) => {
      if (!isNonEmptyString(teamId)) return;
      const teamWhere = `${where}.teamIds[${index}]`;
      if (!teamIds.has(teamId)) {
        errors.push(`${teamWhere}: команда "${teamId}" не найдена в teams.json`);
        return;
      }
      if (seenTeamIds.has(teamId)) {
        errors.push(`${teamWhere}: дубликат команды "${teamId}"`);
        return;
      }
      seenTeamIds.add(teamId);
    });
  }

  if (Array.isArray(gameplay.talents)) {
    const seenTalentNames = new Set<string>();
    gameplay.talents.forEach((talent, index) => {
      if (!isObject(talent)) return;
      const talentWhere = `${where}.talents[${index}]`;
      const name = isNonEmptyString(talent.name) ? talent.name : '';
      if (name) {
        if (seenTalentNames.has(name)) {
          errors.push(`${talentWhere}.name: талант "${name}" указан повторно`);
        } else {
          seenTalentNames.add(name);
        }
      }
      const desc = isNonEmptyString(talent.desc) ? talent.desc : '';
      if (name || desc) {
        checkForeignCharacterMention(name, desc, characterId, characterNames, talentWhere, errors);
      }
    });
  }

  if (Array.isArray(gameplay.constellations)) {
    const seenLevels = new Set<number>();
    gameplay.constellations.forEach((constellation, index) => {
      if (!isObject(constellation)) return;
      const constellationWhere = `${where}.constellations[${index}]`;
      if (typeof constellation.level === 'number' && Number.isInteger(constellation.level)) {
        if (seenLevels.has(constellation.level)) {
          errors.push(
            `${constellationWhere}.level: созвездие ${constellation.level} описано повторно`,
          );
        } else {
          seenLevels.add(constellation.level);
        }
      }
      const desc = isNonEmptyString(constellation.desc) ? constellation.desc : '';
      if (desc) {
        checkForeignCharacterMention(
          '',
          desc,
          characterId,
          characterNames,
          constellationWhere,
          errors,
        );
      }
    });
  }
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }
  if (isObject(value)) {
    const entries = Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value) ?? 'undefined';
}

export function validateGameData(data: RawGameData, options: ValidationOptions = {}): string[] {
  const errors: string[] = [];
  const parseResult = GameDataSchema.safeParse(data);
  if (!parseResult.success) {
    errors.push(...formatSchemaErrors(parseResult.error.issues));
  }

  const { characters, artifacts, weapons, teams } = data;

  // --- Оружие ---
  const weaponIds = new Set<string>();
  const weaponTypes = new Map<string, string>();
  if (isObject(weapons)) {
    for (const [id, weapon] of Object.entries(weapons)) {
      weaponIds.add(id);
      if (!isObject(weapon)) continue;
      if (isNonEmptyString(weapon.type)) {
        weaponTypes.set(id, weapon.type);
      }
      checkImage(weapon.image, `weapons.${id}.image`, options.publicDir, errors);
    }
  }

  // --- Артефакты ---
  const artifactIds = new Set<string>();
  if (isObject(artifacts)) {
    for (const [id, artifact] of Object.entries(artifacts)) {
      artifactIds.add(id);
      if (!isObject(artifact)) continue;
      if (Array.isArray(artifact.image)) {
        artifact.image.forEach((image, index) =>
          checkImage(image, `artifacts.${id}.image[${index}]`, options.publicDir, errors),
        );
      } else {
        checkImage(artifact.image, `artifacts.${id}.image`, options.publicDir, errors);
      }
    }
  }

  // --- Команды ---
  const teamIds = new Set<string>();
  const teamTitles = new Map<string, string>();
  if (isObject(teams)) {
    for (const [id, team] of Object.entries(teams)) {
      teamIds.add(id);
      if (!isNonEmptyString(id)) {
        errors.push(`teams: id команды не должен быть пустым`);
      }
      if (!isObject(team)) continue;
      if (isNonEmptyString(team.title)) {
        const existingTeamId = teamTitles.get(team.title);
        if (existingTeamId) {
          errors.push(
            `teams.${id}.title: название "${team.title}" уже используется командой teams.${existingTeamId}`,
          );
        } else {
          teamTitles.set(team.title, id);
        }
      }
      if (Array.isArray(team.characters)) {
        const seenMemberNames = new Set<string>();
        team.characters.forEach((member, memberIndex) => {
          if (!isObject(member)) return;
          const memberWhere = `teams.${id}.characters[${memberIndex}]`;
          if (isNonEmptyString(member.name)) {
            if (seenMemberNames.has(member.name)) {
              errors.push(`${memberWhere}.name: участник "${member.name}" указан повторно`);
            } else {
              seenMemberNames.add(member.name);
            }
          }
          checkImage(member.image, `${memberWhere}.image`, options.publicDir, errors);
        });
      }
    }
  }

  // --- Персонажи ---
  if (!Array.isArray(characters)) {
    return errors;
  }

  const characterIds = new Set<string>();
  const characterNames = new Map<string, string>();
  for (const character of characters) {
    if (isObject(character) && isNonEmptyString(character.id) && isNonEmptyString(character.name)) {
      characterNames.set(character.id, character.name);
    }
  }

  const gameplayOwners = new Map<string, string>();

  characters.forEach((character, index) => {
    const idPart =
      isObject(character) && isNonEmptyString(character.id) ? ` (${character.id})` : '';
    const where = `characters[${index}]${idPart}`;
    if (!isObject(character)) return;

    let characterId = '';
    if (isNonEmptyString(character.id)) {
      if (characterIds.has(character.id)) {
        errors.push(`${where}.id: дубликат id "${character.id}"`);
      } else {
        characterIds.add(character.id);
      }
      characterId = character.id;
    }
    checkImage(character.image, `${where}.image`, options.publicDir, errors);

    const characterWeaponType = isNonEmptyString(character.weaponType)
      ? character.weaponType
      : null;
    const checkWeaponCompatibility = (weaponId: string, weaponWhere: string): void => {
      if (!characterWeaponType) return;
      const weaponType = weaponTypes.get(weaponId);
      if (weaponType && weaponType !== characterWeaponType) {
        errors.push(
          `${weaponWhere}: оружие "${weaponId}" имеет тип "${weaponType}", несовместимый с типом персонажа "${characterWeaponType}"`,
        );
      }
    };

    if (typeof character.bestWeaponId === 'string' && isNonEmptyString(character.bestWeaponId)) {
      if (!weaponIds.has(character.bestWeaponId)) {
        errors.push(
          `${where}.bestWeaponId: оружие "${character.bestWeaponId}" не найдено в weapons.json`,
        );
      } else {
        checkWeaponCompatibility(character.bestWeaponId, `${where}.bestWeaponId`);
      }
    }

    if (Array.isArray(character.altWeaponIds)) {
      if (character.altWeaponIds.length === 0) {
        errors.push(`${where}.altWeaponIds: ожидался непустой массив`);
      }
      const seenAltWeapons = new Set<string>();
      character.altWeaponIds.forEach((weaponId, weaponIndex) => {
        if (!isNonEmptyString(weaponId)) return;
        const weaponWhere = `${where}.altWeaponIds[${weaponIndex}]`;
        if (!weaponIds.has(weaponId)) {
          errors.push(`${weaponWhere}: оружие "${weaponId}" не найдено в weapons.json`);
        } else {
          checkWeaponCompatibility(weaponId, weaponWhere);
        }
        if (weaponId === character.bestWeaponId) {
          errors.push(
            `${where}.altWeaponIds: лучшее оружие "${weaponId}" не должно повторяться в альтернативах`,
          );
        }
        if (seenAltWeapons.has(weaponId)) {
          errors.push(`${where}.altWeaponIds: дубликат "${weaponId}"`);
        }
        seenAltWeapons.add(weaponId);
      });
    }

    if (isNonEmptyString(character.bestArtifactId) && !artifactIds.has(character.bestArtifactId)) {
      errors.push(
        `${where}.bestArtifactId: артефакт "${character.bestArtifactId}" не найден в artifacts.json`,
      );
    }
    if (
      character.altArtifactId !== null &&
      isNonEmptyString(character.altArtifactId) &&
      !artifactIds.has(character.altArtifactId)
    ) {
      errors.push(
        `${where}.altArtifactId: артефакт "${character.altArtifactId}" не найден в artifacts.json`,
      );
    }

    if (isObject(character.mainStats)) {
      for (const slot of ['sands', 'goblet', 'circlet'] as const) {
        checkStatName(character.mainStats[slot], `${where}.mainStats.${slot}`, errors);
      }
    }

    if (Array.isArray(character.subStats)) {
      if (character.subStats.length === 0) {
        errors.push(`${where}.subStats: ожидалось минимум 1 элемент(ов), получено 0`);
      }
      checkUniqueStrings(character.subStats, `${where}.subStats`, errors);
      character.subStats.forEach((stat, statIndex) => {
        checkStatName(stat, `${where}.subStats[${statIndex}]`, errors);
      });
    }

    if (Array.isArray(character.notes)) {
      if (character.notes.length === 0) {
        errors.push(`${where}.notes: ожидалось минимум 1 элемент(ов), получено 0`);
      }
      checkUniqueStrings(character.notes, `${where}.notes`, errors);
    }

    if (character.gameplay !== undefined) {
      if (isObject(character.gameplay)) {
        checkGameplay(character, characterId || String(index), characterNames, teamIds, errors);

        const signature = stableStringify(character.gameplay);
        const owner = gameplayOwners.get(signature);
        if (owner) {
          errors.push(
            `${where}.gameplay: блок полностью совпадает с gameplay персонажа "${owner}"`,
          );
        } else {
          gameplayOwners.set(signature, characterId || String(index));
        }
      }

      if (
        Array.isArray(character.notes) &&
        character.notes.some(
          (note) => typeof note === 'string' && note.toLowerCase().includes('приоритет талантов'),
        )
      ) {
        errors.push(
          `${where}.notes: приоритет талантов уже задан в gameplay.talents — уберите дубликат из notes`,
        );
      }
    }
  });

  return errors;
}
