import { Search } from 'lucide-react';
import type { ElementType, WeaponType } from '@shared/types';
import { ELEMENT_FILTERS, WEAPON_FILTERS } from '../../config/constants';

interface FiltersProps {
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  activeElement: ElementType | null;
  onToggleElement: (element: ElementType) => void;
  activeWeapon: WeaponType | null;
  onToggleWeapon: (weaponType: WeaponType) => void;
}

export default function Filters({
  searchQuery,
  onSearchQueryChange,
  activeElement,
  onToggleElement,
  activeWeapon,
  onToggleWeapon,
}: FiltersProps) {
  return (
    <>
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
          onChange={(e) => onSearchQueryChange(e.target.value)}
          className="w-full bg-slate-900 border border-slate-700 rounded-xl py-2 pl-9 pr-4 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-all placeholder:text-slate-600"
        />
      </div>

      <div className="flex justify-center gap-1 mb-3">
        {ELEMENT_FILTERS.map(({ id, label, img, hover, active }) => (
          <button
            key={id}
            type="button"
            onClick={() => onToggleElement(id)}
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
              onClick={() => onToggleWeapon(id)}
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
    </>
  );
}
