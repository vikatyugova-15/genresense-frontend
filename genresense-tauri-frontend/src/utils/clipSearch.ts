import { pipeline, env } from '@xenova/transformers';

env.allowLocalModels = false;
env.useBrowserCache = true;

let extractor: any = null;

export async function getExtractor(
  onProgress?: (status: string) => void
): Promise<any> {
  if (!extractor) {
    onProgress?.('Скачивание модели CLIP (~300 МБ)...');
    extractor = await pipeline('feature-extraction', 'Xenova/clip-vit-base-patch32', {
      progress_callback: (p: any) => {
        if (p.status === 'downloading' || p.status === 'progress') {
          const pct = p.progress ? p.progress.toFixed(0) : '?';
          onProgress?.(`Загрузка модели: ${pct}%`);
        } else if (p.status === 'ready') {
          onProgress?.('Модель готова');
        }
      },
    });
  }
  return extractor;
}

export async function getImageEmbedding(
  imageDataUrl: string,
  onProgress?: (s: string) => void
): Promise<number[]> {
  onProgress?.('Вычисление эмбеддинга изображения...');
  const ex = await getExtractor(onProgress);
  const out = await ex(imageDataUrl, { pooling: 'mean', normalize: true });
  return Array.from(out.data as Float32Array);
}

export async function getTextEmbedding(
  text: string,
  onProgress?: (s: string) => void
): Promise<number[]> {
  const ex = await getExtractor(onProgress);
  const out = await ex(text, { pooling: 'mean', normalize: true });
  return Array.from(out.data as Float32Array);
}

// Скалярное произведение
export function dotProduct(a: number[], b: number[]): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

// Косинусное сходство = скалярное произведение нормализованных векторов.
// Используем его явно — надёжнее, чем полагаться на normalize:true.
export function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

// Порог и TopK подобраны экспериментально под 3-словные англ. описания.
// Порог мягкий: если выше порога пусто — всё равно возвращаем топ-K (для демо).
export const SIMILARITY_THRESHOLD = 0.1;
export const TOP_K = 5;

export function findSimilar(
  queryEmbedding: number[],
  allEmbeddings: Map<number, number[]>,
  threshold: number = SIMILARITY_THRESHOLD,
  topK: number = TOP_K
): Array<{ id: number; score: number }> {
  const scored: Array<{ id: number; score: number }> = [];
  for (const [id, emb] of allEmbeddings.entries()) {
    const score = cosineSimilarity(queryEmbedding, emb); // ← скалярное произведение нормализованных
    scored.push({ id, score });
  }
  scored.sort((a, b) => b.score - a.score);              // ← по убыванию
  const aboveThreshold = scored.filter(s => s.score >= threshold);
  // Если выше порога ничего нет — берём топ-K по сходству (гарантия видимого результата)
  const result = aboveThreshold.length > 0 ? aboveThreshold : scored;
  return result.slice(0, topK);
}