import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Retrasa la propagación de un valor que cambia rápido (p. ej. búsqueda o filtros)
 * para evitar llamadas redundantes y re-renders innecesarios.
 */
export function useDebounce(value, delayMs = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}

export function useDebouncedCallback(callback, delayMs = 300) {
  const timerRef = useRef(null);
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return useCallback(
    (...args) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        cbRef.current?.(...args);
      }, delayMs);
    },
    [delayMs]
  );
}

export default useDebounce;

