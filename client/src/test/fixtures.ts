import type { ArtifactsDict, Character, CharacterSummary, Team, WeaponsDict } from '@shared/types';

export const testWeapons: WeaponsDict = {
  sword: {
    name: 'Тестовый меч',
    type: 'Sword',
    image: '/images/weapons/summit_shaper.png',
    baseAtk: '510',
    bonusStat: 'Сила атаки 41.3%',
    skillEffect: 'Эффект тестового меча.',
  },
  polearm: {
    name: 'Тестовое копьё',
    type: 'Polearm',
    image: '/images/weapons/staff_of_homa.png',
    baseAtk: '608',
    bonusStat: 'Крит. урон 66.2%',
    skillEffect: 'Эффект тестового копья.',
  },
  catalyst: {
    name: 'Тестовый катализатор',
    type: 'Catalyst',
    image: '/images/weapons/skyward_atlas.png',
    baseAtk: '674',
    bonusStat: 'Сила атаки 33.1%',
    skillEffect: 'Эффект тестового катализатора.',
  },
};

export const testArtifacts: ArtifactsDict = {
  test_set: {
    name: 'Тестовый сет',
    image: [
      "/images/artifacts/gladiator's_finale.png",
      "/images/artifacts/shimenawa's_reminiscence.png",
    ],
    bonuses: [
      { label: '2 части', desc: 'Сила атаки увеличивается на 18%.' },
      { label: '2 части', desc: 'Сила атаки увеличивается на 18%.' },
    ],
  },
  alt_set: {
    name: 'Альтернативный сет',
    image: '/images/artifacts/noblesse_oblige.png',
    bonuses: [{ label: '2 части', desc: 'Урон взрыва стихии увеличивается на 20%.' }],
  },
};

export const testCharacters: CharacterSummary[] = [
  {
    id: 'valeriy',
    name: 'Валерий',
    element: 'Electro',
    weaponType: 'Sword',
    rarity: 4,
    image: '/images/characters/valeriy.png',
    bestWeaponId: 'sword',
    altWeaponIds: [],
    bestArtifactId: 'test_set',
    altArtifactId: null,
    mainStats: {
      sands: 'Процент от силы атаки',
      goblet: 'Процент от силы атаки',
      circlet: 'Процент от силы атаки',
    },
    subStats: ['Процент от силы атаки', 'Сила атаки', 'Восст. энергии'],
    notes: ['Сила атаки: 2,800 и более.'],
  },
  {
    id: 'alyosha',
    name: 'Алёша',
    element: 'Electro',
    weaponType: 'Polearm',
    rarity: 4,
    image: '/images/characters/alyosha.png',
    bestWeaponId: 'polearm',
    altWeaponIds: [],
    bestArtifactId: 'alt_set',
    altArtifactId: 'test_set',
    mainStats: {
      sands: 'Процент от силы атаки',
      goblet: 'Процент от силы атаки',
      circlet: 'Шанс крит. попадания / Крит. урон',
    },
    subStats: ['Восст. энергии', 'Процент от силы атаки'],
    notes: ['Восст. энергии: 180%~230%.'],
  },
  {
    id: 'vodyanitsa',
    name: 'Водяница',
    element: 'Hydro',
    weaponType: 'Catalyst',
    rarity: 5,
    image: '/images/characters/vodyanitsa.png',
    bestWeaponId: 'catalyst',
    altWeaponIds: [],
    bestArtifactId: 'test_set',
    altArtifactId: 'alt_set',
    mainStats: {
      sands: 'Процент от HP',
      goblet: 'Процент от HP',
      circlet: 'Процент от HP',
    },
    subStats: ['Процент от HP', 'HP', 'Восст. энергии'],
    notes: ['HP: 65000 и более.'],
  },
];

export const testTeam: Team = {
  title: 'Тестовая команда',
  characters: [
    {
      name: 'Водяница',
      image: '/images/avatars/vodyanitsa.png',
      reason: 'Лечение и баффы.',
    },
  ],
};

export function makeTestCharacter(overrides: Partial<CharacterSummary>): CharacterSummary {
  return { ...testCharacters[0], ...overrides };
}

export function getTestCharacterDetails(character: CharacterSummary): Character {
  if (character.id !== 'vodyanitsa') return { ...character };
  return {
    ...character,
    gameplay: {
      teams: [testTeam],
      talents: [{ name: 'Элем. навык (E)', priority: 'high', desc: 'Основной навык.' }],
      constellations: [{ level: 1, desc: 'Первый уровень.', isKey: false }],
    },
  };
}
