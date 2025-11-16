/**
 * API Route: GET /api/calls/:callId
 * Fetch detailed information for a single call
 */

import { json, type LoaderFunctionArgs } from 'react-router';
import { authenticate } from '../shopify.server';
import prisma from '../db.server';

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);
  const { callId } = params;

  if (!callId) {
    return json({ error: 'Call ID required' }, { status: 400 });
  }

  // Find shop record
  const shop = await prisma.shop.findUnique({
    where: { shopDomain: session.shop },
  });

  if (!shop) {
    return json({ error: 'Shop not configured' }, { status: 404 });
  }

  // Fetch call with all turns
  const call = await prisma.call.findFirst({
    where: {
      id: callId,
      shopId: shop.id,
    },
    include: {
      turns: {
        orderBy: { timestamp: 'asc' },
      },
    },
  });

  if (!call) {
    return json({ error: 'Call not found' }, { status: 404 });
  }

  return json({
    call: {
      id: call.id,
      twilioCallSid: call.twilioCallSid,
      fromNumber: call.fromNumber,
      toNumber: call.toNumber,
      status: call.status,
      startedAt: call.startedAt,
      endedAt: call.endedAt,
      durationSeconds: call.durationSeconds,
      customerId: call.customerId,
      customerName: call.customerName,
      orderIds: call.orderIds,
      wasHandedOff: call.wasHandedOff,
      handoffAt: call.handoffAt,
      sentiment: call.sentiment,
      summary: call.summary,
      turns: call.turns.map(turn => ({
        id: turn.id,
        speaker: turn.speaker,
        text: turn.text,
        timestamp: turn.timestamp,
        durationMs: turn.durationMs,
        toolsCalled: turn.toolsCalled,
      })),
    },
  });
}

