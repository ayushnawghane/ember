import { useState, useEffect, useCallback } from 'react';
import type { Song } from '@/types';

interface UseSearchReturn {
  query: string;
  setQuery: (query: string) => void;
  results: Song[];
  isSearching: boolean;
}

export function useSearch(songs: Song[], delay: number = 300): UseSearchReturn {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    setIsSearching(true);
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
      setIsSearching(false);
    }, delay);

    return () => clearTimeout(handler);
  }, [query, delay]);

  const results = songs.filter(song => {
    if (!debouncedQuery.trim()) return true;
    const searchTerm = debouncedQuery.toLowerCase();
    return (
      song.title.toLowerCase().includes(searchTerm) ||
      song.artist.toLowerCase().includes(searchTerm) ||
      song.album.toLowerCase().includes(searchTerm)
    );
  });

  return { query, setQuery, results, isSearching };
}
