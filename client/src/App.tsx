import { useCallback, useState } from 'react';
import { Loader2, RotateCcw, Search, Sparkles } from 'lucide-react';
import CharacterCard from './components/CharacterCard/CharacterCard';
import { ELEMENT_FILTERS, WEAPON_FILTERS } from './config/constants';
import { ElementType, WeaponType } from '@shared/types';
import { useGameData } from './hooks/useGameData';
import { useCharacterDetails } from './hooks/useCharacterDetails';
import { filterCharacters } from './utils/characterFilters';

function Spinner({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 text-slate-400">
      <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export default function App() {
  const {
    characters: charactersData,
    artifacts: artifactsData,
    weapons: weaponsData,
    loading,
    error,
    reload,
  } = useGameData();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeElement, setActiveElement] = useState<ElementType | null>(null);
  const [activeWeapon, setActiveWeapon] = useState<WeaponType | null>(null);
  const [activeCharId, setActiveCharId] = useState<string | null>(null);

  const {
    character: activeChar,
    loading: characterLoading,
    error: characterError,
    retry: retryCharacter,
  } = useCharacterDetails(activeCharId, Boolean(artifactsData && weaponsData));

  const filteredChars = filterCharacters(charactersData, {
    query: searchQuery,
    element: activeElement,
    weaponType: activeWeapon,
  });

  const toggleElement = useCallback((el: ElementType) => {
    setActiveElement((prev) => (prev === el ? null : el));
  }, []);

  const toggleWeapon = useCallback((wp: WeaponType) => {
    setActiveWeapon((prev) => (prev === wp ? null : wp));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-slate-400">
        <Spinner label="Загрузка данных" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6">
        <div
          role="alert"
          className="max-w-md rounded-2xl border border-red-900/50 bg-slate-950/60 p-6 text-center"
        >
          <p className="mb-4 text-red-400">{error}</p>
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-cyan-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            <RotateCcw size={16} aria-hidden="true" />
            Повторить загрузку
          </button>
        </div>
      </div>
    );
  }

  return (
    // ГЛАВНЫЙ КОНТЕЙНЕР: Фиксируем высоту на 100vh, запрещаем скролл страницы
    <div className="h-screen bg-slate-950 text-slate-200 font-sans selection:bg-cyan-500/30 flex overflow-hidden">
      {/* ЛЕВЫЙ САЙДБАР: Фиксированная ширина, свой независимый скролл для списка */}
      <div className="w-[320px] shrink-0 border-r border-slate-800/50 flex flex-col relative z-10 bg-slate-900/50 backdrop-blur-xl h-full">
        {/* Шапка сайдбара (не скроллится) */}
        <div className="p-4 border-b border-slate-800/50 bg-slate-950/50 shrink-0">
          <div className="flex items-center gap-2 mb-4 text-cyan-400 font-bold tracking-wider text-sm uppercase">
            <Sparkles className="w-4 h-4" aria-hidden="true" /> Genshin Cheatsheets
          </div>

          <div className="relative mb-4">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500"
              aria-hidden="true"
            />
            <input
              type="text"
              placeholder="Поиск персонажа..."
              aria-label="Поиск персонажа"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all placeholder:text-slate-600"
            />
          </div>

          <div className="flex justify-center gap-1 mb-3">
            {ELEMENT_FILTERS.map(({ id, label, img, hover, active }) => (
              <button
                key={id}
                type="button"
                onClick={() => toggleElement(id)}
                className={`p-1 rounded-lg border border-transparent transition-all ${activeElement === id ? active : hover}`}
                title={label}
                aria-label={`Фильтр по стихии: ${label}`}
                aria-pressed={activeElement === id}
              >
                <img src={img} alt="" aria-hidden="true" className="w-6 h-6 opacity-90" />
              </button>
            ))}
          </div>

          <div className="flex justify-center gap-1.5 mb-1">
            {WEAPON_FILTERS.map(({ id, label, img, active, inactive, iconActive }) => {
              const isActive = activeWeapon === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleWeapon(id)}
                  className={`p-1.5 rounded-lg border transition-all duration-300 ${
                    isActive ? active : inactive
                  }`}
                  title={label}
                  aria-label={`Фильтр по типу оружия: ${label}`}
                  aria-pressed={isActive}
                >
                  <img
                    src={img}
                    alt=""
                    aria-hidden="true"
                    className={`w-5 h-5 opacity-70 ${isActive ? iconActive : ''}`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* СПИСОК ПЕРСОНАЖЕЙ (скроллится независимо) */}
        <div className="flex-1 overflow-y-auto sidebar-scrollbar px-4 py-4 flex flex-col gap-2">
          {filteredChars.length > 0 ? (
            filteredChars.map((char) => (
              <button
                key={char.id}
                type="button"
                onClick={() => setActiveCharId(char.id)}
                aria-current={activeCharId === char.id ? 'true' : undefined}
                className={`px-4 py-3 rounded-xl font-medium transition-all text-left flex items-center gap-3 shrink-0 ${
                  activeCharId === char.id
                    ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-900/50'
                    : 'bg-slate-800/50 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                }`}
              >
                {char.name}
              </button>
            ))
          ) : (
            <div className="text-center text-slate-500 text-sm mt-8">Никого не найдено</div>
          )}
        </div>
      </div>

      {/* ПРАВАЯ ЧАСТЬ - КОНТЕНТ: Занимает остаток экрана */}
      <div className="flex-1 relative h-full flex flex-col items-center justify-center p-8 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-950 to-black transition-colors duration-1000 -z-10" />

        {activeCharId ? (
          characterError ? (
            <div
              role="alert"
              className="max-w-md rounded-2xl border border-red-900/50 bg-slate-900/80 p-6 text-center"
            >
              <p className="mb-4 text-red-400">{characterError}</p>
              <button
                type="button"
                onClick={retryCharacter}
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-cyan-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
              >
                <RotateCcw size={16} aria-hidden="true" />
                Повторить
              </button>
            </div>
          ) : characterLoading ? (
            <Spinner label="Загрузка карточки персонажа" />
          ) : activeChar && artifactsData && weaponsData ? (
            <div key={activeChar.id} className="animate-fade-in-up w-full max-w-7xl h-full flex">
              <CharacterCard
                character={activeChar}
                artifacts={artifactsData}
                weapons={weaponsData}
              />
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
  );
}
