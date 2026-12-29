import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCharacterSelection } from './useCharacterSelection';

const characterIds: readonly string[] = ['valeriy', 'alyosha'];

beforeEach(() => {
  window.history.replaceState(null, '', '/');
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useCharacterSelection', () => {
  it('читает валидный ?char= при загрузке', () => {
    window.history.replaceState(null, '', '/?char=valeriy');

    const { result } = renderHook(() => useCharacterSelection(characterIds));

    expect(result.current.activeCharId).toBe('valeriy');
    expect(window.location.search).toBe('?char=valeriy');
  });

  it('ждёт загрузки списка персонажей и валидирует ?char=', () => {
    window.history.replaceState(null, '', '/?char=alyosha');

    type HookProps = { ids: readonly string[] | null };
    const initialProps: HookProps = { ids: null };
    const { result, rerender } = renderHook(({ ids }: HookProps) => useCharacterSelection(ids), {
      initialProps,
    });

    expect(result.current.activeCharId).toBeNull();

    rerender({ ids: characterIds });

    expect(result.current.activeCharId).toBe('alyosha');
  });

  it('игнорирует невалидный ?char= и убирает параметр из URL', () => {
    window.history.replaceState(null, '', '/?char=unknown');
    const replaceSpy = vi.spyOn(window.history, 'replaceState');

    const { result } = renderHook(() => useCharacterSelection(characterIds));

    expect(result.current.activeCharId).toBeNull();
    expect(window.location.search).toBe('');
    expect(replaceSpy).toHaveBeenCalledTimes(1);
  });

  it('при выборе записывает ?char= через replaceState и не использует pushState', () => {
    const pushSpy = vi.spyOn(window.history, 'pushState');
    const replaceSpy = vi.spyOn(window.history, 'replaceState');
    const { result } = renderHook(() => useCharacterSelection(characterIds));

    act(() => {
      result.current.selectCharacter('alyosha');
    });

    expect(result.current.activeCharId).toBe('alyosha');
    expect(window.location.search).toBe('?char=alyosha');
    expect(replaceSpy).toHaveBeenCalledTimes(1);
    expect(pushSpy).not.toHaveBeenCalled();
  });

  it('сохраняет другие query-параметры и hash при выборе и сбросе', () => {
    window.history.replaceState(null, '', '/?tab=weapons#top');
    const { result } = renderHook(() => useCharacterSelection(characterIds));

    act(() => {
      result.current.selectCharacter('valeriy');
    });

    expect(window.location.search).toBe('?tab=weapons&char=valeriy');
    expect(window.location.hash).toBe('#top');

    act(() => {
      result.current.clearSelection();
    });

    expect(result.current.activeCharId).toBeNull();
    expect(window.location.search).toBe('?tab=weapons');
    expect(window.location.hash).toBe('#top');
  });

  it('игнорирует попытку выбрать неизвестный id', () => {
    const { result } = renderHook(() => useCharacterSelection(characterIds));

    act(() => {
      result.current.selectCharacter('unknown');
    });

    expect(result.current.activeCharId).toBeNull();
    expect(window.location.search).toBe('');
  });

  it('обновляет выбор при popstate и сбрасывает невалидный id', () => {
    const { result } = renderHook(() => useCharacterSelection(characterIds));

    act(() => {
      window.history.replaceState(null, '', '/?char=alyosha');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(result.current.activeCharId).toBe('alyosha');

    act(() => {
      window.history.replaceState(null, '', '/?char=unknown');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(result.current.activeCharId).toBeNull();
    expect(window.location.search).toBe('');

    act(() => {
      window.history.replaceState(null, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(result.current.activeCharId).toBeNull();
  });
});
