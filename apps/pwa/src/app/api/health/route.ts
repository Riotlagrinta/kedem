import { NextResponse } from 'next/server';
import { getSql, isDatabaseConfigured } from '@/lib/neon';

export async function GET() {
  let dbStatus: 'connected' | 'unconfigured' | 'error' = 'unconfigured';

  if (isDatabaseConfigured()) {
    try {
      const sql = getSql();
      await sql`SELECT 1 AS ok`;
      dbStatus = 'connected';
    } catch {
      dbStatus = 'error';
    }
  }

  return NextResponse.json({
    ok: dbStatus !== 'error',
    service: 'kedem-pwa',
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
}
