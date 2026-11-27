import { useCallback, useEffect, useRef, useState } from 'react';
import { extractApiError } from '../utils/formatters';

/**
 * Generic async data-fetching hook that turns any service call into
 * consistent loading / error / empty UI state.
 *
 * The wrapped service function already carries its own
 * `// TODO [SPRING BOOT]` marker for the Spring Boot endpoint it targets.
 *
 * @param {Function} fetcher - async function returning the payload
 * @param {Array} deps - dependency array; re-fetches when any value changes
 * @param {{ immediate?: boolean }} [options]
 * @returns {{ data: any, loading: boolean, error: string|null, isEmpty: boolean, refetch: Function, setData: Function }}
 */
export function useFetch(fetcher, deps = [], { immediate = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const execute = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetcherRef.current();
      setData(result);
      return result;
    } catch (err) {
      setError(extractApiError(err));
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (immediate) execute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const isEmpty =
    !loading && !error && (data == null || (Array.isArray(data) && data.length === 0));

  return { data, loading, error, isEmpty, refetch: execute, setData };
}
