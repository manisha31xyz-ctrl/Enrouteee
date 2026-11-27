/**
 * Formatting and error extraction utilities.
 */

export function formatCurrency(amount, currency = 'USD') {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return '—';
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(Number(amount));
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDuration(minutes) {
  if (!minutes || Number.isNaN(Number(minutes))) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/**
 * Extracts a human-readable error message from Spring Boot Error / Validation responses.
 * Expects Spring Boot error shape: { message, errors?: Record<string, string> }
 */
export function extractApiError(error, fallback = 'An unexpected error occurred. Please try again.') {
  if (!error) return fallback;

  if (error.response) {
    const data = error.response.data;
    if (data) {
      if (data.errors && typeof data.errors === 'object') {
        const firstFieldError = Object.values(data.errors)[0];
        if (firstFieldError) return String(firstFieldError);
      }
      if (data.message) return String(data.message);
      if (typeof data === 'string') return data;
    }
    if (error.response.status === 401) return 'Session expired. Please sign in again.';
    if (error.response.status === 403) return 'You do not have permission to perform this action.';
    if (error.response.status === 404) return 'The requested resource was not found.';
    if (error.response.status >= 500) return 'Server error. Please check if the backend service is running.';
  }

  if (error.request) {
    return 'Unable to reach the server. Please ensure the Spring Boot backend is running.';
  }

  return error.message || fallback;
}
