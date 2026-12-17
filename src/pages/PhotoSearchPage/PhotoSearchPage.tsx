import { useState } from 'react';
import { Typography, Container, Alert, Chip, Box } from '@mui/material';
import { motion } from 'framer-motion';
import { PhotoSearchForm } from '../../features/photo-search/ui/PhotoSearchForm';
import { AdCard } from '../../entities/ad/AdCard';
import { adApi } from '../../entities/ad/api';
import type { Ad } from '../../entities/ad/types';

interface Result { ad: Ad; score: number; }

export const PhotoSearchPage = () => {
  const [results, setResults] = useState<Result[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const handleFile = async (file: File) => {
    setIsSearching(true);
    setError(null);
    setResults([]);
    try {
      const data = await adApi.matchByPhoto(file);
      setResults(data);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 400) setError(err.response.data?.detail || 'Не удалось обработать фото');
      else if (status === 500) setError('Ошибка на сервере. Возможно, модель CLIP ещё не загружена — повторите через 30 секунд.');
      else setError('Сервер недоступен. Проверьте, запущен ли backend.');
    } finally {
      setIsSearching(false);
      setSearched(true);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Typography variant="h4" gutterBottom>
          🔍 Поиск по фото
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          Функция работает на нейросети CLIP: она сравнивает загруженную картинку
          с фото всех объявлений и показывает наиболее похожих животных.
        </Typography>

        <PhotoSearchForm onFileSelected={handleFile} isSearching={isSearching} />

        {error && <Alert severity="error" sx={{ mt: 3 }}>{error}</Alert>}

        {searched && !isSearching && !error && (
          results.length === 0 ? (
            <Alert severity="info" sx={{ mt: 3 }}>
              Похожих объявлений не найдено. Попробуйте другое фото.
            </Alert>
          ) : (
            <Box sx={{ 
              display: 'grid', 
              gridTemplateColumns: { 
                xs: '1fr', 
                sm: 'repeat(2, 1fr)', 
                md: 'repeat(3, 1fr)', 
                lg: 'repeat(4, 1fr)' 
              }, 
              gap: 3, 
              mt: 3 
            }}>
              {results.map(({ ad, score }) => (
                <motion.div key={ad.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                  <Chip
                    label={`Сходство: ${(score * 100).toFixed(1)}%`}
                    color={score > 0.7 ? 'success' : score > 0.5 ? 'warning' : 'default'}
                    size="small"
                    sx={{ mb: 1 }}
                  />
                  <AdCard ad={ad} />
                </motion.div>
              ))}
            </Box>
          )
        )}
      </motion.div>
    </Container>
  );
};