import { Redis } from "@upstash/redis";

const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

const kv = new Redis({ url, token });
// Guarda una "foto" (snapshot) de los totales actuales de un modelo,
// con la fecha/hora en que se tomó.
export async function saveSnapshot(modelId, snapshot) {
  const key = `snapshots:${modelId}`;
  const entry = {
    ts: Date.now(),
    ...snapshot,
  };
  // Guardamos como lista: añadimos al final.
  await kv.rpush(key, JSON.stringify(entry));
  // Nos quedamos solo con los últimos 3000 snapshots para no crecer sin límite
  // (a 1 por hora, eso es más de 4 meses de histórico).
  await kv.ltrim(key, -3000, -1);
}

// Devuelve todos los snapshots guardados de un modelo, ordenados por fecha.
export async function getSnapshots(modelId) {
  const key = `snapshots:${modelId}`;
  const raw = await kv.lrange(key, 0, -1);
  return raw.map((r) => (typeof r === "string" ? JSON.parse(r) : r));
}

// Busca el snapshot más cercano (el más reciente ANTES de esa fecha).
function findClosestBefore(snapshots, timestamp) {
  let closest = null;
  for (const s of snapshots) {
    if (s.ts <= timestamp) {
      if (!closest || s.ts > closest.ts) closest = s;
    }
  }
  return closest;
}

// Calcula el resumen (total / mes / semana / hoy) para un modelo,
// a partir de su histórico de snapshots guardado.
export function computeSummary(snapshots) {
  if (!snapshots || snapshots.length === 0) {
    return {
      total: { likes: 0, views: 0 },
      month: { likes: 0, views: 0 },
      week: { likes: 0, views: 0 },
      today: { likes: 0, views: 0 },
      lastUpdated: null,
    };
  }

  const sorted = [...snapshots].sort((a, b) => a.ts - b.ts);
  const latest = sorted[sorted.length - 1];

  const now = Date.now();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay()); // domingo como inicio
  const startOfMonth = new Date(startOfToday.getFullYear(), startOfToday.getMonth(), 1);

  const baseToday = findClosestBefore(sorted, startOfToday.getTime()) || sorted[0];
  const baseWeek = findClosestBefore(sorted, startOfWeek.getTime()) || sorted[0];
  const baseMonth = findClosestBefore(sorted, startOfMonth.getTime()) || sorted[0];

  const diff = (base, field) => Math.max(0, (latest[field] || 0) - (base[field] || 0));

  return {
    total: { likes: latest.likes || 0, views: latest.views || 0 },
    month: { likes: diff(baseMonth, "likes"), views: diff(baseMonth, "views") },
    week: { likes: diff(baseWeek, "likes"), views: diff(baseWeek, "views") },
    today: { likes: diff(baseToday, "likes"), views: diff(baseToday, "views") },
    lastUpdated: latest.ts,
  };
}
