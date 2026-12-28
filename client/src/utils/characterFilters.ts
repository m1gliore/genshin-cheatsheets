import type { CharacterSummary, ElementType, WeaponType } from '@shared/types';
import { ELEMENTS_CONFIG, WEAPON_TYPES_CONFIG } from '../config/constants';

export function normalizeSearchValue(value: string): string {
  return value.trim().toLowerCase().replace(/ё/g, 'е');
}

export interface CharacterFilterCriteria {
  query: string;
  element: ElementType | null;
  weaponType: WeaponType | null;
}

const MATCH_RANK = {
  nameExact: 0,
  namePrefix: 1,
  nameIncludes: 2,
  taxonomy: 3,
  notes: 4,
} as const;

function getMatchRank(character: CharacterSummary, query: string): number | null {
  const name = normalizeSearchValue(character.name);
  if (name === query) return MATCH_RANK.nameExact;
  if (name.startsWith(query)) return MATCH_RANK.namePrefix;
  if (name.includes(query)) return MATCH_RANK.nameIncludes;

  const elementLabel = normalizeSearchValue(ELEMENTS_CONFIG[character.element]?.label ?? '');
  const weaponLabel = normalizeSearchValue(WEAPON_TYPES_CONFIG[character.weaponType]?.label ?? '');
  if (elementLabel.includes(query) || weaponLabel.includes(query)) return MATCH_RANK.taxonomy;

  const notesMatch = character.notes.some((note) => normalizeSearchValue(note).includes(query));
  return notesMatch ? MATCH_RANK.notes : null;
}

export function filterCharacters(
  characters: CharacterSummary[],
  { query, element, weaponType }: CharacterFilterCriteria,
): CharacterSummary[] {
  const normalizedQuery = normalizeSearchValue(query);
  const matches: Array<{ character: CharacterSummary; rank: number; index: number }> = [];

  characters.forEach((character, index) => {
    if (element !== null && character.element !== element) return;
    if (weaponType !== null && character.weaponType !== weaponType) return;

    if (normalizedQuery.length === 0) {
      matches.push({ character, rank: 0, index });
      return;
    }

    const rank = getMatchRank(character, normalizedQuery);
    if (rank !== null) {
      matches.push({ character, rank, index });
    }
  });

  if (normalizedQuery.length === 0) {
    return matches.map(({ character }) => character);
  }

  matches.sort((a, b) => a.rank - b.rank || a.index - b.index);
  return matches.map(({ character }) => character);
}
