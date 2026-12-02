import { useEffect, useRef, type RefObject } from 'react';

/** Calls onOutside when a mousedown lands outside ref's element. */
export function useClickOutside(ref: RefObject<HTMLElement | null>, onOutside: () => void) {
  const handler = useRef(onOutside);
  useEffect(() => {
    handler.current = onOutside;
  });

  useEffect(() => {
    const listener = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) handler.current();
    };
    document.addEventListener('mousedown', listener);
    return () => document.removeEventListener('mousedown', listener);
  }, [ref]);
}
