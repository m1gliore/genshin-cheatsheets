export type ElementType = 'Hydro' | 'Cryo' | 'Pyro' | 'Electro' | 'Anemo' | 'Geo' | 'Dendro';
export type WeaponType = 'Catalyst' | 'Sword' | 'Claymore' | 'Polearm' | 'Bow';
export type PriorityLevel = 'high' | 'medium' | 'low';

export interface TeamCharacter {
  name: string;
  image: string;
  reason: string;
}

export interface Team {
  title: string;
  characters: TeamCharacter[];
}

export interface Talent {
  name: string;
  priority: PriorityLevel;
  desc: string;
}

export interface Constellation {
  level: number;
  desc: string;
  isKey: boolean;
}

export interface CharacterGameplay {
  teams: Team[];
  talents: Talent[];
  constellations: Constellation[];
}

export interface Character {
  id: string;
  name: string;
  element: ElementType;
  weaponType: WeaponType;
  rarity: 4 | 5;
  image: string;
  bestWeaponId: string;
  altWeaponIds: string[];
  bestArtifactId: string;
  altArtifactId: string | null;
  mainStats: {
    sands: string;
    goblet: string;
    circlet: string;
  };
  subStats: string[];
  notes: string[];
  gameplay?: CharacterGameplay;
}

// Справочник для списка персонажей: всё, кроме тяжёлого блока gameplay.
export type CharacterSummary = Omit<Character, 'gameplay'>;

// --- НОВЫЕ ТИПЫ ДЛЯ ОРУЖИЯ И АРТЕФАКТОВ ---
// id оружия и артефакта — это ключ в соответствующем словаре (weapons.json / artifacts.json).

export interface Weapon {
  name: string;
  type: WeaponType;
  image: string;
  baseAtk: string;
  bonusStat: string;
  skillEffect: string;
}

export interface ArtifactBonus {
  label: string;
  desc: string;
}

export interface Artifact {
  name: string;
  // Одна картинка или ровно две для сборок 2+2.
  image: string | [string, string];
  bonuses: ArtifactBonus[];
}

// Удобные типы-словари, так как мы обращаемся к ним по ID (например: artifacts['gladiator'])
export type WeaponsDict = Record<string, Weapon>;
export type ArtifactsDict = Record<string, Artifact>;
