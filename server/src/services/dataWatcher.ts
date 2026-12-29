import * as fs from 'fs';
import { DATA_DIR, DATA_FILES, reloadGameData } from './dataService';

const watchedFiles = new Set<string>(DATA_FILES);

/**
 * В dev-режиме `tsx watch` не видит изменения JSON, читаемых через fs,
 * поэтому следим за каталогом данных и перечитываем файлы после правок.
 */
export function watchGameData(): () => void {
  let timer: NodeJS.Timeout | null = null;

  const scheduleReload = (filename: string | Buffer | null): void => {
    if (filename !== null && !watchedFiles.has(filename.toString())) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      try {
        reloadGameData();
        console.log(`🔄 Данные перезагружены из ${DATA_DIR}`);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        console.error(`❌ Не удалось перезагрузить данные, используются предыдущие:\n${reason}`);
      }
    }, 150);
  };

  let watcher: fs.FSWatcher;
  try {
    watcher = fs.watch(DATA_DIR, (_eventType, filename) => scheduleReload(filename));
  } catch (error) {
    console.error('Не удалось включить наблюдение за файлами данных:', error);
    return () => {};
  }

  watcher.on('error', (error) => {
    console.error('Ошибка наблюдения за файлами данных:', error);
  });

  console.log('👀 Наблюдение за JSON-данными включено (dev)');

  return () => {
    if (timer) clearTimeout(timer);
    watcher.close();
  };
}
