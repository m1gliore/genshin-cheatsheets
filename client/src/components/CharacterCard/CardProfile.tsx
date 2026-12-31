import SafeImage from '../ui/SafeImage';
import RarityStars from '../ui/RarityStars';
import {
  ELEMENTS_CONFIG,
  WEAPON_TYPES_CONFIG,
  UNKNOWN_ELEMENT,
  UNKNOWN_WEAPON_TYPE,
} from '../../config/constants';
import type { Character } from '@shared/types';
import { memo } from 'react';

interface CardProfileProps {
  data: Character;
}

function CardProfile({ data }: CardProfileProps) {
  const { element, weaponType, image, name, rarity } = data;

  const elementData = ELEMENTS_CONFIG[element] ?? UNKNOWN_ELEMENT;
  const ElementIcon = elementData.DefaultIcon;
  const weaponTypeData = WEAPON_TYPES_CONFIG[weaponType] ?? UNKNOWN_WEAPON_TYPE;
  const WeaponTypeIcon = weaponTypeData.DefaultIcon;

  return (
    <div
      className={`md:w-2/5 relative bg-gradient-to-b ${elementData.bgGradient} p-6 flex flex-col items-center justify-center shrink-0`}
    >
      <div className="w-full h-full max-h-[70vh] rounded-3xl overflow-hidden bg-white/40 flex items-center justify-center relative shadow-inner border border-white/50">
        <SafeImage
          src={image}
          alt={name}
          Icon={ElementIcon}
          iconProps={{ size: 80, className: 'text-slate-800/10 absolute' }}
          imgClass="w-full h-full object-cover z-10 drop-shadow-md"
        />
      </div>

      <div className="mt-6 flex flex-col items-center shrink-0">
        <div className="flex items-center justify-center gap-3 mb-3">
          <SafeImage
            src={elementData.iconPath}
            alt={element}
            Icon={ElementIcon}
            iconProps={{ size: 28, className: elementData.textColor }}
            imgClass="w-9 h-9 object-contain drop-shadow-sm shrink-0"
          />
          <h2 className="text-4xl font-black tracking-tight text-slate-900 leading-none">{name}</h2>
        </div>

        <div className="flex items-center gap-2 bg-white/50 backdrop-blur-sm px-4 py-1.5 rounded-full border border-white/40 shadow-sm">
          <SafeImage
            src={weaponTypeData.iconPath}
            alt={weaponType}
            Icon={WeaponTypeIcon}
            iconProps={{ size: 16, className: 'text-slate-600' }}
            imgClass="w-5 h-5 object-contain shrink-0 drop-shadow-sm opacity-80"
          />
          <span className="text-sm font-bold text-slate-700 tracking-wide">
            {weaponTypeData.label}
          </span>
        </div>

        <RarityStars rarity={rarity} />
      </div>
    </div>
  );
}

export default memo(CardProfile);
