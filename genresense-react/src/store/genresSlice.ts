// src/store/genresSlice.ts
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { type Genre, getGenresCatalog } from '../modules/mock';
import { fetchGenres, createGenreDraft, publishGenre, deleteGenreApi, likeGenreApi } from '../api/client';

const DEFAULT_LIMIT = 20;

interface GenresState {
  items: Genre[];
  loading: boolean;
  error: string | null;
  isFallback: boolean;
  currentPage: number;
  totalPages: number;
  total: number;
  limit: number;
}

const initialState: GenresState = {
  items: [],
  loading: false,
  error: null,
  isFallback: false,
  currentPage: 1,
  totalPages: 0,
  total: 0,
  limit: DEFAULT_LIMIT,
};

export const loadGenres = createAsyncThunk(
  'genres/loadGenres',
  async (filters: { min: number; max: number; page?: number; limit?: number }) => {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? DEFAULT_LIMIT;

    try {
      const response = await fetchGenres(filters.min, filters.max, page, limit);
      return {
        data: response.items,
        total: response.total,
        page: response.page ?? page,
        limit: response.limit ?? limit,
        isFallback: false,
      };
    } catch (error) {
      console.warn('Бэкенд недоступен, используем mock-данные (fallback)');
      const mockData = await getGenresCatalog();
      const filtered = mockData.filter(
        (g) => g.frequency >= filters.min && g.frequency <= filters.max
      );
      return {
        data: filtered,
        total: filtered.length,
        page: 1,
        limit: DEFAULT_LIMIT,
        isFallback: true,
      };
    }
  }
);

export const addGenre = createAsyncThunk(
  'genres/addGenre',
  async (data: { draftId: number, description: string, frequency: number, avgLength: number }) => {
    const published = await publishGenre(data.draftId, {
      description: data.description,
      frequency: data.frequency,
      avgLength: data.avgLength,
    });

    return {
      id: published.id,
      title: published.title,
      description: published.description,
      imageUrl: published.image_url?.replace(/http:\/\/(localhost|127\.0\.0\.1):9000/, '/s3'),
      videoUrl: published.video_url?.replace(/http:\/\/(localhost|127\.0\.0\.1):9000/, '/s3'),
      frequency: published.frequency,
      avgLength: published.avg_length || 0,
      likes: published.likes_count || 0,
      isMine: true,
      isLiked: false,
    } as Genre;
  }
);

export const removeGenre = createAsyncThunk(
  'genres/removeGenre',
  async (id: number) => {
    await deleteGenreApi(id);
    return id;
  }
);

export const addLike = createAsyncThunk(
  'genres/addLike',
  async (data: { id: number, isLiked: boolean }) => {
    await likeGenreApi(data.id, data.isLiked);
    return data;
  }
);

const genresSlice = createSlice({
  name: 'genres',
  initialState,
  reducers: {
    setCurrentPage(state, action) {
      state.currentPage = action.payload;
    },
    resetGenres(state) {
      state.items = [];
      state.total = 0;
      state.totalPages = 0;
      state.currentPage = 1;
      state.isFallback = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadGenres.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadGenres.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.data;
        state.total = action.payload.total;
        state.currentPage = action.payload.page;
        state.limit = action.payload.limit;
        state.totalPages = Math.ceil(action.payload.total / action.payload.limit);
        state.isFallback = action.payload.isFallback;
      })
      .addCase(loadGenres.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Ошибка загрузки';
      })
      .addCase(addGenre.fulfilled, (state, action) => {
        state.items.push(action.payload);
      })
      .addCase(removeGenre.fulfilled, (state, action) => {
        state.items = state.items.filter((g) => g.id !== action.payload);
      })
      .addCase(addLike.fulfilled, (state, action) => {
        const genre = state.items.find((g) => g.id === action.payload.id);
        if (genre) {
          if (action.payload.isLiked) {
            genre.isLiked = false;
            genre.likes -= 1;
          } else {
            genre.isLiked = true;
            genre.likes += 1;
          }
        }
      });
  },
});

export const { setCurrentPage, resetGenres } = genresSlice.actions;
export default genresSlice.reducer;