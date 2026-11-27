import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function ErrorState({
  title = 'Could not load data',
  message = 'Something went wrong while connecting to the server.',
  onRetry,
}) {
  return (
    <div
      role="alert"
      className="bg-surface-container-lowest rounded-2xl border border-error/25 px-6 py-12 text-center flex flex-col items-center max-w-xl mx-auto shadow-subtle"
    >
      <div className="w-14 h-14 rounded-2xl bg-error-container text-error flex items-center justify-center mb-4">
        <AlertCircle className="w-7 h-7" />
      </div>
      <h3 className="font-editorial text-2xl font-medium text-primary mb-2">{title}</h3>
      <p className="text-sm text-on-surface-variant max-w-md mb-6">{message}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <RefreshCw className="w-4 h-4" />
          Try again
        </Button>
      )}
    </div>
  );
}
