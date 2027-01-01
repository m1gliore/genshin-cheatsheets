import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { config } from './config';
import apiRoutes from './routes/apiRoutes';

export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');

  // CORS включается только для явно перечисленных origin из CORS_ORIGIN.
  // При работе через Vite proxy или same-origin reverse proxy он не нужен.
  if (config.corsOrigins.length > 0) {
    app.use(
      cors({
        origin: config.corsOrigins.length === 1 ? config.corsOrigins[0] : config.corsOrigins,
      }),
    );
  }

  app.use('/api', apiRoutes);

  // Liveness-проверка процесса (не проверяет целостность данных).
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true });
  });

  // JSON-ответ для неизвестных API-маршрутов.
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ message: 'Эндпоинт API не найден' });
  });

  // JSON-ответ для остальных неизвестных маршрутов.
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ message: 'Ресурс не найден' });
  });

  // Централизованная обработка и логирование ошибок.
  app.use((error: unknown, req: Request, res: Response, next: NextFunction) => {
    console.error(`Ошибка при обработке ${req.method} ${req.originalUrl}:`, error);
    if (res.headersSent) {
      next(error);
      return;
    }
    res.status(500).json({ message: 'Внутренняя ошибка сервера' });
  });

  return app;
}
