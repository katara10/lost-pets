import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AdForm } from '../../features/ad-form/ui/AdForm';
import { Typography, Container, Alert } from '@mui/material';
import { motion } from 'framer-motion';
import { Loader } from '../../shared/ui/Loader/Loader';
import { adApi } from '../../entities/ad/api';
import type { AdFormValues } from '../../entities/ad/types';

export const AdEditPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialData, setInitialData] = useState<AdFormValues | null>(null);

  useEffect(() => {
    if (!id) return;
    const fetchAd = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const ad = await adApi.getById(id);
        setInitialData({
          type: ad.type,
          species: ad.species,
          name: ad.name,
          description: ad.description,
          location: ad.location,
          date: ad.date,
          contact_phone: ad.contacts.phone,
          contact_name: ad.contacts.name,
        });
      } catch (err) {
        console.error('Failed to fetch ad for editing:', err);
        setError('Не удалось загрузить объявление для редактирования.');
      } finally {
        setIsLoading(false);
      }
    };
    fetchAd();
  }, [id]);

  const handleUpdateAd = async (formData: FormData) => {
    if (!id) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const data: Partial<AdFormValues> = {
        type: formData.get('type') as AdFormValues['type'],
        species: formData.get('species') as string,
        name: formData.get('name') as string,
        description: formData.get('description') as string,
        location: formData.get('location') as string,
        date: formData.get('date') as string,
        contact_phone: formData.get('contact_phone') as string,
        contact_name: formData.get('contact_name') as string,
      };
      await adApi.update(id, data);
      navigate(`/ads/${id}`);
    } catch (err: any) {
      console.error(err);
      setError('Не удалось обновить объявление. Проверьте данные.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <Loader />;
  if (error) return <Alert severity="error" sx={{ mt: 4 }}>{error}</Alert>;
  if (!initialData) return <Alert severity="warning" sx={{ mt: 4 }}>Объявление не найдено.</Alert>;

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Редактировать объявление
        </Typography>
        
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        
        <AdForm 
          onSubmit={handleUpdateAd} 
          isSubmitting={isSubmitting}
          initialData={initialData}
        />
      </motion.div>
    </Container>
  );
};