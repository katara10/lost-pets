import { useRef, useState } from 'react';
import { Button, Typography, Box } from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { styled } from '@mui/material/styles';

const VisuallyHiddenInput = styled('input')({
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  height: 1,
  overflow: 'hidden',
  position: 'absolute',
  bottom: 0,
  left: 0,
  whiteSpace: 'nowrap',
  width: 1,
});

interface Props {
  onFileSelected: (file: File) => void;
  isSearching: boolean;
}

export const PhotoSearchForm = ({ onFileSelected, isSearching }: Props) => {
  const [preview, setPreview] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Можно загружать только изображения');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    onFileSelected(file);
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
      <Typography variant="h6">
        Загрузите фото найденного животного — мы поищем похожие объявления
      </Typography>

      <Button
        variant="outlined"
        startIcon={<CloudUploadIcon />}
        disabled={isSearching}
        component="label"
      >
        {preview ? 'Выбрать другое фото' : 'Выбрать фото'}
        <VisuallyHiddenInput
          type="file"
          accept="image/*"
          onChange={handleChange}
        />
      </Button>

      {preview && (
        <Box
          component="img"
          src={preview}
          alt="Превью запроса"
          sx={{ maxWidth: 320, borderRadius: 2, boxShadow: 2 }}
        />
      )}

      {isSearching && (
        <Box sx={{ width: '100%', maxWidth: 400 }}>
          <div style={{
            width: '100%',
            height: 4,
            backgroundColor: '#e0e0e0',
            borderRadius: 2,
            overflow: 'hidden',
          }}>
            <div style={{
              width: '60%',
              height: '100%',
              backgroundColor: '#1976d2',
              animation: 'indeterminate 1.5s infinite linear',
            }} />
          </div>
        </Box>
      )}
    </Box>
  );
};