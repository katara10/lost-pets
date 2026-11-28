import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Typography, Button, Paper, Chip } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { ShareButton } from '../../features/share-button/ShareButton';
import { Loader } from '../../shared/ui/Loader/Loader';
import { ErrorState } from '../../shared/ui/ErrorState/ErrorState';
import { adApi } from '../../entities/ad/api';
import type { Ad } from '../../entities/ad/types';

export const AdDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [ad, setAd] = useState<Ad | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const fetchAd = async () => {
      try {
        setIsLoading(true);
        setNotFound(false);
        setError(null);
        const data = await adApi.getById(id);
        setAd(data);
      } catch (err: any) {
        if (err?.response?.status === 404) {
          setNotFound(true);
        } else {
          setError('Не удалось загрузить объявление. Проверьте, запущен ли сервер.');
        }
      } finally {
        setIsLoading(false);
      }
    };
    fetchAd();
  }, [id]);

  if (isLoading) return <Loader />;

  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;

  if (notFound || !ad) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 16px' }}>
        <Typography variant="h4" color="error" gutterBottom>
          Объявление не найдено
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Возможно, оно было удалено или ссылка неверна.
        </Typography>
        <Button variant="contained" onClick={() => navigate('/')} startIcon={<ArrowBackIcon />}>
          Вернуться на главную
        </Button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '16px' }}>
      <Button component={Link} to="/" startIcon={<ArrowBackIcon />} style={{ marginBottom: '16px' }}>
        Назад к списку
      </Button>

      <Paper elevation={3} style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '16px' }}>
          <Typography variant="h3" component="h1">{ad.name}</Typography>
          <Chip
            label={ad.status === 'active' ? (ad.type === 'lost' ? 'Ищем' : 'Найдено') : 'Закрыто'}
            color={ad.status === 'active' ? 'warning' : 'success'}
          />
        </div>

        <img
          src={ad.photos?.[0] || 'https://via.placeholder.com/800x400?text=Нет+фото'}
          alt={ad.name}
          style={{ width: '100%', maxHeight: '400px', objectFit: 'cover', borderRadius: '8px', marginBottom: '24px' }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Typography variant="h6" color="primary">
            {ad.type === 'lost' ? 'Потеряно' : 'Найдено'} • {ad.species}
          </Typography>
          <Typography variant="body1">{ad.description}</Typography>

          <div style={{ backgroundColor: '#f5f5f5', padding: '16px', borderRadius: '8px' }}>
            <Typography variant="body2" color="text.secondary">
              <strong>Место:</strong> {ad.location}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              <strong>Дата:</strong> {ad.date}
            </Typography>
            <Typography variant="body2" color="text.secondary" style={{ marginTop: '8px' }}>
              <strong>Контакты:</strong> {ad.contacts.name} — {ad.contacts.phone}
            </Typography>
          </div>
        </div>

        <div style={{ marginTop: '24px', display: 'flex', gap: '16px' }}>
          <ShareButton />
        </div>
        <Button 
        variant="outlined" 
        onClick={() => navigate(`/ads/${ad.id}/edit`)}
        >
          Редактировать
          </Button>
      </Paper>
    </div>
  );
};