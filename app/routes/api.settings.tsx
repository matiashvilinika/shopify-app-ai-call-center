/**
 * API Route: GET/POST /api/settings
 * Manage shop settings for Tevlo
 */

import { json, type LoaderFunctionArgs, type ActionFunctionArgs } from 'react-router';
import { authenticate } from '../shopify.server';
import prisma from '../db.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);

  // Find or create shop record
  let shop = await prisma.shop.findUnique({
    where: { shopDomain: session.shop },
  });

  if (!shop) {
    // Create shop record on first access
    shop = await prisma.shop.create({
      data: {
        shopDomain: session.shop,
        accessToken: session.accessToken,
        scope: session.scope,
      },
    });
  }

  return json({
    settings: {
      phoneNumber: shop.phoneNumber,
      forwardingNumber: shop.forwardingNumber,
      businessHours: shop.businessHours,
      faqTexts: shop.faqTexts,
      aiVoiceId: shop.aiVoiceId,
      isActive: shop.isActive,
      subscriptionStatus: shop.subscriptionStatus,
      minutesUsedThisMonth: shop.minutesUsedThisMonth,
    },
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const { session } = await authenticate.admin(request);

  // Parse request body
  const body = await request.json();

  // Find shop
  const shop = await prisma.shop.findUnique({
    where: { shopDomain: session.shop },
  });

  if (!shop) {
    return json({ error: 'Shop not found' }, { status: 404 });
  }

  // Update settings
  const updateData: any = {};

  if (body.forwardingNumber !== undefined) {
    updateData.forwardingNumber = body.forwardingNumber;
  }

  if (body.businessHours !== undefined) {
    updateData.businessHours = body.businessHours;
  }

  if (body.faqTexts !== undefined) {
    updateData.faqTexts = body.faqTexts;
  }

  if (body.aiVoiceId !== undefined) {
    updateData.aiVoiceId = body.aiVoiceId;
  }

  if (body.isActive !== undefined) {
    updateData.isActive = body.isActive;
  }

  // Update shop
  const updatedShop = await prisma.shop.update({
    where: { id: shop.id },
    data: updateData,
  });

  return json({
    success: true,
    settings: {
      phoneNumber: updatedShop.phoneNumber,
      forwardingNumber: updatedShop.forwardingNumber,
      businessHours: updatedShop.businessHours,
      faqTexts: updatedShop.faqTexts,
      aiVoiceId: updatedShop.aiVoiceId,
      isActive: updatedShop.isActive,
    },
  });
}

