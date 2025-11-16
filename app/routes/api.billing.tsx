/**
 * API Route: GET /api/billing
 * Get billing information and usage
 */

import { json, type LoaderFunctionArgs } from 'react-router';
import { authenticate } from '../shopify.server';
import prisma from '../db.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);

  // Find shop
  const shop = await prisma.shop.findUnique({
    where: { shopDomain: session.shop },
  });

  if (!shop) {
    return json({ error: 'Shop not found' }, { status: 404 });
  }

  // Calculate billing info
  const freeMinutes = 100;
  const minutesUsed = shop.minutesUsedThisMonth;
  const overageMinutes = Math.max(0, minutesUsed - freeMinutes);
  const overageCost = overageMinutes * 0.09;
  const totalCost = 29 + overageCost;

  return json({
    billing: {
      subscriptionStatus: shop.subscriptionStatus || 'active',
      billingPeriodStart: shop.billingPeriodStart,
      billingPeriodEnd: shop.billingPeriodEnd,
      monthlySubscription: 29,
      minutesUsed,
      freeMinutes,
      overageMinutes,
      overageRate: 0.09,
      overageCost,
      totalCost,
    },
  });
}

