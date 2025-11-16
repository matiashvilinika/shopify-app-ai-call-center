/**
 * API Route: GET /api/calls
 * Fetch calls for the authenticated shop
 */

import { json, type LoaderFunctionArgs } from 'react-router';
import { authenticate } from '../shopify.server';
import prisma from '../db.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);

  // Find shop record
  const shop = await prisma.shop.findUnique({
    where: { shopDomain: session.shop },
  });

  if (!shop) {
    return json({ calls: [], error: 'Shop not configured' }, { status: 404 });
  }

  // Get query parameters
  const url = new URL(request.url);
  const limit = parseInt(url.searchParams.get('limit') || '50', 10);
  const offset = parseInt(url.searchParams.get('offset') || '0', 10);
  const status = url.searchParams.get('status');

  // Fetch calls
  const where: any = { shopId: shop.id };
  if (status) {
    where.status = status;
  }

  const [calls, total] = await Promise.all([
    prisma.call.findMany({
      where,
      orderBy: { startedAt: 'desc' },
      take: limit,
      skip: offset,
      include: {
        turns: {
          orderBy: { timestamp: 'asc' },
          take: 1, // Just get first turn for preview
        },
      },
    }),
    prisma.call.count({ where }),
  ]);

  return json({
    calls: calls.map(call => ({
      id: call.id,
      twilioCallSid: call.twilioCallSid,
      fromNumber: call.fromNumber,
      toNumber: call.toNumber,
      status: call.status,
      startedAt: call.startedAt,
      endedAt: call.endedAt,
      durationSeconds: call.durationSeconds,
      wasHandedOff: call.wasHandedOff,
      sentiment: call.sentiment,
      summary: call.summary,
      preview: call.turns[0]?.text || '',
    })),
    total,
    limit,
    offset,
  });
}

