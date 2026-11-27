import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: 'kedem-pwa',
    timestamp: new Date().toISOString(),
  });
}
