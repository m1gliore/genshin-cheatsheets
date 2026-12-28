import { useCallback, useEffect, useState } from 'react';
import type { Character } from '@shared/types';
import { fetchCharacter } from '../api';

interface CharacterError {
  characterId: string;
  message: string;
}

export function useCharacterDetails(characterId: string | null, enabled: boolean) {
  const [cache, setCache] = useState<Record<string, Character>>({});
  const [error, setError] = useState<CharacterError | null>(null);
  const [requestVersion, setRequestVersion] = useState(0);

  const cachedCharacter = characterId ? cache[characterId] : undefined;
  const currentError = characterId && error?.characterId === characterId ? error.message : null;

  useEffect(() => {
    if (!enabled || !characterId || cache[characterId]) return;

    const controller = new AbortController();
    const requestedId = characterId;

    fetchCharacter(requestedId, controller.signal)
      .then((character) => {
        if (controller.signal.aborted) return;
        setCache((prev) => ({ ...prev, [requestedId]: character }));
        setError((prev) => (prev?.characterId === requestedId ? null : prev));
      })
      .catch((fetchError: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          fetchError instanceof Error
            ? fetchError.message
            : 'Не удалось загрузить карточку персонажа';
        setError({ characterId: requestedId, message });
      });

    return () => controller.abort();
  }, [characterId, enabled, cache, requestVersion]);

  const retry = useCallback(() => {
    if (!characterId) return;
    setError((prev) => (prev?.characterId === characterId ? null : prev));
    setRequestVersion((version) => version + 1);
  }, [characterId]);

  const loading = Boolean(enabled && characterId && !cachedCharacter && !currentError);

  return {
    character: cachedCharacter ?? null,
    loading,
    error: currentError,
    retry,
  };
}
