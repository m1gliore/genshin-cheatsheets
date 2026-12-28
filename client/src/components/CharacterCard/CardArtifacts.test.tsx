import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import CardArtifacts from './CardArtifacts';
import { makeTestCharacter, testArtifacts } from '../../test/fixtures';

describe('CardArtifacts', () => {
  it('показывает оба изображения сборки 2+2 и альтернативный сет', () => {
    const character = makeTestCharacter({
      bestArtifactId: 'test_set',
      altArtifactId: 'alt_set',
    });

    render(<CardArtifacts data={character} artifacts={testArtifacts} />);

    expect(screen.getByAltText('Тестовый сет — набор 1')).toBeInTheDocument();
    expect(screen.getByAltText('Тестовый сет — набор 2')).toBeInTheDocument();
    expect(screen.getByAltText('Альтернативный сет')).toBeInTheDocument();
    expect(screen.getByText('Лучший выбор')).toBeInTheDocument();
  });

  it('показывает явные пустые состояния для ненайденных сетов', () => {
    const character = makeTestCharacter({
      bestArtifactId: 'missing_best',
      altArtifactId: 'missing_alt',
    });

    render(<CardArtifacts data={character} artifacts={{}} />);

    expect(screen.getByText('Данные о сете артефактов не найдены.')).toBeInTheDocument();
    expect(
      screen.getByText('Альтернативный сет «missing_alt» не найден в данных.'),
    ).toBeInTheDocument();
  });

  it('не показывает блок альтернативы, если altArtifactId равен null', () => {
    const character = makeTestCharacter({
      bestArtifactId: 'alt_set',
      altArtifactId: null,
    });

    render(<CardArtifacts data={character} artifacts={testArtifacts} />);

    expect(screen.getByText('Лучший выбор')).toBeInTheDocument();
    expect(screen.getByText('Альтернативный сет')).toBeInTheDocument();
    expect(screen.queryByText('Альтернатива')).not.toBeInTheDocument();
  });
});
