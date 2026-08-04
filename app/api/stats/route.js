import { NextResponse } from "next/server";
import { MODELS } from "../../../lib/models";
import { getSnapshots, computeSummary } from "../../../lib/storage";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = {};

  for (const model of MODELS) {
    const snapshots = await getSnapshots(model.id);
    data[model.id] = {
      name: model.name,
      summary: computeSummary(snapshots),
    };
  }

  return NextResponse.json(data);
}
