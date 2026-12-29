import { useCallback, useState } from 'react';
import { Sparkles } from 'lucide-react';
import type { CharacterSummary, ElementType, WeaponType } from '@shared/types';
import { filterCharacters } from '../../utils/characterFilters';
import CharacterList from '../CharacterList/CharacterList';
import Filters from './Filters';

interface SidebarProps {
  characters: CharacterSummary[];
  activeCharId: string | null;
  onSelectCharacter: (id: string) => void;
}

export default function Sidebar({ characters, activeCharId, onSelectCharacter }: SidebarProps) {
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

  return (
    <div className="w-[320px] shrink-0 border-r border-slate-800/50 flex flex-col relative z-10 bg-slate-900/50 backdrop-blur-xl h-full">
      <div className="p-4 border-b border-slate-800/50 bg-slate-950/50 shrink-0">
        <div className="flex items-center gap-2 mb-4 text-cyan-400 font-bold tracking-wider text-sm uppercase">
          <Sparkles className="w-4 h-4" aria-hidden="true" /> Genshin Cheatsheets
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
        onSelect={onSelectCharacter}
      />
    </div>
  );
}
