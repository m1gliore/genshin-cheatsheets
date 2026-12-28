import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, fetchArtifacts, fetchCharacters, fetchWeapons } from './api';

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function captureError(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => {
      throw new Error('Ожидалась ошибка запроса');
    },
    (error: unknown) => error,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('api', () => {
  it('оборачивает сетевую ошибку в ApiError', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const error = await captureError(fetchCharacters());

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: 'network',
      resource: 'список персонажей',
      status: undefined,
      message: 'Не удалось загрузить список персонажей: сервер недоступен',
    });
  });

  it('возвращает ApiError с HTTP-статусом при неуспешном ответе', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({}, 503)));

    const error = await captureError(fetchWeapons());

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: 'http',
      resource: 'оружие',
      status: 503,
      message: 'Не удалось загрузить оружие: HTTP 503',
    });
  });

  it('возвращает ApiError при некорректном JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('не json', { status: 200 })));

    const error = await captureError(fetchArtifacts());

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: 'parse',
      resource: 'артефакты',
      message: 'Не удалось загрузить артефакты: некорректный ответ сервера',
    });
  });

  it('дедуплицирует параллельные запросы и удаляет завершённый запрос из кэша', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse([{ id: 'valeriy' }]));
    vi.stubGlobal('fetch', fetchMock);

    const [first, second] = await Promise.all([fetchCharacters(), fetchCharacters()]);

    expect(first).toEqual([{ id: 'valeriy' }]);
    expect(second).toEqual([{ id: 'valeriy' }]);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await fetchCharacters();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('не отменяет общий запрос при отмене первого подписчика (StrictMode)', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse([]));
    vi.stubGlobal('fetch', fetchMock);

    const firstController = new AbortController();
    const first = fetchCharacters(firstController.signal);
    firstController.abort();
    const firstError = captureError(first);

    const second = fetchCharacters();

    expect(await firstError).toMatchObject({ name: 'AbortError' });
    await expect(second).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('отменяет сетевой запрос, если подписчиков не осталось', async () => {
    let receivedSignal: AbortSignal | undefined;
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      const signal = init?.signal ?? undefined;
      receivedSignal = signal;
      return new Promise<Response>((_resolve, reject) => {
        signal?.addEventListener('abort', () => {
          reject(new DOMException('Aborted', 'AbortError'));
        });
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    const controller = new AbortController();
    const promise = fetchCharacters(controller.signal);
    const errorPromise = captureError(promise);
    controller.abort();

    expect(await errorPromise).toMatchObject({ name: 'AbortError' });
    await Promise.resolve();
    await Promise.resolve();
    expect(receivedSignal?.aborted).toBe(true);
  });

  it('удаляет упавший запрос из кэша, чтобы retry выполнил новый fetch', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({}, 500))
      .mockResolvedValueOnce(jsonResponse([{ id: 'valeriy' }]));
    vi.stubGlobal('fetch', fetchMock);

    const firstError = await captureError(fetchCharacters());
    expect(firstError).toBeInstanceOf(ApiError);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await expect(fetchCharacters()).resolves.toEqual([{ id: 'valeriy' }]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('не вызывает fetch для уже отменённого сигнала', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const controller = new AbortController();
    controller.abort();

    const error = await captureError(fetchCharacters(controller.signal));

    expect(error).toMatchObject({ name: 'AbortError' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
