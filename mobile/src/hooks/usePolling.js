import { useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/** Calls `fn` now and every `ms` while the screen is focused and `enabled` is true. */
export const usePolling = (fn, ms, enabled = true) => {
  const saved = useRef(fn);
  saved.current = fn;

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return undefined;
      saved.current();
      const id = setInterval(() => saved.current(), ms);
      return () => clearInterval(id);
    }, [ms, enabled]),
  );
};
