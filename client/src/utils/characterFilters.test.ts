import { describe, expect, it } from 'vitest';
import { filterCharacters, normalizeSearchValue } from './characterFilters';
import { makeTestCharacter, testCharacters } from '../test/fixtures';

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

  it('ищет по русским названиям стихии и типа оружия, а также по заметкам', () => {
    const byElement = filterCharacters(testCharacters, {
      query: 'электро',
      element: null,
      weaponType: null,
    });
    expect(byElement.map((character) => character.id)).toEqual(['valeriy', 'alyosha']);

    const byWeapon = filterCharacters(testCharacters, {
      query: 'катализатор',
      element: null,
      weaponType: null,
    });
    expect(byWeapon.map((character) => character.id)).toEqual(['vodyanitsa']);

    const byNotes = filterCharacters(testCharacters, {
      query: 'энергии',
      element: null,
      weaponType: null,
    });
    expect(byNotes.map((character) => character.id)).toEqual(['alyosha']);
  });

  it('ранжирует совпадения: точное/префиксное имя выше вхождения в имя и заметок', () => {
    const characters = [
      makeTestCharacter({ id: 'notes', name: 'Заметки', notes: ['Атака в заметках'] }),
      makeTestCharacter({ id: 'includes', name: 'Моя атака', notes: [] }),
      makeTestCharacter({ id: 'prefix', name: 'Атака плюс', notes: [] }),
      makeTestCharacter({ id: 'exact', name: 'Атака', notes: [] }),
    ];

    const result = filterCharacters(characters, {
      query: 'атака',
      element: null,
      weaponType: null,
    });

    expect(result.map((character) => character.id)).toEqual([
      'exact',
      'prefix',
      'includes',
      'notes',
    ]);
  });

  it('ставит совпадение по стихии или оружию выше совпадения в заметках', () => {
    const elementMatch = makeTestCharacter({
      id: 'element',
      name: 'Первый',
      element: 'Electro',
      notes: [],
    });
    const notesMatch = makeTestCharacter({
      id: 'notes',
      name: 'Второй',
      element: 'Hydro',
      notes: ['Электро урон в заметках'],
    });

    const result = filterCharacters([notesMatch, elementMatch], {
      query: 'электро',
      element: null,
      weaponType: null,
    });

    expect(result.map((character) => character.id)).toEqual(['element', 'notes']);
  });
});
