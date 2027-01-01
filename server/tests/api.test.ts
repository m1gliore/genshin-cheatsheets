import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ArtifactsDict, WeaponsDict } from '@shared/types';
import { createApp } from '../src/app';

interface CharacterResponse {
  name: string;
  gameplay: {
    teamIds?: unknown;
    teams: Array<{ title: string }>;
  };
}

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  const app = createApp();
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

describe('API', () => {
  it('GET /api/characters отдаёт облегчённый список без gameplay', async () => {
    const response = await fetch(`${baseUrl}/api/characters`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');

    const characters = (await response.json()) as Array<Record<string, unknown>>;
    expect(characters.length).toBeGreaterThan(0);
    expect(characters.some((character) => character.id === 'valeriy')).toBe(true);
    expect(characters.every((character) => !('gameplay' in character))).toBe(true);
  });

  it('GET /api/characters/:id отдаёт полную карточку с раскрытыми командами', async () => {
    const response = await fetch(`${baseUrl}/api/characters/vodyanitsa`);
    expect(response.status).toBe(200);

    const character = (await response.json()) as CharacterResponse;
    expect(character.name).toBe('Водяница');
    expect(character.gameplay.teamIds).toBeUndefined();
    expect(character.gameplay.teams.map((team) => team.title)).toEqual([
      'Заморозка',
      'Звёздное рассеивание',
    ]);
  });

  it('GET /health отдаёт liveness-ответ 200 с точным JSON-телом', async () => {
    const response = await fetch(`${baseUrl}/health`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(await response.text()).toBe('{"ok":true}');
  });

  it('возвращает JSON 404 для неизвестного персонажа и маршрутов', async () => {
    const characterResponse = await fetch(`${baseUrl}/api/characters/unknown`);
    expect(characterResponse.status).toBe(404);
    expect(await characterResponse.json()).toEqual({ message: 'Персонаж не найден' });

    const apiResponse = await fetch(`${baseUrl}/api/unknown`);
    expect(apiResponse.status).toBe(404);
    expect(apiResponse.headers.get('content-type')).toContain('application/json');
    expect(await apiResponse.json()).toEqual({ message: 'Эндпоинт API не найден' });

    const rootResponse = await fetch(`${baseUrl}/unknown`);
    expect(rootResponse.status).toBe(404);
    expect(await rootResponse.json()).toEqual({ message: 'Ресурс не найден' });
  });

  it('GET /api/weapons и /api/artifacts отдают справочники', async () => {
    const weaponsResponse = await fetch(`${baseUrl}/api/weapons`);
    expect(weaponsResponse.status).toBe(200);
    const weapons = (await weaponsResponse.json()) as WeaponsDict;
    expect(weapons.silver_light).toMatchObject({ type: 'Sword', baseAtk: '510' });

    const artifactsResponse = await fetch(`${baseUrl}/api/artifacts`);
    expect(artifactsResponse.status).toBe(200);
    const artifacts = (await artifactsResponse.json()) as ArtifactsDict;
    expect(artifacts['2_atk_pieces'].image).toHaveLength(2);
  });
});
