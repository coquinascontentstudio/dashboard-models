// Funciones para leer estadísticas de Facebook e Instagram
// usando la API Graph de Meta.

const GRAPH_VERSION = "v22.0";
const BASE_URL = `https://graph.facebook.com/${GRAPH_VERSION}`;

async function graphGet(path, params, token) {
  const url = new URL(`${BASE_URL}/${path}`);
  Object.entries(params || {}).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });
  url.searchParams.set("access_token", token);

  const res = await fetch(url.toString());
  const data = await res.json();
  if (data.error) {
    throw new Error(`Graph API error (${path}): ${data.error.message}`);
  }
  return data;
}

// Las views de un Reel/vídeo no vienen en el listado general de
// publicaciones: hay que pedirlas al endpoint de insights de esa
// publicación en concreto. Probamos varios nombres de métrica porque
// Meta los ha ido renombrando ("plays" -> "video_views" -> "views").
async function getMediaViews(mediaId, token) {
  const metricsToTry = ["views", "plays", "video_views"];
  for (const metric of metricsToTry) {
    try {
      const data = await graphGet(
        `${mediaId}/insights`,
        { metric, period: "lifetime" },
        token
      );
      const item = data.data && data.data[0];
      const value = item && item.values && item.values[0] && item.values[0].value;
      if (typeof value === "number") return value;
    } catch (e) {
      // Esa métrica no aplica a este tipo de publicación, probamos la siguiente.
      continue;
    }
  }
  return 0;
}

// Sigue una URL "next" de paginación comprobando errores (antes se
// ignoraban en silencio, lo que hacía que a veces faltaran publicaciones).
async function followCursor(cursor) {
  const res = await fetch(cursor);
  const data = await res.json();
  if (data.error) {
    throw new Error(`Graph API error (paginación): ${data.error.message}`);
  }
  return data;
}

// Suma likes y reproducciones (views) de TODAS las publicaciones
// de una cuenta de Instagram Business, paginando hasta el final.
export async function getInstagramTotals(instagramBusinessId, token) {
  let totalLikes = 0;
  let totalViews = 0;
  let totalPosts = 0;

  let cursor = null;
  let safetyCounter = 0; // evita bucles infinitos si algo falla

  do {
    const data = cursor
      ? await followCursor(cursor)
      : await graphGet(
          `${instagramBusinessId}/media`,
          {
            fields: "like_count,timestamp,media_type,media_product_type",
            limit: 50,
          },
          token
        );

    for (const item of data.data || []) {
      totalLikes += item.like_count || 0;

      // Las views solo existen para vídeos/Reels, no para fotos/carruseles estáticos.
      const isVideoLike =
        item.media_product_type === "REELS" ||
        item.media_type === "VIDEO" ||
        item.media_product_type === "IGTV";

      if (isVideoLike) {
        totalViews += await getMediaViews(item.id, token);
      }

      totalPosts += 1;
    }

    cursor = data.paging && data.paging.next ? data.paging.next : null;
    safetyCounter += 1;
  } while (cursor && safetyCounter < 40);

  return { likes: totalLikes, views: totalViews, posts: totalPosts };
}

// Suma likes/reacciones y reproducciones de vídeo de TODAS las
// publicaciones de una Página de Facebook, paginando hasta el final.
export async function getFacebookTotals(pageId, token) {
  let totalLikes = 0;
  let totalViews = 0;
  let totalPosts = 0;

  let cursor = null;
  let safetyCounter = 0;

  do {
    const path = `${pageId}/posts`;
    const params = {
      fields:
        "reactions.summary(true),video_insights.metric(post_video_views,post_video_views_organic)",
      limit: 50,
    };
    const data = cursor
      ? await followCursor(cursor)
      : await graphGet(path, params, token);

    for (const item of data.data || []) {
      totalLikes += (item.reactions && item.reactions.summary && item.reactions.summary.total_count) || 0;
      if (item.video_insights && item.video_insights.data) {
        for (const metricName of ["post_video_views", "post_video_views_organic"]) {
          const metric = item.video_insights.data.find((m) => m.name === metricName);
          if (metric && metric.values && metric.values[0] && typeof metric.values[0].value === "number") {
            totalViews += metric.values[0].value;
            break; // no sumamos las dos, son variantes de la misma métrica
          }
        }
      }
      totalPosts += 1;
    }

    cursor = data.paging && data.paging.next ? data.paging.next : null;
    safetyCounter += 1;
  } while (cursor && safetyCounter < 40);

  return { likes: totalLikes, views: totalViews, posts: totalPosts };
}
