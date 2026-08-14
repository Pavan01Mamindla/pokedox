/**
 * Generic wrapper describing the lifecycle of an async request.
 * Every view that loads async data derives its loading/empty/error/success
 * UI purely from this shape (see Pokemon_Task.pdf "Non-Negotiable Requirement: UI States").
 */
export interface AsyncState<T> {
  status: 'idle' | 'loading' | 'success' | 'error';
  data: T | null;
  error: string | null;
}

export function asyncIdle<T>(): AsyncState<T> {
  return { status: 'idle', data: null, error: null };
}

export function asyncLoading<T>(previous?: T | null): AsyncState<T> {
  return { status: 'loading', data: previous ?? null, error: null };
}

export function asyncSuccess<T>(data: T): AsyncState<T> {
  return { status: 'success', data, error: null };
}

export function asyncError<T>(message: string, previous?: T | null): AsyncState<T> {
  return { status: 'error', data: previous ?? null, error: message };
}
