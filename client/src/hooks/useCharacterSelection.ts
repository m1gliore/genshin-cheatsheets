import { useCallback, useEffect, useState } from 'react';

function readCharacterIdFromUrl(): string | null {
  const value = new URLSearchParams(window.location.search).get('char');
  return value !== null && value.length > 0 ? value : null;
}

type HistoryUpdateMode = 'push' | 'replace';

function writeCharacterIdToUrl(id: string | null, mode: HistoryUpdateMode): void {
  const url = new URL(window.location.href);
  const currentId = url.searchParams.get('char');

  if (id === null) {
    if (!url.searchParams.has('char')) return;
    url.searchParams.delete('char');
  } else {
    if (currentId === id) return;
    url.searchParams.set('char', id);
  }

  const nextUrl = `${url.pathname}${url.search}${url.hash}`;
  if (mode === 'push') {
    window.history.pushState(window.history.state, '', nextUrl);
  } else {
    window.history.replaceState(window.history.state, '', nextUrl);
  }
}

export interface CharacterSelection {
  activeCharId: string | null;
  selectCharacter: (id: string) => void;
  clearSelection: () => void;
}

export function useCharacterSelection(characterIds: readonly string[] | null): CharacterSelection {
  const [selectedCharId, setSelectedCharId] = useState<string | null>(() =>
    readCharacterIdFromUrl(),
  );

  const activeCharId =
    selectedCharId !== null && characterIds !== null && characterIds.includes(selectedCharId)
      ? selectedCharId
      : null;

  useEffect(() => {
    if (characterIds === null) return;

    const urlId = readCharacterIdFromUrl();
    if (urlId !== null && characterIds.includes(urlId)) return;

    if (urlId !== null || new URLSearchParams(window.location.search).has('char')) {
      writeCharacterIdToUrl(null, 'replace');
    }
  }, [characterIds]);

  useEffect(() => {
    const handlePopState = (): void => {
      const urlId = readCharacterIdFromUrl();

      if (urlId === null) {
        setSelectedCharId(null);
        return;
      }

      if (characterIds !== null && !characterIds.includes(urlId)) {
        setSelectedCharId(null);
        writeCharacterIdToUrl(null, 'replace');
        return;
      }

      setSelectedCharId(urlId);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [characterIds]);

  const selectCharacter = useCallback(
    (id: string) => {
      if (characterIds === null || !characterIds.includes(id)) return;
      setSelectedCharId(id);
      writeCharacterIdToUrl(id, 'push');
    },
    [characterIds],
  );

  const clearSelection = useCallback(() => {
    setSelectedCharId(null);
    writeCharacterIdToUrl(null, 'push');
  }, []);

  return { activeCharId, selectCharacter, clearSelection };
}
