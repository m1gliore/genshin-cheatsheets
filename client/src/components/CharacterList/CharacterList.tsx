import type { CharacterSummary } from '@shared/types';

interface CharacterListProps {
  characters: CharacterSummary[];
  activeCharId: string | null;
  onSelect: (id: string) => void;
}

export default function CharacterList({ characters, activeCharId, onSelect }: CharacterListProps) {
  return (
    <div className="flex-1 overflow-y-auto sidebar-scrollbar px-4 py-4 flex flex-col gap-2">
      {characters.length > 0 ? (
        characters.map((char) => (
          <button
            key={char.id}
            type="button"
            onClick={() => onSelect(char.id)}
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
  );
}
