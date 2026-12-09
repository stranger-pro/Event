import { AlertCircle } from 'lucide-react';
import Button from './Button';

export default function ErrorMessage({
  message = 'Something went wrong. Please try again.',
  onRetry = null,
}) {
  return (
    <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 sm:flex-row">
      <div className="flex items-center gap-2.5">
        <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
        <p className="text-sm font-medium">{message}</p>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try Again
        </Button>
      )}
    </div>
  );
}

