import { NextRequest, NextResponse } from 'next/server';
import { jde, JDE_MODE } from '@/lib/jde';

/**
 * POST /api/jde/<orchestration>: the app's JD Edwards endpoint (AIS Orchestrator shape). The browser never talks to
 * JD Edwards directly: this route calls the real AIS server when JDE_ORCHESTRATOR_URL is set, else the simulator.
 */
export const dynamic = 'force-dynamic';

const ALLOWED = new Set(['RR_GetTechnicianSchedule', 'RR_GetServiceOrder', 'RR_GetTruckStock', 'RR_UpdateServiceOrder']);

export async function POST(req: NextRequest, { params }: { params: Promise<{ orchestration: string }> }) {
  const { orchestration } = await params;
  if (!ALLOWED.has(orchestration)) return NextResponse.json({ error: `Unknown orchestration ${orchestration}` }, { status: 404 });
  const input = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    const out = await jde(orchestration, input);
    const status = (out as { error?: string }).error ? 400 : 200;
    return NextResponse.json({ ...out, jdeMode: JDE_MODE }, { status });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message, jdeMode: JDE_MODE }, { status: 502 });
  }
}
