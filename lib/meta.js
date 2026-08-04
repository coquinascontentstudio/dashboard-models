// Funciones para leer estadísticas de Facebook e Instagram
// usando la API Graph de Meta.

const GRAPH_VERSION = "v21.0";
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
      ? await (await fetch(cursor)).json()
      : await graphGet(
          `${instagramBusinessId}/media`,
          {
            fields: "like_count,timestamp,media_type,media_product_type,plays,views",
            limit: 50,
          },
          token
        );

    for (const item of data.data || []) {
      totalLikes += item.like_count || 0;
      // "views" es el campo moderno; "plays" es el nombre antiguo para reels/vídeos.
      totalViews += item.views || item.plays || 0;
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
        "reactions.summary(true),video_insights.metric(post_video_views)",
      limit: 50,
    };
    const data = cursor
      ? await (await fetch(cursor)).json()
      : await graphGet(path, params, token);

    for (const item of data.data || []) {
      totalLikes += (item.reactions && item.reactions.summary && item.reactions.summary.total_count) || 0;
      if (item.video_insights && item.video_insights.data) {
        const viewsMetric = item.video_insights.data.find(
          (m) => m.name === "post_video_views"
        );
        if (viewsMetric && viewsMetric.values && viewsMetric.values[0]) {
          totalViews += viewsMetric.values[0].value || 0;
        }
      }
      totalPosts += 1;
    }

    cursor = data.paging && data.paging.next ? data.paging.next : null;
    safetyCounter += 1;
  } while (cursor && safetyCounter < 40);

  return { likes: totalLikes, views: totalViews, posts: totalPosts };
}
