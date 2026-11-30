import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getQueryFn } from '@/lib/queryClient';

export interface EcoSearchResult {
  product_name: string;
  description: string;
  price_range: string;
  purchase_url: string;
  eco_rating: number;
  query: string;
  error?: string;
}

export function useEcoSearch() {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');
  
  // Cancel the previous timer whenever the input changes.
  useEffect(() => {
    const query = searchQuery.trim();
    if (query.length < 3) { setDebouncedQuery(""); return; }
    const timer = setTimeout(() => setDebouncedQuery(query), 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const search = useQuery<EcoSearchResult>({
    queryKey: [`/api/eco-search?query=${encodeURIComponent(debouncedQuery)}`],
    queryFn: getQueryFn({ on401: "throw" }),
    enabled: !!debouncedQuery,
    staleTime: 1000 * 60 * 5, // Cache results for 5 minutes
    refetchOnWindowFocus: false,
  });

  return {
    searchQuery,
    setSearchQuery,
    isLoading: search.isLoading,
    isError: search.isError,
    error: search.error,
    data: search.data,
    reset: () => {
      setSearchQuery('');
      setDebouncedQuery('');
    }
  };
}