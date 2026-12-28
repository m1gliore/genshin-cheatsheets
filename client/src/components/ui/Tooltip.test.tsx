import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Tooltip from './Tooltip';

describe('Tooltip', () => {
  it('открывается по фокусу, связан через aria-describedby и закрывается по Escape', () => {
    render(
      <Tooltip
        title="Заголовок"
        stats={[{ label: 'Приоритет', value: 'Высокий' }]}
        description="Описание"
      >
        <button type="button">Триггер</button>
      </Tooltip>,
    );

    const button = screen.getByRole('button', { name: 'Триггер' });
    fireEvent.focus(button);

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('Заголовок');
    expect(tooltip).toHaveTextContent('Приоритет: Высокий');
    expect(tooltip).toHaveTextContent('Описание');

    const trigger = button.closest('[tabindex]');
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('рендерит одинаковые строки статистики без потери элементов', () => {
    render(
      <Tooltip
        title="Сет 2+2"
        stats={[
          { label: '2 части', value: 'Сила атаки +18%' },
          { label: '2 части', value: 'Сила атаки +18%' },
        ]}
      >
        <span>Триггер</span>
      </Tooltip>,
    );

    fireEvent.focus(screen.getByText('Триггер'));

    expect(screen.getAllByText('Сила атаки +18%')).toHaveLength(2);
  });
});
