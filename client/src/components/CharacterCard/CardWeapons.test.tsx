import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import CardWeapons from './CardWeapons';
import { makeTestCharacter, testWeapons } from '../../test/fixtures';

describe('CardWeapons', () => {
  it('показывает явные пустые состояния для отсутствующих оружий', () => {
    const character = makeTestCharacter({
      bestWeaponId: 'missing_best',
      altWeaponIds: ['missing_alt'],
    });

    render(<CardWeapons data={character} weapons={{}} />);

    expect(screen.getByText('Данные о лучшем оружии не найдены.')).toBeInTheDocument();
    expect(screen.getByText('Оружие «missing_alt» не найдено в данных.')).toBeInTheDocument();
  });

  it('показывает лучшее оружие, альтернативы и пустое состояние без альтернатив', () => {
    const character = makeTestCharacter({
      bestWeaponId: 'sword',
      altWeaponIds: ['polearm'],
    });

    const { rerender } = render(<CardWeapons data={character} weapons={testWeapons} />);

    expect(screen.getByText('Тестовый меч')).toBeInTheDocument();
    expect(screen.getByText('510')).toBeInTheDocument();
    expect(screen.getByText('Тестовое копьё')).toBeInTheDocument();

    rerender(<CardWeapons data={{ ...character, altWeaponIds: [] }} weapons={testWeapons} />);

    expect(screen.getByText('Альтернативные оружия не указаны.')).toBeInTheDocument();
  });
});
