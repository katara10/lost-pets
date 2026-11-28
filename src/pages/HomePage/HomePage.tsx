import { useState, useEffect, useMemo } from 'react';
import { Typography } from '@mui/material';
import { AdList } from '../../entities/ad/AdList';
import { Loader } from '../../shared/ui/Loader/Loader';
import { EmptyState } from '../../shared/ui/EmptyState/EmptyState';
import { ErrorState } from '../../shared/ui/ErrorState/ErrorState';
import { AdFilters } from '../../features/ad-filters/AdFilters';
import { adApi } from '../../entities/ad/api';
import type { Ad, AdFilters as AdFiltersType } from '../../entities/ad/types';

export const HomePage = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ads, setAds] = useState<Ad[]>([]);

  const [filters, setFilters] = useState<AdFiltersType>({ 
    type: 'all', 
    species: 'all' 
  });

  useEffect(() => {
    const fetchAds = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const data = await adApi.getAll();
        setAds(data);
      } catch (err) {
        console.error('Failed to fetch ads:', err);
        setError('Не удалось загрузить объявления. Проверьте, запущен ли сервер.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchAds();
  }, []);

  const filteredAds = useMemo(() => {
    return ads.filter((ad) => {
      if (filters.type !== 'all' && ad.type !== filters.type) return false;
      if (filters.species !== 'all' && ad.species !== filters.species) return false;
      return true;
    });
  }, [ads, filters]);

  if (isLoading) return <Loader />;
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;

  return (
    <div>
      <Typography variant="h4" component="h1" gutterBottom>
        Потерянные и найденные животные
      </Typography>

      <AdFilters filters={filters} onChange={setFilters} />

      {filteredAds.length === 0 ? (
        <EmptyState message="По вашему запросу ничего не найдено. Попробуйте изменить фильтры или добавьте первое объявление." />
      ) : (
        <AdList ads={filteredAds} />
      )}
    </div>
  );
};