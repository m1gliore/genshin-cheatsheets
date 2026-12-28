// @vitest-environment node
/// <reference types="node" />
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  ELEMENTS_CONFIG,
  ELEMENT_FILTERS,
  UNKNOWN_WEAPON_TYPE,
  WEAPON_FILTERS,
  WEAPON_TYPES_CONFIG,
} from './constants';

const publicDir = fileURLToPath(new URL('../../public', import.meta.url));

describe('конфигурация стихий и типов оружия', () => {
  it('строит фильтры из конфигурации без дублирования путей и подписей', () => {
    expect(ELEMENT_FILTERS).toEqual(
      Object.entries(ELEMENTS_CONFIG).map(([id, config]) => ({
        id,
        label: config.label,
        img: config.iconPath,
        hover: config.filter.hover,
        active: config.filter.active,
      })),
    );

    expect(WEAPON_FILTERS).toEqual(
      Object.entries(WEAPON_TYPES_CONFIG).map(([id, config]) => ({
        id,
        label: config.label,
        img: config.iconPath,
        active: config.filter.active,
        inactive: config.filter.inactive,
        iconActive: config.filter.iconActive,
      })),
    );
  });

  it('ссылается только на существующие ASCII-пути иконок', () => {
    const iconPaths = [
      ...Object.values(ELEMENTS_CONFIG).map((config) => config.iconPath),
      ...Object.values(WEAPON_TYPES_CONFIG).map((config) => config.iconPath),
      ...ELEMENT_FILTERS.map((filter) => filter.img),
      ...WEAPON_FILTERS.map((filter) => filter.img),
    ];

    for (const iconPath of iconPaths) {
      // Кириллические буквы в путях (например, в «сlaymore.png») ломают ссылки
      // на регистронезависимых ФС и при percent-encoding.
      expect(iconPath).toMatch(/^\/images\/[\x21-\x7e]+$/);
      expect(fs.existsSync(path.join(publicDir, iconPath)), iconPath).toBe(true);
    }
  });

  it('не использует Sword как fallback для других типов оружия', () => {
    const swordIcon = WEAPON_TYPES_CONFIG.Sword.DefaultIcon;
    expect(WEAPON_TYPES_CONFIG.Claymore.DefaultIcon).not.toBe(swordIcon);
    expect(WEAPON_TYPES_CONFIG.Polearm.DefaultIcon).not.toBe(swordIcon);
    expect(UNKNOWN_WEAPON_TYPE.DefaultIcon).not.toBe(swordIcon);
  });
});
