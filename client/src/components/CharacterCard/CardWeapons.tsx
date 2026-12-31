import { Sparkles, ChevronRight } from 'lucide-react';
import SafeImage from '../ui/SafeImage';
import Tooltip from '../ui/Tooltip';
import {
  ELEMENTS_CONFIG,
  UNKNOWN_ELEMENT,
  WEAPON_TYPES_CONFIG,
  UNKNOWN_WEAPON_TYPE,
} from '../../config/constants';
import type { Character, WeaponsDict, Weapon } from '@shared/types';
import { memo } from 'react';

interface CardWeaponsProps {
  data: Character;
  weapons: WeaponsDict;
}

function WeaponImage({
  weapon,
  imgClass,
  fallbackClass,
  iconSize,
}: {
  weapon: Weapon;
  imgClass: string;
  fallbackClass: string;
  iconSize: number;
}) {
  const weaponConfig = WEAPON_TYPES_CONFIG[weapon.type] ?? UNKNOWN_WEAPON_TYPE;
  return (
    <SafeImage
      src={weapon.image}
      alt={weapon.name}
      Icon={weaponConfig.DefaultIcon}
      iconProps={{ size: iconSize, className: 'text-slate-400' }}
      imgClass={imgClass}
      fallbackClass={fallbackClass}
    />
  );
}

function CardWeapons({ data, weapons }: CardWeaponsProps) {
  const { element, bestWeaponId, altWeaponIds } = data;

  const elementData = ELEMENTS_CONFIG[element] ?? UNKNOWN_ELEMENT;
  const weaponMap: Partial<Record<string, Weapon>> = weapons;

  const bestWeapon = weaponMap[bestWeaponId];
  const bestWeaponType = bestWeapon
    ? (WEAPON_TYPES_CONFIG[bestWeapon.type] ?? UNKNOWN_WEAPON_TYPE)
    : null;
  const altWeapons = altWeaponIds.map((id) => ({ id, weapon: weaponMap[id] }));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 shrink-0">
      {/* ЛУЧШЕЕ ОРУЖИЕ */}
      <div
        className={`bg-white rounded-2xl p-6 shadow-sm border border-slate-200 flex flex-col transition-all duration-300 hover:shadow-md ${elementData.theme.borderHover} group`}
      >
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${elementData.theme.dot}`}></span> Лучшее оружие
        </h3>

        {bestWeapon && bestWeaponType ? (
          <Tooltip
            title={bestWeapon.name}
            stats={[
              { label: 'Базовая атака', value: bestWeapon.baseAtk },
              { label: 'Доп. стат', value: bestWeapon.bonusStat },
            ]}
            description={bestWeapon.skillEffect}
            position="bottom"
          >
            <div className="flex flex-col items-center text-center gap-2 flex-1 justify-center w-full">
              <div className="relative flex justify-center items-center p-2 mb-1 w-full">
                <div
                  className={`absolute inset-0 ${elementData.theme.glow} blur-2xl opacity-10 group-hover:opacity-25 transition-opacity rounded-full scale-75`}
                ></div>
                <WeaponImage
                  weapon={bestWeapon}
                  imgClass="w-32 h-32 object-contain rounded-xl shrink-0 group-hover:scale-110 group-hover:-translate-y-1 transition-all duration-300 relative z-10 drop-shadow-md"
                  fallbackClass="w-32 h-32 bg-amber-100 rounded-xl flex items-center justify-center border-2 border-amber-300 shadow-inner shrink-0 relative z-10"
                  iconSize={32}
                />
              </div>

              <span
                className={`font-bold text-slate-800 text-lg transition-colors ${elementData.theme.textHover}`}
              >
                {bestWeapon.name}
              </span>

              <div className="flex items-stretch justify-center gap-2 mt-2 w-full px-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200 shadow-sm transition-colors group-hover:border-slate-300 shrink-0">
                  <SafeImage
                    src={bestWeaponType.iconPath}
                    alt=""
                    Icon={bestWeaponType.DefaultIcon}
                    iconProps={{ size: 14, className: 'text-slate-400 shrink-0' }}
                    imgClass="w-3.5 h-3.5 object-contain shrink-0 opacity-70"
                    fallbackClass="flex items-center justify-center shrink-0"
                  />
                  <span>{bestWeapon.baseAtk}</span>
                </div>

                <div
                  className={`flex items-center justify-center gap-1.5 text-xs font-bold text-slate-700 ${elementData.theme.lightBg} px-3 py-2 rounded-lg border ${elementData.theme.border} shadow-sm transition-colors flex-1 text-center`}
                >
                  <Sparkles
                    size={14}
                    className={`${elementData.theme.icon} shrink-0`}
                    aria-hidden="true"
                  />
                  <span className="leading-tight">{bestWeapon.bonusStat}</span>
                </div>
              </div>
            </div>
          </Tooltip>
        ) : (
          <div
            role="status"
            className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-500"
          >
            Данные о лучшем оружии не найдены.
          </div>
        )}
      </div>

      {/* АЛЬТЕРНАТИВЫ */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 transition-all duration-300 hover:shadow-md">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-slate-300"></span> Альтернативы
        </h3>
        {altWeapons.length > 0 ? (
          <ul className="space-y-2">
            {altWeapons.map(({ id, weapon }) =>
              weapon ? (
                <li key={id} className="w-full">
                  <Tooltip
                    title={weapon.name}
                    stats={[
                      { label: 'Базовая атака', value: weapon.baseAtk },
                      { label: 'Доп. стат', value: weapon.bonusStat },
                    ]}
                    description={weapon.skillEffect}
                    position="bottom"
                  >
                    <div className="flex items-center gap-3 text-slate-700 text-sm font-semibold bg-slate-50 hover:bg-slate-100 p-2 rounded-xl border border-slate-100 transition-colors w-full">
                      <WeaponImage
                        weapon={weapon}
                        imgClass="w-10 h-10 object-contain rounded-lg shrink-0 border border-slate-200 shadow-sm bg-white"
                        fallbackClass="w-10 h-10 rounded-lg bg-white flex items-center justify-center shrink-0 border border-slate-200 shadow-sm"
                        iconSize={16}
                      />
                      <span className="leading-tight flex-1 text-left">{weapon.name}</span>
                      <ChevronRight size={16} className="text-slate-300 mr-1" aria-hidden="true" />
                    </div>
                  </Tooltip>
                </li>
              ) : (
                <li key={id} className="w-full">
                  <div
                    role="status"
                    className="flex items-center gap-2 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 p-3 text-sm text-amber-800"
                  >
                    Оружие «{id}» не найдено в данных.
                  </div>
                </li>
              ),
            )}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">Альтернативные оружия не указаны.</p>
        )}
      </div>
    </div>
  );
}

export default memo(CardWeapons);
