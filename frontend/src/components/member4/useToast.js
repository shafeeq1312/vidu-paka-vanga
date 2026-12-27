import { useCallback, useState } from 'react';

export function useToast() {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ id: Date.now(), message, type });
    window.setTimeout(() => {
      setToast((current) => {
        if (current && Date.now() - current.id >= 4200) {
          return null;
        }
        return current;
      });
    }, 4500);
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  return { toast, showToast, dismissToast };
}
