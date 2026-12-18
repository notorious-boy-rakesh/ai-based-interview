import { useEffect, useRef, useState } from 'react';

interface UseCountdownOptions {
  initialSeconds: number;
  active: boolean;
  onExpire?: () => void;
}

export function useCountdown({ initialSeconds, active, onExpire }: UseCountdownOptions) {
  const [remaining, setRemaining] = useState(initialSeconds);
  const [elapsed, setElapsed] = useState(0);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    setRemaining(initialSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (!active) return undefined;
    const id = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
      setRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          onExpireRef.current?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [active]);

  return { remaining, elapsed };
}
