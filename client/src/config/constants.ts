import type { ElementType, WeaponType } from '@shared/types';
import {
  Droplets,
  Snowflake,
  Flame,
  Zap,
  Wind,
  Mountain,
  Leaf,
  Book,
  Sword,
  Axe,
  Pickaxe,
  Crosshair,
  HelpCircle,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

// --- ИНТЕРФЕЙСЫ ---
export interface ElementConfig {
  label: string;
  iconPath: string;
  DefaultIcon: LucideIcon;
  bgGradient: string;
  textColor: string;
  filter: {
    hover: string;
    active: string;
  };
  theme: {
    dot: string;
    textHover: string;
    glow: string;
    lightBg: string;
    border: string;
    borderHover: string;
    icon: string;
  };
}

export interface WeaponTypeConfig {
  label: string;
  iconPath: string;
  DefaultIcon: LucideIcon;
  filter: {
    active: string;
    inactive: string;
    iconActive: string;
  };
}

export interface ElementFilter {
  id: ElementType;
  label: string;
  img: string;
  hover: string;
  active: string;
}

export interface WeaponFilter {
  id: WeaponType;
  label: string;
  img: string;
  active: string;
  inactive: string;
  iconActive: string;
}

// --- КОНСТАНТЫ ---
// Классы Tailwind хранятся только полными литералами: динамическая сборка
// вроде `hover:${...}` не попадает в итоговый CSS.
export const ELEMENTS_CONFIG: Record<ElementType, ElementConfig> = {
  Hydro: {
    label: 'Гидро',
    iconPath: '/images/elements/hydro.png',
    DefaultIcon: Droplets,
    bgGradient: 'from-cyan-100 to-blue-200',
    textColor: 'text-cyan-500 fill-cyan-500',
    filter: { hover: 'hover:bg-cyan-900/30', active: 'bg-cyan-900/50 border-cyan-700/50' },
    theme: {
      dot: 'bg-cyan-400',
      textHover: 'group-hover:text-cyan-600',
      glow: 'bg-cyan-400',
      lightBg: 'bg-cyan-50',
      border: 'border-cyan-200',
      borderHover: 'hover:border-cyan-200',
      icon: 'text-cyan-500',
    },
  },
  Cryo: {
    label: 'Крио',
    iconPath: '/images/elements/cryo.png',
    DefaultIcon: Snowflake,
    bgGradient: 'from-blue-100 to-indigo-200',
    textColor: 'text-indigo-500 fill-indigo-500',
    filter: { hover: 'hover:bg-indigo-900/30', active: 'bg-indigo-900/50 border-indigo-700/50' },
    theme: {
      dot: 'bg-indigo-400',
      textHover: 'group-hover:text-indigo-600',
      glow: 'bg-indigo-400',
      lightBg: 'bg-indigo-50',
      border: 'border-indigo-200',
      borderHover: 'hover:border-indigo-200',
      icon: 'text-indigo-500',
    },
  },
  Pyro: {
    label: 'Пиро',
    iconPath: '/images/elements/pyro.png',
    DefaultIcon: Flame,
    bgGradient: 'from-red-100 to-orange-200',
    textColor: 'text-red-500 fill-red-500',
    filter: { hover: 'hover:bg-red-900/30', active: 'bg-red-900/50 border-red-700/50' },
    theme: {
      dot: 'bg-red-400',
      textHover: 'group-hover:text-red-600',
      glow: 'bg-red-400',
      lightBg: 'bg-red-50',
      border: 'border-red-200',
      borderHover: 'hover:border-red-200',
      icon: 'text-red-500',
    },
  },
  Electro: {
    label: 'Электро',
    iconPath: '/images/elements/electro.png',
    DefaultIcon: Zap,
    bgGradient: 'from-purple-100 to-fuchsia-200',
    textColor: 'text-purple-500 fill-purple-500',
    filter: { hover: 'hover:bg-purple-900/30', active: 'bg-purple-900/50 border-purple-700/50' },
    theme: {
      dot: 'bg-purple-400',
      textHover: 'group-hover:text-purple-600',
      glow: 'bg-purple-400',
      lightBg: 'bg-purple-50',
      border: 'border-purple-200',
      borderHover: 'hover:border-purple-200',
      icon: 'text-purple-500',
    },
  },
  Anemo: {
    label: 'Анемо',
    iconPath: '/images/elements/anemo.png',
    DefaultIcon: Wind,
    bgGradient: 'from-teal-100 to-emerald-200',
    textColor: 'text-teal-500 fill-teal-500',
    filter: { hover: 'hover:bg-teal-900/30', active: 'bg-teal-900/50 border-teal-700/50' },
    theme: {
      dot: 'bg-teal-400',
      textHover: 'group-hover:text-teal-600',
      glow: 'bg-teal-400',
      lightBg: 'bg-teal-50',
      border: 'border-teal-200',
      borderHover: 'hover:border-teal-200',
      icon: 'text-teal-500',
    },
  },
  Geo: {
    label: 'Гео',
    iconPath: '/images/elements/geo.png',
    DefaultIcon: Mountain,
    bgGradient: 'from-amber-100 to-yellow-200',
    textColor: 'text-amber-500 fill-amber-500',
    filter: { hover: 'hover:bg-amber-900/30', active: 'bg-amber-900/50 border-amber-700/50' },
    theme: {
      dot: 'bg-amber-400',
      textHover: 'group-hover:text-amber-600',
      glow: 'bg-amber-400',
      lightBg: 'bg-amber-50',
      border: 'border-amber-200',
      borderHover: 'hover:border-amber-200',
      icon: 'text-amber-500',
    },
  },
  Dendro: {
    label: 'Дендро',
    iconPath: '/images/elements/dendro.png',
    DefaultIcon: Leaf,
    bgGradient: 'from-green-100 to-lime-200',
    textColor: 'text-green-500 fill-green-500',
    filter: { hover: 'hover:bg-green-900/30', active: 'bg-green-900/50 border-green-700/50' },
    theme: {
      dot: 'bg-green-400',
      textHover: 'group-hover:text-green-600',
      glow: 'bg-green-400',
      lightBg: 'bg-green-50',
      border: 'border-green-200',
      borderHover: 'hover:border-green-200',
      icon: 'text-green-500',
    },
  },
};

// Нейтральная конфигурация для явной обработки неизвестных значений из данных,
// чтобы не подменять их стихией Hydro или типом Sword.
export const UNKNOWN_ELEMENT: Omit<ElementConfig, 'filter'> = {
  label: 'Неизвестная стихия',
  iconPath: '',
  DefaultIcon: HelpCircle,
  bgGradient: 'from-slate-100 to-slate-200',
  textColor: 'text-slate-500 fill-slate-500',
  theme: {
    dot: 'bg-slate-400',
    textHover: 'group-hover:text-slate-600',
    glow: 'bg-slate-400',
    lightBg: 'bg-slate-50',
    border: 'border-slate-200',
    borderHover: 'hover:border-slate-300',
    icon: 'text-slate-500',
  },
};

const WEAPON_FILTER_STYLE = {
  active: 'bg-slate-800 border-slate-500 text-slate-200 shadow-inner',
  inactive: 'border-transparent hover:bg-slate-800/50',
  iconActive: 'opacity-100 invert',
};

// Порядок ключей задаёт порядок иконок в фильтре.
export const WEAPON_TYPES_CONFIG: Record<WeaponType, WeaponTypeConfig> = {
  Sword: {
    label: 'Одноручное',
    iconPath: '/images/weapon_types/sword.png',
    DefaultIcon: Sword,
    filter: WEAPON_FILTER_STYLE,
  },
  Claymore: {
    label: 'Двуручное',
    iconPath: '/images/weapon_types/claymore.png',
    DefaultIcon: Axe,
    filter: WEAPON_FILTER_STYLE,
  },
  Polearm: {
    label: 'Древковое',
    iconPath: '/images/weapon_types/polearm.png',
    DefaultIcon: Pickaxe,
    filter: WEAPON_FILTER_STYLE,
  },
  Catalyst: {
    label: 'Катализатор',
    iconPath: '/images/weapon_types/catalyst.png',
    DefaultIcon: Book,
    filter: WEAPON_FILTER_STYLE,
  },
  Bow: {
    label: 'Стрелковое',
    iconPath: '/images/weapon_types/bow.png',
    DefaultIcon: Crosshair,
    filter: WEAPON_FILTER_STYLE,
  },
};

export const UNKNOWN_WEAPON_TYPE: Omit<WeaponTypeConfig, 'filter'> = {
  label: 'Неизвестный тип',
  iconPath: '',
  DefaultIcon: HelpCircle,
};

// Фильтры выводятся из конфигурации, чтобы пути к иконкам и стили не дублировались.
export const ELEMENT_FILTERS: ElementFilter[] = (
  Object.entries(ELEMENTS_CONFIG) as [ElementType, ElementConfig][]
).map(([id, { label, iconPath, filter }]) => ({
  id,
  label,
  img: iconPath,
  hover: filter.hover,
  active: filter.active,
}));

export const WEAPON_FILTERS: WeaponFilter[] = (
  Object.entries(WEAPON_TYPES_CONFIG) as [WeaponType, WeaponTypeConfig][]
).map(([id, { label, iconPath, filter }]) => ({
  id,
  label,
  img: iconPath,
  active: filter.active,
  inactive: filter.inactive,
  iconActive: filter.iconActive,
}));
