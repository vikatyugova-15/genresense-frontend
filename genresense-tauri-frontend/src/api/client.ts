const BACKEND_IP = '192.168.68.104';
const BACKEND_PORT = 8000;
export const BACKEND_URL = `http://${BACKEND_IP}:${BACKEND_PORT}/api`; 

export interface Genre {
  id: number;
  title: string;
  description: string;
  short_desc_en: string | null;
  image_url: string | null;
  video_url: string | null;
  frequency: number;
  avg_length: number;
  created_at: string;
  formed_at: string | null;
  creator_id: number;
  likes_count: number;
  is_liked?: boolean;
  is_mine?: boolean;
}

export interface GenresResponse {
  items: Genre[];
  total: number;
  page: number;
  limit: number;
}

export const DEFAULT_IMAGE = `${import.meta.env.BASE_URL}default.jpg`;
export const DEFAULT_VIDEO = `${import.meta.env.BASE_URL}default.mp4`;

export const apiClient = {
  BACKEND_URL,

  async fetchGenres(minFreq?: number, maxFreq?: number, page = 1, limit = 20): Promise<GenresResponse> {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (minFreq !== undefined) params.set('min_freq', String(minFreq));
    if (maxFreq !== undefined) params.set('max_freq', String(maxFreq));
    const r = await fetch(`${BACKEND_URL}/genres?${params}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },

    async fetchGenreById(id: number): Promise<Genre> {
    const url = id > 0 ? `${BACKEND_URL}/feed?id=${id}` : `${BACKEND_URL}/feed`;
    const r = await fetch(url, {
      method: 'GET',
      credentials: 'include',
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },

    async fetchNextFeed(): Promise<Genre> {
    // id=0 означает "следующая из ленты"
    const r = await fetch(`${BACKEND_URL}/feed`, {
      method: 'GET',
      credentials: 'include', // важно: передавать cookie session_id в Redis
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  },
};