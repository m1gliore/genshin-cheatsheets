import { memo } from 'react';
import type { Character, ArtifactsDict, WeaponsDict } from '@shared/types';
import CardProfile from './CardProfile';
import CardWeapons from './CardWeapons';
import CardArtifacts from './CardArtifacts';
import CardGameplay from './CardGameplay';

interface CharacterCardProps {
  character: Character;
  artifacts: ArtifactsDict;
  weapons: WeaponsDict;
}

function CharacterCard({ character, artifacts, weapons }: CharacterCardProps) {
  return (
    <div className="w-full h-full max-w-7xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200 text-slate-800 flex flex-col md:flex-row">
      <CardProfile data={character} />

      <div className="md:w-3/5 p-6 md:p-8 flex flex-col gap-5 bg-slate-50/50 overflow-y-auto overflow-x-hidden card-scrollbar">
        <CardWeapons data={character} weapons={weapons} />
        <CardArtifacts data={character} artifacts={artifacts} />
        <CardGameplay data={character} />
      </div>
    </div>
  );
}

export default memo(CharacterCard);
