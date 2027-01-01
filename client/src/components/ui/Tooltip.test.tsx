import { createEvent, fireEvent, render, screen } from '@testing-library/react';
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
        <span tabIndex={0}>Триггер</span>
      </Tooltip>,
    );

    const trigger = screen.getByRole('button', { name: 'Подробнее: Заголовок' });
    fireEvent.focus(trigger);

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('Заголовок');
    expect(tooltip).toHaveTextContent('Приоритет: Высокий');
    expect(tooltip).toHaveTextContent('Описание');
    expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('переключает тултип по Enter и Space с preventDefault', () => {
    render(
      <Tooltip title="Заголовок">
        <span tabIndex={0}>Триггер</span>
      </Tooltip>,
    );

    const trigger = screen.getByRole('button', { name: 'Подробнее: Заголовок' });

    const enterEvent = createEvent.keyDown(trigger, { key: 'Enter' });
    fireEvent(trigger, enterEvent);
    expect(enterEvent.defaultPrevented).toBe(true);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Заголовок');

    const spaceEvent = createEvent.keyDown(trigger, { key: ' ' });
    fireEvent(trigger, spaceEvent);
    expect(spaceEvent.defaultPrevented).toBe(true);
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
