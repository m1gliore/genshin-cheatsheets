import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Menu, Sparkles } from 'lucide-react';
import CharacterCard from './components/CharacterCard/CharacterCard';
import Sidebar from './components/Sidebar/Sidebar';
import ResourceErrorBanner, { type ResourceError } from './components/ui/ResourceErrorBanner';
import RetryButton from './components/ui/RetryButton';
import Spinner from './components/ui/Spinner';
import { useCharacterDetails } from './hooks/useCharacterDetails';
import { useCharacterSelection } from './hooks/useCharacterSelection';
import { useGameData } from './hooks/useGameData';

export default function App() {
  const { characters, artifacts, weapons, retryFailed } = useGameData();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeDrawer();
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen, closeDrawer]);

  const characterIds = useMemo(
    () => (characters.data ? characters.data.map((character) => character.id) : null),
    [characters.data],
  );
  const { activeCharId, selectCharacter } = useCharacterSelection(characterIds);

  const cardDataReady = artifacts.data !== null && weapons.data !== null;
  const cardDataLoading = artifacts.status === 'loading' || weapons.status === 'loading';

  const {
    character: activeChar,
    loading: characterLoading,
    error: characterError,
    retry: retryCharacter,
  } = useCharacterDetails(activeCharId, cardDataReady);

  const resourceErrors: ResourceError[] = [
    { id: 'characters', message: characters.error },
    { id: 'artifacts', message: artifacts.error },
    { id: 'weapons', message: weapons.error },
  ].filter((item): item is ResourceError => item.message !== null);

  if (characters.status === 'loading' && characters.data === null) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-slate-400">
        <Spinner label="Загрузка данных" />
      </div>
    );
  }

  if (characters.status === 'error' && characters.data === null) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6">
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-red-900/50 bg-slate-950/60 p-6 text-center"
        >
          <p className="mb-3 font-semibold text-red-300">Не удалось загрузить данные</p>
          <ul className="mb-4 space-y-1 text-sm text-red-400">
            {resourceErrors.map(({ id, message }) => (
              <li key={id}>{message}</li>
            ))}
          </ul>
          <RetryButton onClick={retryFailed} />
        </div>
      </div>
    );
  }

  return (
    <div className="h-dvh bg-slate-950 text-slate-200 font-sans selection:bg-cyan-500/30 flex overflow-hidden">
      <Sidebar
        characters={characters.data ?? []}
        activeCharId={activeCharId}
        onSelectCharacter={selectCharacter}
        drawerOpen={drawerOpen}
        onCloseDrawer={closeDrawer}
      />

      <div className="relative flex h-full min-w-0 flex-1 flex-col items-center overflow-hidden p-4 pt-16 md:p-8">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-black transition-colors duration-1000 -z-10" />

        <button
          ref={menuButtonRef}
          type="button"
          aria-label="Открыть список персонажей"
          aria-expanded={drawerOpen}
          aria-controls="character-sidebar"
          onClick={() => setDrawerOpen(true)}
          className="md:hidden absolute left-4 top-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/90 text-slate-200 shadow-lg transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        {resourceErrors.length > 0 && (
          <ResourceErrorBanner errors={resourceErrors} onRetry={retryFailed} />
        )}

        <div className="relative z-10 flex w-full min-h-0 flex-1 items-center justify-center">
          {activeCharId ? (
            characterError ? (
              <div
                role="alert"
                className="max-w-md rounded-2xl border border-red-900/50 bg-slate-900/80 p-6 text-center"
              >
                <p className="mb-4 text-red-400">{characterError}</p>
                <RetryButton onClick={retryCharacter} label="Повторить" />
              </div>
            ) : activeChar && artifacts.data !== null && weapons.data !== null ? (
              <div key={activeChar.id} className="animate-fade-in-up w-full max-w-7xl h-full flex">
                <CharacterCard
                  character={activeChar}
                  artifacts={artifacts.data}
                  weapons={weapons.data}
                />
              </div>
            ) : characterLoading || cardDataLoading ? (
              <Spinner label="Загрузка карточки персонажа" />
            ) : !cardDataReady ? (
              <div
                role="status"
                className="max-w-md rounded-2xl border border-dashed border-slate-700 bg-slate-900/70 p-6 text-center text-sm text-slate-400"
              >
                Данные об оружии и артефактах пока недоступны. Повторите загрузку.
              </div>
            ) : null
          ) : (
            <div className="text-center text-slate-500 animate-pulse">
              <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-20" aria-hidden="true" />
              <p className="text-lg">Выберите персонажа для просмотра сборки</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
