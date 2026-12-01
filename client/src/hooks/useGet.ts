import axios from 'axios';
import { useEffect, useState } from 'react';

const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

export const apiUrl = (path: string) =>
  `${API_BASE_URL}/${path.replace(/^\//, '')}`;

export const useGet = <T,>(url: string, initialData: T) => {
  const [isLoading, setIsLoading] = useState(true);
  const [data, setData] = useState<T>(initialData);
  const [error, setError] = useState<string | null>(null);
  const [requestNumber, setRequestNumber] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const { data: response } = await axios.get<T>(url, {
          signal: controller.signal,
        });
        setData(response);
      } catch (caughtError) {
        if (controller.signal.aborted) return;

        console.error('Failed to load dashboard data', caughtError);
        if (axios.isAxiosError(caughtError)) {
          if (caughtError.response) {
            const responseData: unknown = caughtError.response.data;
            const details =
              typeof responseData === 'object' &&
              responseData !== null &&
              'details' in responseData &&
              typeof responseData.details === 'string'
                ? ` ${responseData.details}`
                : '';
            setError(`The API returned an error (${caughtError.response.status}).${details}`);
          } else {
            setError(`Unable to reach the API: ${caughtError.message}`);
          }
        } else {
          setError(
            caughtError instanceof Error
              ? caughtError.message
              : 'An unexpected error occurred while loading dashboard data.',
          );
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void fetchData();
    return () => controller.abort();
  }, [initialData, requestNumber, url]);

  return {
    data,
    isLoading,
    error,
    reload: () => setRequestNumber((current) => current + 1),
  };
};
