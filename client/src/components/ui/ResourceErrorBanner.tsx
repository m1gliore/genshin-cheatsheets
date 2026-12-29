import { AlertTriangle } from 'lucide-react';
import RetryButton from './RetryButton';

export interface ResourceError {
  id: string;
  message: string;
}

interface ResourceErrorBannerProps {
  errors: ResourceError[];
  onRetry: () => void;
}

export default function ResourceErrorBanner({ errors, onRetry }: ResourceErrorBannerProps) {
  return (
    <div
      role="alert"
      className="mb-4 w-full max-w-2xl shrink-0 rounded-2xl border border-red-900/50 bg-slate-900/90 p-4 text-left shadow-xl"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="mb-1 font-semibold text-red-300">Не удалось загрузить часть данных</p>
          <ul className="list-inside list-disc space-y-1 text-sm text-red-400">
            {errors.map(({ id, message }) => (
              <li key={id}>{message}</li>
            ))}
          </ul>
        </div>
        <RetryButton onClick={onRetry} />
      </div>
    </div>
  );
}
