import { useCallback, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { CharacterSummary, ElementType, WeaponType } from '@shared/types';
import { filterCharacters } from '../../utils/characterFilters';
import CharacterList from '../CharacterList/CharacterList';
import Filters from './Filters';

interface SidebarProps {
  characters: CharacterSummary[];
  activeCharId: string | null;
  onSelectCharacter: (id: string) => void;
  drawerOpen?: boolean;
  onCloseDrawer?: () => void;
}

export default function Sidebar({
  characters,
  activeCharId,
  onSelectCharacter,
  drawerOpen = false,
  onCloseDrawer,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeElement, setActiveElement] = useState<ElementType | null>(null);
  const [activeWeapon, setActiveWeapon] = useState<WeaponType | null>(null);

  const filteredCharacters = filterCharacters(characters, {
    query: searchQuery,
    element: activeElement,
    weaponType: activeWeapon,
  });

  const toggleElement = useCallback((element: ElementType) => {
    setActiveElement((prev) => (prev === element ? null : element));
  }, []);

  const toggleWeapon = useCallback((weaponType: WeaponType) => {
    setActiveWeapon((prev) => (prev === weaponType ? null : weaponType));
  }, []);

  const handleCloseDrawer = useCallback(() => {
    if (drawerOpen) onCloseDrawer?.();
  }, [drawerOpen, onCloseDrawer]);

  const handleSelectCharacter = useCallback(
    (id: string) => {
      onSelectCharacter(id);
      handleCloseDrawer();
    },
    [onSelectCharacter, handleCloseDrawer],
  );

  return (
    <>
      {drawerOpen && (
        <div
          aria-hidden="true"
          onClick={handleCloseDrawer}
          className="fixed inset-0 z-30 bg-slate-950/70 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        id="character-sidebar"
        aria-label="Список персонажей"
        className={`fixed inset-y-0 left-0 z-40 flex h-full w-[320px] max-w-[85vw] shrink-0 flex-col border-r border-slate-800/50 bg-slate-900/95 backdrop-blur-xl transition-transform duration-300 md:relative md:z-10 md:w-[320px] md:max-w-none md:translate-x-0 md:visible md:bg-slate-900/50 md:transition-none ${
          drawerOpen ? 'translate-x-0 visible' : '-translate-x-full invisible'
        }`}
      >
        <div className="p-4 border-b border-slate-800/50 bg-slate-950/50 shrink-0">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-cyan-400 font-bold tracking-wider text-sm uppercase">
              <Sparkles className="w-4 h-4" aria-hidden="true" /> Genshin Cheatsheets
            </div>
            <button
              type="button"
              onClick={handleCloseDrawer}
              aria-label="Закрыть список персонажей"
              className="md:hidden inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <Filters
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            activeElement={activeElement}
            onToggleElement={toggleElement}
            activeWeapon={activeWeapon}
            onToggleWeapon={toggleWeapon}
          />
        </div>

        <CharacterList
          characters={filteredCharacters}
          activeCharId={activeCharId}
          onSelect={handleSelectCharacter}
        />
      </aside>
    </>
  );
}
