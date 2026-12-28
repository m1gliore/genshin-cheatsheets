import type { ArtifactsDict, Character, CharacterSummary, WeaponsDict } from '@shared/types';

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export type ApiErrorKind = 'network' | 'http' | 'parse';

interface ApiErrorOptions {
  kind: ApiErrorKind;
  resource: string;
  status?: number;
  cause?: unknown;
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly resource: string;
  readonly status?: number;

  constructor(message: string, options: ApiErrorOptions) {
    super(message, { cause: options.cause });
    this.name = 'ApiError';
    this.kind = options.kind;
    this.resource = options.resource;
    this.status = options.status;
  }
}

interface PendingRequest {
  promise: Promise<unknown>;
  controller: AbortController;
  waiters: number;
}

// Общий in-flight запрос на URL: в StrictMode эффект монтируется дважды,
// но сеть получает только один запрос. После завершения запись удаляется,
// чтобы retry мог выполнить запрос заново.
const pendingRequests = new Map<string, PendingRequest>();

function createAbortError(signal: AbortSignal): unknown {
  const reason: unknown = signal.reason;
  return reason instanceof Error ? reason : new DOMException('Операция отменена', 'AbortError');
}

function releasePendingRequest(url: string, entry: PendingRequest): void {
  if (pendingRequests.get(url) === entry) {
    pendingRequests.delete(url);
  }
}

function scheduleAbortIfUnused(url: string, entry: PendingRequest): void {
  if (entry.waiters > 0 || pendingRequests.get(url) !== entry) return;

  // Ждём микрозадачу: в StrictMode повторное монтирование эффекта
  // успевает подписаться на тот же запрос до отмены.
  Promise.resolve().then(() => {
    if (entry.waiters > 0 || pendingRequests.get(url) !== entry) return;
    pendingRequests.delete(url);
    entry.controller.abort();
  });
}

async function performRequest<T>(
  url: string,
  resourceLabel: string,
  signal: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new ApiError(`Не удалось загрузить ${resourceLabel}: сервер недоступен`, {
      kind: 'network',
      resource: resourceLabel,
      cause: error,
    });
  }

  if (!response.ok) {
    throw new ApiError(`Не удалось загрузить ${resourceLabel}: HTTP ${response.status}`, {
      kind: 'http',
      resource: resourceLabel,
      status: response.status,
    });
  }

  try {
    return (await response.json()) as T;
  } catch (error) {
    if (signal.aborted) throw error;
    throw new ApiError(`Не удалось загрузить ${resourceLabel}: некорректный ответ сервера`, {
      kind: 'parse',
      resource: resourceLabel,
      cause: error,
    });
  }
}

function createPendingRequest(url: string, resourceLabel: string): PendingRequest {
  const controller = new AbortController();
  const entry: PendingRequest = {
    promise: Promise.resolve(),
    controller,
    waiters: 0,
  };

  const promise = performRequest<unknown>(url, resourceLabel, controller.signal).then(
    (value) => {
      releasePendingRequest(url, entry);
      return value;
    },
    (error: unknown) => {
      releasePendingRequest(url, entry);
      throw error;
    },
  );

  entry.promise = promise;
  return entry;
}

function subscribeToRequest<T>(
  url: string,
  entry: PendingRequest,
  signal?: AbortSignal,
): Promise<T> {
  entry.waiters += 1;

  return new Promise<T>((resolve, reject) => {
    let finished = false;

    const cleanup = () => {
      if (finished) return;
      finished = true;
      signal?.removeEventListener('abort', onAbort);
      entry.waiters -= 1;
      scheduleAbortIfUnused(url, entry);
    };

    const onAbort = () => {
      if (finished || !signal) return;
      cleanup();
      reject(createAbortError(signal));
    };

    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }

    (entry.promise as Promise<T>).then(
      (value) => {
        if (finished) return;
        cleanup();
        resolve(value);
      },
      (error: unknown) => {
        if (finished) return;
        cleanup();
        reject(error);
      },
    );
  });
}

function fetchJson<T>(path: string, resourceLabel: string, signal?: AbortSignal): Promise<T> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError(signal));
  }

  const url = `${API_BASE_URL}${path}`;
  let entry = pendingRequests.get(url);
  if (!entry) {
    entry = createPendingRequest(url, resourceLabel);
    pendingRequests.set(url, entry);
  }

  return subscribeToRequest<T>(url, entry, signal);
}

export const fetchCharacters = (signal?: AbortSignal): Promise<CharacterSummary[]> =>
  fetchJson('/api/characters', 'список персонажей', signal);

export const fetchCharacter = (id: string, signal?: AbortSignal): Promise<Character> =>
  fetchJson(`/api/characters/${encodeURIComponent(id)}`, 'карточку персонажа', signal);

export const fetchArtifacts = (signal?: AbortSignal): Promise<ArtifactsDict> =>
  fetchJson('/api/artifacts', 'артефакты', signal);

export const fetchWeapons = (signal?: AbortSignal): Promise<WeaponsDict> =>
  fetchJson('/api/weapons', 'оружие', signal);
