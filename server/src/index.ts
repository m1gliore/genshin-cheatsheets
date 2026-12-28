import { createApp } from './app';
import { config } from './config';
import { watchGameData } from './services/dataWatcher';

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`🚀 Сервер запущен на http://localhost:${config.port}`);
});

server.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`Порт ${config.port} уже занят другим процессом.`);
  } else {
    console.error('Ошибка запуска сервера:', error);
  }
  process.exit(1);
});

const stopWatcher = config.enableDataWatch ? watchGameData() : null;

const shutdown = (signal: NodeJS.Signals): void => {
  console.log(`Получен ${signal}, остановка сервера...`);
  stopWatcher?.();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
};

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
