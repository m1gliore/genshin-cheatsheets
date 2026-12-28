import { describe, expect, it } from 'vitest';
import { filterCharacters, normalizeSearchValue } from './characterFilters';
import { testCharacters } from '../test/fixtures';

describe('filterCharacters', () => {
  it('нормализует запрос: trim, регистр и ё → е', () => {
    expect(normalizeSearchValue('  АлЁша  ')).toBe('алеша');

    const result = filterCharacters(testCharacters, {
      query: '  алеша  ',
      element: null,
      weaponType: null,
    });

    expect(result.map((character) => character.id)).toEqual(['alyosha']);
  });

  it('фильтрует по стихии и типу оружия одновременно', () => {
    const electro = filterCharacters(testCharacters, {
      query: '',
      element: 'Electro',
      weaponType: null,
    });
    expect(electro.map((character) => character.id)).toEqual(['valeriy', 'alyosha']);

    const electroPolearm = filterCharacters(testCharacters, {
      query: '',
      element: 'Electro',
      weaponType: 'Polearm',
    });
    expect(electroPolearm.map((character) => character.id)).toEqual(['alyosha']);
  });

  it('возвращает пустой список, если ничего не подходит', () => {
    expect(
      filterCharacters(testCharacters, {
        query: 'нет такого',
        element: null,
        weaponType: null,
      }),
    ).toEqual([]);
  });
});
