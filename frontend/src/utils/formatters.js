/**
 * Shared formatting utilities for the LG5 frontend.
 * Numeric values are rendered with the Space Mono font via the `text-numeric` class.
 */

// Format an ISO date string to a readable date (e.g. "22 Dec 2026")
export function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Format an ISO date-time string (e.g. "22 Dec 2026, 14:30")
export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Format a numeric value with tabular numerals
export function formatNumber(value) {
  if (value === null || value === undefined || value === '') return '—';
  return Number(value).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

// Capitalize first letter
export function capitalize(value) {
  if (typeof value !== 'string') return value;
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

// Human-friendly role label
export function roleLabel(role) {
  const labels = {
    lab_staff: 'Lab Staff',
    admin: 'Administrator',
    patient: 'Patient',
  };
  return labels[role] || capitalize(role || '');
}

// Extract validation errors from an axios error into a { field: message } map
export function extractFieldErrors(error) {
  const errors = {};
  if (!error) return errors;

  const backendErrors =
    (error.response && error.response.data && error.response.data.errors) ||
    (error.clientStatus === 400 && error.response && error.response.data && error.response.data.errors) ||
    null;

  if (Array.isArray(backendErrors)) {
    backendErrors.forEach((e) => {
      if (e && e.field) errors[e.field] = e.message;
    });
  }
  return errors;
}

// Get a single client-friendly error message from an axios error
export function errorMessage(error, fallback = 'An unexpected error occurred.') {
  if (!error) return fallback;
  if (error.clientMessage) return error.clientMessage;
  if (error.response && error.response.data && error.response.data.message)
    return error.response.data.message;
  if (error.message) return error.message;
  return fallback;
}
