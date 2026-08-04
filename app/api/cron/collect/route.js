import { NextResponse } from "next/server";
import { MODELS } from "../../../../lib/models";
import { getInstagramTotals, getFacebookTotals } from "../../../../lib/meta";
import { saveSnapshot } from "../../../../lib/storage";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request) {
  // Protección: solo Vercel Cron (o alguien con el secreto) puede llamar a esto.
  const authHeader = request.headers.get("authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const results = [];

  for (const model of MODELS) {
    try {
      const [ig, fb] = await Promise.all([
        model.instagramBusinessId
          ? getInstagramTotals(model.instagramBusinessId, model.facebookPageToken)
          : Promise.resolve({ likes: 0, views: 0, posts: 0 }),
        getFacebookTotals(model.facebookPageId, model.facebookPageToken),
      ]);

      const snapshot = {
        likes: (ig.likes || 0) + (fb.likes || 0),
        views: (ig.views || 0) + (fb.views || 0),
        igLikes: ig.likes || 0,
        igViews: ig.views || 0,
        fbLikes: fb.likes || 0,
        fbViews: fb.views || 0,
      };

      await saveSnapshot(model.id, snapshot);
      results.push({ model: model.id, ok: true, snapshot });
    } catch (err) {
      results.push({ model: model.id, ok: false, error: String(err.message || err) });
    }
  }

  return NextResponse.json({ collectedAt: new Date().toISOString(), results });
}
