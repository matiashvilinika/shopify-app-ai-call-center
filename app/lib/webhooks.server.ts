/**
 * Shopify Webhook Handlers
 * Handle app lifecycle events
 */

import prisma from '../db.server';
import type { Shop } from '@prisma/client';

/**
 * Handle app/uninstalled webhook
 * Clean up shop data when merchant uninstalls
 */
export async function handleAppUninstalled(shopDomain: string): Promise<void> {
  console.log(`[Webhooks] App uninstalled: ${shopDomain}`);

  try {
    const shop = await prisma.shop.findUnique({
      where: { shopDomain },
    });

    if (shop) {
      // Mark as uninstalled but keep data for potential re-install
      await prisma.shop.update({
        where: { id: shop.id },
        data: {
          uninstalledAt: new Date(),
          isActive: false,
        },
      });

      console.log(`[Webhooks] Shop marked as uninstalled: ${shop.id}`);
    }
  } catch (error) {
    console.error('[Webhooks] Error handling app uninstall:', error);
  }
}

/**
 * Handle customers/data_request webhook
 * GDPR compliance - provide customer data
 */
export async function handleCustomersDataRequest(payload: any): Promise<any> {
  const { shop_domain, customer } = payload;
  
  console.log(`[Webhooks] Customer data request: ${shop_domain}, customer: ${customer.id}`);

  try {
    const shop = await prisma.shop.findUnique({
      where: { shopDomain: shop_domain },
    });

    if (!shop) {
      return { error: 'Shop not found' };
    }

    // Find calls from this customer
    const calls = await prisma.call.findMany({
      where: {
        shopId: shop.id,
        customerId: customer.id,
      },
      include: {
        turns: true,
      },
    });

    return {
      shop_domain,
      customer_id: customer.id,
      calls: calls.map(call => ({
        id: call.id,
        started_at: call.startedAt,
        duration_seconds: call.durationSeconds,
        transcript: call.turns.map(turn => ({
          speaker: turn.speaker,
          text: turn.text,
          timestamp: turn.timestamp,
        })),
      })),
    };
  } catch (error) {
    console.error('[Webhooks] Error handling customer data request:', error);
    return { error: String(error) };
  }
}

/**
 * Handle customers/redact webhook
 * GDPR compliance - remove customer data
 */
export async function handleCustomersRedact(payload: any): Promise<void> {
  const { shop_domain, customer } = payload;
  
  console.log(`[Webhooks] Customer redact request: ${shop_domain}, customer: ${customer.id}`);

  try {
    const shop = await prisma.shop.findUnique({
      where: { shopDomain: shop_domain },
    });

    if (!shop) {
      console.error('[Webhooks] Shop not found for redact request');
      return;
    }

    // Redact customer data from calls
    await prisma.call.updateMany({
      where: {
        shopId: shop.id,
        customerId: customer.id,
      },
      data: {
        customerId: null,
        customerName: '[REDACTED]',
      },
    });

    console.log(`[Webhooks] Customer data redacted: ${customer.id}`);
  } catch (error) {
    console.error('[Webhooks] Error handling customer redact:', error);
  }
}

/**
 * Handle shop/redact webhook
 * GDPR compliance - remove all shop data after 48 hours of uninstall
 */
export async function handleShopRedact(payload: any): Promise<void> {
  const { shop_domain } = payload;
  
  console.log(`[Webhooks] Shop redact request: ${shop_domain}`);

  try {
    const shop = await prisma.shop.findUnique({
      where: { shopDomain: shop_domain },
    });

    if (!shop) {
      console.log('[Webhooks] Shop not found, may already be deleted');
      return;
    }

    // Delete all related data
    await prisma.$transaction([
      // Delete call turns
      prisma.callTurn.deleteMany({
        where: { call: { shopId: shop.id } },
      }),
      // Delete calls
      prisma.call.deleteMany({
        where: { shopId: shop.id },
      }),
      // Delete settings
      prisma.shopSetting.deleteMany({
        where: { shopId: shop.id },
      }),
      // Delete shop
      prisma.shop.delete({
        where: { id: shop.id },
      }),
    ]);

    console.log(`[Webhooks] Shop data deleted: ${shop_domain}`);
  } catch (error) {
    console.error('[Webhooks] Error handling shop redact:', error);
  }
}

