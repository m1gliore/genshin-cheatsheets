import * as fs from 'fs';
import * as path from 'path';

const ELEMENTS = new Set(['Hydro', 'Cryo', 'Pyro', 'Electro', 'Anemo', 'Geo', 'Dendro']);
const WEAPON_TYPES = new Set(['Catalyst', 'Sword', 'Claymore', 'Polearm', 'Bow']);
const PRIORITIES = new Set(['high', 'medium', 'low']);

export interface RawGameData {
  characters: unknown;
  artifacts: unknown;
  weapons: unknown;
  teams: unknown;
}

export interface ValidationOptions {
  /** Если указан, проверяется наличие файлов изображений в public-каталоге клиента. */
  publicDir?: string;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

function checkImage(
  value: unknown,
  where: string,
  publicDir: string | undefined,
  errors: string[],
): void {
  if (!isNonEmptyString(value)) {
    errors.push(`${where}: путь к изображению должен быть непустой строкой`);
    return;
  }
  if (!value.startsWith('/images/')) {
    errors.push(`${where}: путь к изображению должен начинаться с /images/ (${value})`);
    return;
  }
  if (!publicDir) return;

  const absolutePath = path.join(publicDir, value);
  if (
    !absolutePath.startsWith(publicDir + path.sep) ||
    !fs.existsSync(absolutePath) ||
    !fs.statSync(absolutePath).isFile()
  ) {
    errors.push(`${where}: файл изображения не найден: ${value}`);
  }
}

function checkStringArray(value: unknown, where: string, errors: string[], minLength = 0): void {
  if (!Array.isArray(value)) {
    errors.push(`${where}: ожидался массив строк`);
    return;
  }
  if (value.length < minLength) {
    errors.push(`${where}: ожидалось минимум ${minLength} элемент(ов), получено ${value.length}`);
  }
  value.forEach((item, index) => {
    if (!isNonEmptyString(item)) {
      errors.push(`${where}[${index}]: ожидалась непустая строка`);
    }
  });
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
  if (typeof value !== 'string') return;
  if (value.includes('%')) {
    errors.push(
      `${where}: используйте словесное обозначение стата без "%" (например, "Процент от HP")`,
    );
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
  options: ValidationOptions,
  errors: string[],
): void {
  const where = `characters.${characterId}.gameplay`;
  const { gameplay } = character;

  if (!isObject(gameplay)) {
    errors.push(`${where}: ожидался объект`);
    return;
  }

  if (!Array.isArray(gameplay.teamIds)) {
    errors.push(`${where}.teamIds: ожидался массив id команд`);
  } else {
    const seenTeamIds = new Set<string>();
    gameplay.teamIds.forEach((teamId, index) => {
      const teamWhere = `${where}.teamIds[${index}]`;
      if (!isNonEmptyString(teamId) || !teamIds.has(teamId)) {
        errors.push(`${teamWhere}: команда "${String(teamId)}" не найдена в teams.json`);
        return;
      }
      if (seenTeamIds.has(teamId)) {
        errors.push(`${teamWhere}: дубликат команды "${teamId}"`);
        return;
      }
      seenTeamIds.add(teamId);
    });
  }

  if (!Array.isArray(gameplay.talents)) {
    errors.push(`${where}.talents: ожидался массив`);
  } else {
    const seenTalentNames = new Set<string>();
    gameplay.talents.forEach((talent, index) => {
      const talentWhere = `${where}.talents[${index}]`;
      if (!isObject(talent)) {
        errors.push(`${talentWhere}: ожидался объект`);
        return;
      }
      const name = isNonEmptyString(talent.name) ? talent.name : '';
      if (!name) {
        errors.push(`${talentWhere}.name: ожидалась непустая строка`);
      } else if (seenTalentNames.has(name)) {
        errors.push(`${talentWhere}.name: талант "${name}" указан повторно`);
      } else {
        seenTalentNames.add(name);
      }
      if (!isNonEmptyString(talent.priority) || !PRIORITIES.has(talent.priority)) {
        errors.push(`${talentWhere}.priority: недопустимое значение "${String(talent.priority)}"`);
      }
      const desc = isNonEmptyString(talent.desc) ? talent.desc : '';
      if (!desc) errors.push(`${talentWhere}.desc: ожидалась непустая строка`);
      if (name || desc) {
        checkForeignCharacterMention(name, desc, characterId, characterNames, talentWhere, errors);
      }
    });
  }

  if (!Array.isArray(gameplay.constellations)) {
    errors.push(`${where}.constellations: ожидался массив`);
  } else {
    const seenLevels = new Set<number>();
    gameplay.constellations.forEach((constellation, index) => {
      const constellationWhere = `${where}.constellations[${index}]`;
      if (!isObject(constellation)) {
        errors.push(`${constellationWhere}: ожидался объект`);
        return;
      }
      const level = constellation.level;
      if (typeof level !== 'number' || !Number.isInteger(level) || level < 1 || level > 6) {
        errors.push(`${constellationWhere}.level: ожидалось целое число от 1 до 6`);
      } else if (seenLevels.has(level)) {
        errors.push(`${constellationWhere}.level: созвездие ${level} описано повторно`);
      } else {
        seenLevels.add(level);
      }
      const desc = isNonEmptyString(constellation.desc) ? constellation.desc : '';
      if (!desc) errors.push(`${constellationWhere}.desc: ожидалась непустая строка`);
      if (typeof constellation.isKey !== 'boolean') {
        errors.push(`${constellationWhere}.isKey: ожидался boolean`);
      }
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

export function validateGameData(data: RawGameData, options: ValidationOptions = {}): string[] {
  const errors: string[] = [];
  const { characters, artifacts, weapons, teams } = data;

  // --- Оружие ---
  const weaponIds = new Set<string>();
  const weaponTypes = new Map<string, string>();
  if (!isObject(weapons)) {
    errors.push('weapons.json: ожидался объект-словарь по id оружия');
  } else {
    for (const [id, weapon] of Object.entries(weapons)) {
      weaponIds.add(id);
      const where = `weapons.${id}`;
      if (!isObject(weapon)) {
        errors.push(`${where}: ожидался объект`);
        continue;
      }
      if (!isNonEmptyString(weapon.name)) errors.push(`${where}.name: ожидалась непустая строка`);
      if (!isNonEmptyString(weapon.type) || !WEAPON_TYPES.has(weapon.type)) {
        errors.push(`${where}.type: недопустимое значение "${String(weapon.type)}"`);
      } else {
        weaponTypes.set(id, weapon.type);
      }
      checkImage(weapon.image, `${where}.image`, options.publicDir, errors);

      const validBaseAtk =
        typeof weapon.baseAtk === 'string' &&
        weapon.baseAtk.trim() !== '' &&
        Number.isFinite(Number(weapon.baseAtk));
      if (!validBaseAtk) {
        errors.push(`${where}.baseAtk: ожидалась числовая строка`);
      }
      if (!isNonEmptyString(weapon.bonusStat)) {
        errors.push(`${where}.bonusStat: ожидалась непустая строка`);
      } else if (/\d,\d/.test(weapon.bonusStat)) {
        errors.push(
          `${where}.bonusStat: десятичная дробь должна записываться через точку ("${weapon.bonusStat}")`,
        );
      }
      if (!isNonEmptyString(weapon.skillEffect))
        errors.push(`${where}.skillEffect: ожидалась непустая строка`);
    }
  }

  // --- Артефакты ---
  const artifactIds = new Set<string>();
  if (!isObject(artifacts)) {
    errors.push('artifacts.json: ожидался объект-словарь по id артефакта');
  } else {
    for (const [id, artifact] of Object.entries(artifacts)) {
      artifactIds.add(id);
      const where = `artifacts.${id}`;
      if (!isObject(artifact)) {
        errors.push(`${where}: ожидался объект`);
        continue;
      }
      if (!isNonEmptyString(artifact.name)) errors.push(`${where}.name: ожидалась непустая строка`);

      if (Array.isArray(artifact.image)) {
        if (artifact.image.length !== 2) {
          errors.push(`${where}.image: массив должен содержать ровно 2 изображения`);
        }
        artifact.image.forEach((image, index) =>
          checkImage(image, `${where}.image[${index}]`, options.publicDir, errors),
        );
      } else {
        checkImage(artifact.image, `${where}.image`, options.publicDir, errors);
      }

      if (!Array.isArray(artifact.bonuses) || artifact.bonuses.length === 0) {
        errors.push(`${where}.bonuses: ожидался непустой массив бонусов`);
      } else {
        artifact.bonuses.forEach((bonus, index) => {
          const bonusWhere = `${where}.bonuses[${index}]`;
          if (!isObject(bonus)) {
            errors.push(`${bonusWhere}: ожидался объект`);
            return;
          }
          if (!isNonEmptyString(bonus.label))
            errors.push(`${bonusWhere}.label: ожидалась непустая строка`);
          if (!isNonEmptyString(bonus.desc))
            errors.push(`${bonusWhere}.desc: ожидалась непустая строка`);
        });
      }
    }
  }

  // --- Команды (общий справочник) ---
  const teamIds = new Set<string>();
  const teamTitles = new Map<string, string>();
  if (!isObject(teams)) {
    errors.push('teams.json: ожидался объект-словарь по id команды');
  } else {
    for (const [id, team] of Object.entries(teams)) {
      teamIds.add(id);
      const where = `teams.${id}`;
      if (!isNonEmptyString(id)) errors.push(`${where}: id команды не должен быть пустым`);
      if (!isObject(team)) {
        errors.push(`${where}: ожидался объект`);
        continue;
      }
      if (!isNonEmptyString(team.title)) {
        errors.push(`${where}.title: ожидалась непустая строка`);
      } else {
        const existingTeamId = teamTitles.get(team.title);
        if (existingTeamId) {
          errors.push(
            `${where}.title: название "${team.title}" уже используется командой teams.${existingTeamId}`,
          );
        } else {
          teamTitles.set(team.title, id);
        }
      }
      if (!Array.isArray(team.characters) || team.characters.length === 0) {
        errors.push(`${where}.characters: ожидался непустой массив`);
      } else {
        const seenMemberNames = new Set<string>();
        team.characters.forEach((member, memberIndex) => {
          const memberWhere = `${where}.characters[${memberIndex}]`;
          if (!isObject(member)) {
            errors.push(`${memberWhere}: ожидался объект`);
            return;
          }
          if (!isNonEmptyString(member.name)) {
            errors.push(`${memberWhere}.name: ожидалась непустая строка`);
          } else if (seenMemberNames.has(member.name)) {
            errors.push(`${memberWhere}.name: участник "${member.name}" указан повторно`);
          } else {
            seenMemberNames.add(member.name);
          }
          checkImage(member.image, `${memberWhere}.image`, options.publicDir, errors);
          if (!isNonEmptyString(member.reason)) {
            errors.push(`${memberWhere}.reason: ожидалась непустая строка`);
          }
        });
      }
    }
  }

  // --- Персонажи ---
  if (!Array.isArray(characters)) {
    errors.push('characters.json: ожидался массив персонажей');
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
    if (!isObject(character)) {
      errors.push(`${where}: ожидался объект`);
      return;
    }

    let characterId = '';
    if (!isNonEmptyString(character.id)) {
      errors.push(`${where}.id: ожидалась непустая строка`);
    } else if (characterIds.has(character.id)) {
      errors.push(`${where}.id: дубликат id "${character.id}"`);
    } else {
      characterIds.add(character.id);
      characterId = character.id;
    }

    if (!isNonEmptyString(character.name)) errors.push(`${where}.name: ожидалась непустая строка`);
    if (!isNonEmptyString(character.element) || !ELEMENTS.has(character.element)) {
      errors.push(`${where}.element: недопустимое значение "${String(character.element)}"`);
    }
    const characterWeaponType =
      isNonEmptyString(character.weaponType) && WEAPON_TYPES.has(character.weaponType)
        ? character.weaponType
        : null;
    if (!characterWeaponType) {
      errors.push(`${where}.weaponType: недопустимое значение "${String(character.weaponType)}"`);
    }
    if (character.rarity !== 4 && character.rarity !== 5) {
      errors.push(`${where}.rarity: ожидалось 4 или 5`);
    }
    checkImage(character.image, `${where}.image`, options.publicDir, errors);

    const checkWeaponCompatibility = (weaponId: string, weaponWhere: string): void => {
      if (!characterWeaponType) return;
      const weaponType = weaponTypes.get(weaponId);
      if (weaponType && weaponType !== characterWeaponType) {
        errors.push(
          `${weaponWhere}: оружие "${weaponId}" имеет тип "${weaponType}", несовместимый с типом персонажа "${characterWeaponType}"`,
        );
      }
    };

    if (!isNonEmptyString(character.bestWeaponId) || !weaponIds.has(character.bestWeaponId)) {
      errors.push(
        `${where}.bestWeaponId: оружие "${String(character.bestWeaponId)}" не найдено в weapons.json`,
      );
    } else {
      checkWeaponCompatibility(character.bestWeaponId, `${where}.bestWeaponId`);
    }
    if (!Array.isArray(character.altWeaponIds) || character.altWeaponIds.length === 0) {
      errors.push(`${where}.altWeaponIds: ожидался непустой массив`);
    } else {
      const seenAltWeapons = new Set<string>();
      character.altWeaponIds.forEach((weaponId, weaponIndex) => {
        const weaponWhere = `${where}.altWeaponIds[${weaponIndex}]`;
        if (!isNonEmptyString(weaponId) || !weaponIds.has(weaponId)) {
          errors.push(`${weaponWhere}: оружие "${String(weaponId)}" не найдено в weapons.json`);
        } else {
          checkWeaponCompatibility(weaponId, weaponWhere);
        }
        if (isNonEmptyString(weaponId)) {
          if (weaponId === character.bestWeaponId) {
            errors.push(
              `${where}.altWeaponIds: лучшее оружие "${weaponId}" не должно повторяться в альтернативах`,
            );
          }
          if (seenAltWeapons.has(weaponId)) {
            errors.push(`${where}.altWeaponIds: дубликат "${weaponId}"`);
          }
          seenAltWeapons.add(weaponId);
        }
      });
    }

    if (!isNonEmptyString(character.bestArtifactId) || !artifactIds.has(character.bestArtifactId)) {
      errors.push(
        `${where}.bestArtifactId: артефакт "${String(character.bestArtifactId)}" не найден в artifacts.json`,
      );
    }
    if (character.altArtifactId !== null) {
      if (!isNonEmptyString(character.altArtifactId) || !artifactIds.has(character.altArtifactId)) {
        errors.push(
          `${where}.altArtifactId: артефакт "${String(character.altArtifactId)}" не найден в artifacts.json`,
        );
      }
    }

    if (!isObject(character.mainStats)) {
      errors.push(`${where}.mainStats: ожидался объект`);
    } else {
      for (const slot of ['sands', 'goblet', 'circlet']) {
        if (!isNonEmptyString(character.mainStats[slot])) {
          errors.push(`${where}.mainStats.${slot}: ожидалась непустая строка`);
        } else {
          checkStatName(character.mainStats[slot], `${where}.mainStats.${slot}`, errors);
        }
      }
    }
    checkStringArray(character.subStats, `${where}.subStats`, errors, 1);
    checkUniqueStrings(character.subStats, `${where}.subStats`, errors);
    if (Array.isArray(character.subStats)) {
      character.subStats.forEach((stat, statIndex) => {
        if (isNonEmptyString(stat)) {
          checkStatName(stat, `${where}.subStats[${statIndex}]`, errors);
        }
      });
    }
    checkStringArray(character.notes, `${where}.notes`, errors, 1);
    checkUniqueStrings(character.notes, `${where}.notes`, errors);

    if (character.gameplay !== undefined) {
      checkGameplay(
        character,
        characterId || String(index),
        characterNames,
        teamIds,
        options,
        errors,
      );
      const signature = JSON.stringify(character.gameplay);
      const owner = gameplayOwners.get(signature);
      if (owner) {
        errors.push(`${where}.gameplay: блок полностью совпадает с gameplay персонажа "${owner}"`);
      } else {
        gameplayOwners.set(signature, characterId || String(index));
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
