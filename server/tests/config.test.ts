import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createConfig } from '../src/config';

describe('createConfig', () => {
  it('подставляет значения по умолчанию', () => {
    const config = createConfig({});

    expect(config.port).toBe(5000);
    expect(config.corsOrigins).toEqual([]);
    expect(path.basename(config.dataDir)).toBe('data');
    expect(path.normalize(config.publicDir).endsWith(path.join('client', 'public'))).toBe(true);
    expect(config.checkImagesOnStart).toBe(true);
    expect(config.enableDataWatch).toBe(true);
  });

  it('читает PORT, CORS_ORIGIN, DATA_DIR и NODE_ENV', () => {
    const config = createConfig({
      PORT: '4100',
      CORS_ORIGIN: ' https://app.example.com , http://localhost:5173 ',
      DATA_DIR: 'custom-data',
      NODE_ENV: 'production',
    });

    expect(config.port).toBe(4100);
    expect(config.corsOrigins).toEqual(['https://app.example.com', 'http://localhost:5173']);
    expect(config.dataDir).toBe(path.resolve('custom-data'));
    expect(config.enableDataWatch).toBe(false);
  });

  it('читает PUBLIC_DIR и CHECK_IMAGES_ON_START', () => {
    const config = createConfig({
      PUBLIC_DIR: 'custom-public',
      CHECK_IMAGES_ON_START: 'false',
    });

    expect(config.publicDir).toBe(path.resolve('custom-public'));
    expect(config.checkImagesOnStart).toBe(false);
    expect(createConfig({ CHECK_IMAGES_ON_START: '1' }).checkImagesOnStart).toBe(true);
  });

  it('падает при некорректном PORT или CHECK_IMAGES_ON_START', () => {
    expect(() => createConfig({ PORT: '0' })).toThrow(/Некорректный PORT/);
    expect(() => createConfig({ PORT: 'abc' })).toThrow(/Некорректный PORT/);
    expect(() => createConfig({ CHECK_IMAGES_ON_START: 'maybe' })).toThrow(
      /Некорректный CHECK_IMAGES_ON_START/,
    );
  });
});
