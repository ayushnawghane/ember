import { useIonViewDidEnter, useIonViewWillLeave } from '@ionic/react';
import { useState, useCallback } from 'react';

export function usePageVisibility(): boolean {
  const [isVisible, setIsVisible] = useState(true);

  useIonViewDidEnter(() => {
    setIsVisible(true);
  });

  useIonViewWillLeave(() => {
    setIsVisible(false);
  });

  return isVisible;
}

export function usePageFocus<T>(fetchFunction: () => Promise<T>): {
  data: T | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
} {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchFunction();
      setData(result);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [fetchFunction]);

  useIonViewDidEnter(() => {
    fetchData();
  });

  return { data, isLoading, error, refetch: fetchData };
}
