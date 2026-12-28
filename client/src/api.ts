import type { ArtifactsDict, Character, CharacterSummary, WeaponsDict } from '@shared/types';

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

async function fetchJson<T>(path: string, resourceLabel: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(`Не удалось загрузить ${resourceLabel}: сервер недоступен`, { cause: error });
  }

  if (!response.ok) {
    throw new Error(`Не удалось загрузить ${resourceLabel}: HTTP ${response.status}`);
  }

  try {
    return (await response.json()) as T;
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(`Не удалось загрузить ${resourceLabel}: некорректный ответ сервера`, {
      cause: error,
    });
  }
}

export const fetchCharacters = (signal?: AbortSignal): Promise<CharacterSummary[]> =>
  fetchJson('/api/characters', 'список персонажей', signal);

export const fetchCharacter = (id: string, signal?: AbortSignal): Promise<Character> =>
  fetchJson(`/api/characters/${encodeURIComponent(id)}`, 'карточку персонажа', signal);

export const fetchArtifacts = (signal?: AbortSignal): Promise<ArtifactsDict> =>
  fetchJson('/api/artifacts', 'артефакты', signal);

export const fetchWeapons = (signal?: AbortSignal): Promise<WeaponsDict> =>
  fetchJson('/api/weapons', 'оружие', signal);
