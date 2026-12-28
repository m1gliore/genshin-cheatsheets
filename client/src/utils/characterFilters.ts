import type { CharacterSummary, ElementType, WeaponType } from '@shared/types';

export function normalizeSearchValue(value: string): string {
  return value.trim().toLowerCase().replace(/ё/g, 'е');
}

export interface CharacterFilterCriteria {
  query: string;
  element: ElementType | null;
  weaponType: WeaponType | null;
}

export function filterCharacters(
  characters: CharacterSummary[],
  { query, element, weaponType }: CharacterFilterCriteria,
): CharacterSummary[] {
  const normalizedQuery = normalizeSearchValue(query);

  return characters.filter((character) => {
    const matchesSearch =
      normalizedQuery.length === 0 ||
      normalizeSearchValue(character.name).includes(normalizedQuery);
    const matchesElement = element === null || character.element === element;
    const matchesWeapon = weaponType === null || character.weaponType === weaponType;
    return matchesSearch && matchesElement && matchesWeapon;
  });
}
