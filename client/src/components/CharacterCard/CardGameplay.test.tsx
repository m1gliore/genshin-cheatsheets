import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import CardGameplay from './CardGameplay';
import { makeTestCharacter, testTeam } from '../../test/fixtures';
import type { Character } from '@shared/types';

describe('CardGameplay', () => {
  it('не рендерит пустые секции заметок и геймплея', () => {
    const character: Character = {
      ...makeTestCharacter({ notes: [] }),
      gameplay: { teams: [], talents: [], constellations: [] },
    };

    render(<CardGameplay data={character} />);

    expect(screen.queryByText('Дополнительная информация')).not.toBeInTheDocument();
    expect(screen.queryByText('Геймплей и синергия')).not.toBeInTheDocument();
  });

  it('рендерит заметки, команды, таланты и созвездия', () => {
    const character: Character = {
      ...makeTestCharacter({
        notes: ['Сила атаки: 2,800 и более.'],
      }),
      gameplay: {
        teams: [testTeam],
        talents: [{ name: 'Элем. навык (E)', priority: 'high', desc: 'Основной навык.' }],
        constellations: [{ level: 1, desc: 'Первый уровень.', isKey: true }],
      },
    };

    render(<CardGameplay data={character} />);

    expect(screen.getByText('Дополнительная информация')).toBeInTheDocument();
    expect(screen.getByText('Сила атаки: 2,800 и более.')).toBeInTheDocument();
    expect(screen.getByText('Геймплей и синергия')).toBeInTheDocument();
    expect(screen.getByText('Тестовая команда')).toBeInTheDocument();
    expect(screen.getByText('Элем. навык (E)')).toBeInTheDocument();
    expect(screen.getByText('C1')).toBeInTheDocument();
  });
});
