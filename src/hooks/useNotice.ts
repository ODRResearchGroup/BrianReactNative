import { useCallback, useEffect, useRef, useState } from 'react';
import { NOTICE_MS } from '../consts';

export type NoticeTone = 'success' | 'error';
export type NoticeState = { id: number; message: string; tone: NoticeTone };

export function useNotice() {
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counter = useRef(0);

  const notify = useCallback(
    (message: string, tone: NoticeTone = 'success') => {
      counter.current += 1;
      const id = counter.current;
      setNotice({ id, message, tone });
      if (timer.current) {
        clearTimeout(timer.current);
      }
      timer.current = setTimeout(() => {
        setNotice(current => (current?.id === id ? null : current));
      }, NOTICE_MS);
    },
    [],
  );

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
      }
    },
    [],
  );

  return { notify, notice };
}
