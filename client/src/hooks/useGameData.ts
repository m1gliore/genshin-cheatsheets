import { useCallback, useEffect, useState } from 'react';
import type { ArtifactsDict, CharacterSummary, WeaponsDict } from '@shared/types';
import { fetchArtifacts, fetchCharacters, fetchWeapons } from '../api';

export type ResourceStatus = 'loading' | 'success' | 'error';

export interface ResourceState<T> {
  data: T | null;
  status: ResourceStatus;
  error: string | null;
  retry: () => void;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function useResource<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  fallbackError: string,
): ResourceState<T> {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<ResourceStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetcher(controller.signal).then(
      (result) => {
        if (controller.signal.aborted) return;
        setData(result);
        setStatus('success');
        setError(null);
      },
      (fetchError: unknown) => {
        if (controller.signal.aborted) return;
        setStatus('error');
        setError(getErrorMessage(fetchError, fallbackError));
      },
    );

    return () => controller.abort();
  }, [fetcher, fallbackError, requestVersion]);

  const retry = useCallback(() => {
    setStatus((prevStatus) => (prevStatus === 'error' ? 'loading' : prevStatus));
    setError((prevError) => (prevError === null ? prevError : null));
    setRequestVersion((version) => version + 1);
  }, []);

  return { data, status, error, retry };
}

export function useGameData() {
  const characters = useResource<CharacterSummary[]>(
    fetchCharacters,
    'Не удалось загрузить список персонажей',
  );
  const artifacts = useResource<ArtifactsDict>(fetchArtifacts, 'Не удалось загрузить артефакты');
  const weapons = useResource<WeaponsDict>(fetchWeapons, 'Не удалось загрузить оружие');

  const { status: charactersStatus, retry: retryCharacters } = characters;
  const { status: artifactsStatus, retry: retryArtifacts } = artifacts;
  const { status: weaponsStatus, retry: retryWeapons } = weapons;

  const retryFailed = useCallback(() => {
    if (charactersStatus === 'error') retryCharacters();
    if (artifactsStatus === 'error') retryArtifacts();
    if (weaponsStatus === 'error') retryWeapons();
  }, [
    artifactsStatus,
    charactersStatus,
    retryArtifacts,
    retryCharacters,
    retryWeapons,
    weaponsStatus,
  ]);

  return { characters, artifacts, weapons, retryFailed };
}
