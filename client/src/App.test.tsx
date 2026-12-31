import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { fetchArtifacts, fetchCharacter, fetchCharacters, fetchWeapons } from './api';
import {
  getTestCharacterDetails,
  testArtifacts,
  testCharacters,
  testWeapons,
} from './test/fixtures';

vi.mock('./api', () => ({
  fetchCharacters: vi.fn(),
  fetchArtifacts: vi.fn(),
  fetchWeapons: vi.fn(),
  fetchCharacter: vi.fn(),
}));

const mockedFetchCharacters = vi.mocked(fetchCharacters);
const mockedFetchArtifacts = vi.mocked(fetchArtifacts);
const mockedFetchWeapons = vi.mocked(fetchWeapons);
const mockedFetchCharacter = vi.mocked(fetchCharacter);

beforeEach(() => {
  vi.clearAllMocks();
  window.history.replaceState(null, '', '/');
  mockedFetchCharacters.mockResolvedValue(testCharacters);
  mockedFetchArtifacts.mockResolvedValue(testArtifacts);
  mockedFetchWeapons.mockResolvedValue(testWeapons);
  mockedFetchCharacter.mockImplementation(async (id: string) => {
    const character = testCharacters.find((item) => item.id === id);
    if (!character) throw new Error(`Персонаж ${id} не найден`);
    return getTestCharacterDetails(character);
  });
});

describe('App', () => {
  it('загружает список и ищет без учёта регистра, пробелов и «ё»', async () => {
    render(<App />);

    const search = await screen.findByLabelText('Поиск персонажа');
    expect(screen.getByRole('button', { name: 'Валерий' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Алёша' })).toBeInTheDocument();

    fireEvent.change(search, { target: { value: '  алеша  ' } });

    expect(screen.getByRole('button', { name: 'Алёша' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Валерий' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Водяница' })).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'нет такого' } });
    expect(screen.getByText('Никого не найдено')).toBeInTheDocument();
  });

  it('фильтрует по стихии и типу оружия, обновляя aria-pressed', async () => {
    render(<App />);
    await screen.findByLabelText('Поиск персонажа');

    const electro = screen.getByRole('button', { name: 'Фильтр по стихии: Электро' });
    expect(electro).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(electro);
    expect(electro).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Валерий' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Алёша' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Водяница' })).not.toBeInTheDocument();

    const polearm = screen.getByRole('button', { name: 'Фильтр по типу оружия: Древковое' });
    fireEvent.click(polearm);
    expect(polearm).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Алёша' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Валерий' })).not.toBeInTheDocument();

    fireEvent.click(electro);
    fireEvent.click(polearm);
    expect(electro).toHaveAttribute('aria-pressed', 'false');
    expect(polearm).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Валерий' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Водяница' })).toBeInTheDocument();
  });

  it('загружает карточку по id при выборе и кэширует её', async () => {
    render(<App />);
    await screen.findByLabelText('Поиск персонажа');

    fireEvent.click(screen.getByRole('button', { name: 'Водяница' }));

    expect(await screen.findByRole('heading', { name: 'Водяница' })).toBeInTheDocument();
    expect(await screen.findByText('Лучшее оружие')).toBeInTheDocument();
    expect(screen.getByText('Тестовая команда')).toBeInTheDocument();
    expect(mockedFetchCharacter).toHaveBeenCalledWith('vodyanitsa', expect.anything());

    fireEvent.click(screen.getByRole('button', { name: 'Алёша' }));
    expect(await screen.findByRole('heading', { name: 'Алёша' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Водяница' }));
    expect(await screen.findByRole('heading', { name: 'Водяница' })).toBeInTheDocument();

    expect(mockedFetchCharacter).toHaveBeenCalledTimes(2);
  });

  it('показывает ошибку загрузки и повторяет запрос по кнопке', async () => {
    mockedFetchCharacters.mockRejectedValueOnce(new Error('Сервер недоступен'));
    render(<App />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Сервер недоступен');

    fireEvent.click(screen.getByRole('button', { name: 'Повторить загрузку' }));

    expect(await screen.findByLabelText('Поиск персонажа')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Валерий' })).toBeInTheDocument();
  });

  it('ищет по русским названиям стихии и оружия, а также по заметкам', async () => {
    render(<App />);
    const search = await screen.findByLabelText('Поиск персонажа');

    fireEvent.change(search, { target: { value: 'электро' } });
    expect(screen.getByRole('button', { name: 'Валерий' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Алёша' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Водяница' })).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'древковое' } });
    expect(screen.getByRole('button', { name: 'Алёша' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Валерий' })).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: 'энергии' } });
    expect(screen.getByRole('button', { name: 'Алёша' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Валерий' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Водяница' })).not.toBeInTheDocument();
  });

  it('показывает сайдбар при частичной загрузке, ждёт данные карточки и повторяет только упавшие запросы', async () => {
    mockedFetchWeapons.mockRejectedValueOnce(new Error('Оружие недоступно'));
    render(<App />);

    const search = await screen.findByLabelText('Поиск персонажа');
    expect(search).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Валерий' })).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent('Оружие недоступно');

    fireEvent.click(screen.getByRole('button', { name: 'Водяница' }));
    expect(
      screen.getByText('Данные об оружии и артефактах пока недоступны. Повторите загрузку.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Водяница' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Повторить загрузку' }));

    expect(await screen.findByRole('heading', { name: 'Водяница' })).toBeInTheDocument();
    expect(await screen.findByText('Лучшее оружие')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(mockedFetchCharacters).toHaveBeenCalledTimes(1);
    expect(mockedFetchArtifacts).toHaveBeenCalledTimes(1);
    expect(mockedFetchWeapons).toHaveBeenCalledTimes(2);
  });

  it('открывает карточку из ?char= при загрузке и обновляет URL при выборе', async () => {
    window.history.replaceState(null, '', '/?char=vodyanitsa');
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Водяница' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Водяница' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(mockedFetchCharacter).toHaveBeenCalledWith('vodyanitsa', expect.anything());

    fireEvent.click(screen.getByRole('button', { name: 'Алёша' }));

    expect(await screen.findByRole('heading', { name: 'Алёша' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Алёша' })).toHaveAttribute('aria-current', 'true');
    expect(window.location.search).toBe('?char=alyosha');
  });

  it('игнорирует невалидный ?char= при загрузке и очищает URL', async () => {
    window.history.replaceState(null, '', '/?char=missing');
    render(<App />);

    expect(await screen.findByLabelText('Поиск персонажа')).toBeInTheDocument();
    expect(screen.getByText('Выберите персонажа для просмотра сборки')).toBeInTheDocument();
    expect(window.location.search).toBe('');
    expect(mockedFetchCharacter).not.toHaveBeenCalled();
  });

  it('открывает drawer, закрывает по Escape и возвращает фокус на кнопку', async () => {
    render(<App />);
    await screen.findByLabelText('Поиск персонажа');

    const menuButton = screen.getByRole('button', { name: 'Открыть список персонажей' });
    const sidebar = screen.getByRole('complementary', { name: 'Список персонажей' });

    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(sidebar).toHaveClass('-translate-x-full');
    expect(document.body.style.overflow).toBe('');

    fireEvent.click(menuButton);

    expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    expect(sidebar).toHaveClass('translate-x-0');
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(sidebar).toHaveClass('-translate-x-full');
    expect(document.body.style.overflow).toBe('');
    expect(menuButton).toHaveFocus();
  });

  it('закрывает drawer после выбора персонажа и пишет выбор в историю через pushState', async () => {
    const pushSpy = vi.spyOn(window.history, 'pushState');
    render(<App />);
    await screen.findByLabelText('Поиск персонажа');

    const menuButton = screen.getByRole('button', { name: 'Открыть список персонажей' });
    fireEvent.click(menuButton);
    fireEvent.click(screen.getByRole('button', { name: 'Водяница' }));

    expect(await screen.findByRole('heading', { name: 'Водяница' })).toBeInTheDocument();
    expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    expect(window.location.search).toBe('?char=vodyanitsa');
    expect(pushSpy).toHaveBeenCalledTimes(1);
    expect(menuButton).toHaveFocus();

    pushSpy.mockRestore();
  });

  it('реагирует на popstate: открывает персонажа из URL и сбрасывает выбор', async () => {
    render(<App />);
    await screen.findByLabelText('Поиск персонажа');

    act(() => {
      window.history.replaceState(null, '', '/?char=alyosha');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(await screen.findByRole('heading', { name: 'Алёша' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Алёша' })).toHaveAttribute('aria-current', 'true');

    act(() => {
      window.history.replaceState(null, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    expect(await screen.findByText('Выберите персонажа для просмотра сборки')).toBeInTheDocument();
  });
});
