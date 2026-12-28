import { useCallback, useEffect, useState } from 'react';
import type { ArtifactsDict, CharacterSummary, WeaponsDict } from '@shared/types';
import { fetchArtifacts, fetchCharacters, fetchWeapons } from '../api';

interface GameDataState {
  characters: CharacterSummary[];
  artifacts: ArtifactsDict | null;
  weapons: WeaponsDict | null;
  loading: boolean;
  error: string | null;
}

const initialState: GameDataState = {
  characters: [],
  artifacts: null,
  weapons: null,
  loading: true,
  error: null,
};

export function useGameData() {
  const [state, setState] = useState<GameDataState>(initialState);
  const [requestVersion, setRequestVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetchCharacters(controller.signal),
      fetchArtifacts(controller.signal),
      fetchWeapons(controller.signal),
    ])
      .then(([characters, artifacts, weapons]) => {
        if (controller.signal.aborted) return;
        setState({ characters, artifacts, weapons, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          error instanceof Error ? error.message : 'Не удалось загрузить данные приложения';
        setState((prev) => ({ ...prev, loading: false, error: message }));
      });

    return () => controller.abort();
  }, [requestVersion]);

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    setRequestVersion((version) => version + 1);
  }, []);

  return { ...state, reload };
}
