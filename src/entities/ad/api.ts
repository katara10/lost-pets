import apiClient from '../../shared/api/client';
import type { Ad, AdFormValues } from './types';

interface BackendAdResponse {
  id: number;
  type: 'lost' | 'found';
  species: string;
  name: string;
  description: string | null;
  location: string;
  date: string;
  status: 'active' | 'found' | 'closed';
  contact_phone: string;
  contact_name: string | null;
  images: { id: number; image_url: string }[];
}

interface MatchResult {
  ad: BackendAdResponse;
  score: number;
}

const mapBackendAdToFrontend = (ad: BackendAdResponse): Ad => {
  return {
    id: ad.id.toString(),
    type: ad.type,
    species: ad.species,
    name: ad.name,
    description: ad.description || '',
    location: ad.location,
    date: ad.date.split('T')[0],
    status: ad.status,
    photos: ad.images.map(img => 
        img.image_url.startsWith('http')
        ? img.image_url
        : `http://127.0.0.1:8000${img.image_url}`
    ),
    contacts: {
      phone: ad.contact_phone,
      name: ad.contact_name || '',
    },
  };
};

export const adApi = {
  getAll: async (): Promise<Ad[]> => {
    const response = await apiClient.get<BackendAdResponse[]>('/ads/');
    return response.data.map(mapBackendAdToFrontend);
  },
  getById: async (id: string): Promise<Ad> => {
    const response = await apiClient.get<BackendAdResponse>(`/ads/${id}`);
    return mapBackendAdToFrontend(response.data);
  },
  update: async (id: string, data: Partial<AdFormValues>): Promise<Ad> => {
    const response = await apiClient.patch<BackendAdResponse>(`/ads/${id}`, data);
    return mapBackendAdToFrontend(response.data);
  },

    matchByPhoto: async (file: File): Promise<Array<{ ad: Ad; score: number }>> => {
    const formData = new FormData();
    formData.append('photo', file);
    const response = await apiClient.post<MatchResult[]>('/ads/match', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.map((item) => ({
      ad: mapBackendAdToFrontend(item.ad),
      score: item.score,
    }));
  },
};