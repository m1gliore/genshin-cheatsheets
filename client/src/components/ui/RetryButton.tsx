import { RotateCcw } from 'lucide-react';

interface RetryButtonProps {
  onClick: () => void;
  label?: string;
}

export default function RetryButton({ onClick, label = 'Повторить загрузку' }: RetryButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-cyan-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
    >
      <RotateCcw size={16} aria-hidden="true" />
      {label}
    </button>
  );
}
