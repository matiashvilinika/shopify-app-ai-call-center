/**
 * Tevlo Billing Integration
 * Handles Shopify subscription and usage charges
 */

import type { Shop } from '@prisma/client';
import prisma from '../db.server';

export interface BillingConfig {
  monthlyCharge: number;
  freeMinutes: number;
  perMinuteRate: number;
}

export const TEVLO_BILLING_CONFIG: BillingConfig = {
  monthlyCharge: 29,
  freeMinutes: 100,
  perMinuteRate: 0.09,
};

/**
 * Create a recurring subscription charge for a shop
 * This should be called after app installation
 */
export async function createSubscription(
  shopDomain: string,
  accessToken: string
): Promise<string | null> {
  try {
    const mutation = `
      mutation appSubscriptionCreate($name: String!, $lineItems: [AppSubscriptionLineItemInput!]!, $returnUrl: URL!, $test: Boolean) {
        appSubscriptionCreate(
          name: $name
          lineItems: $lineItems
          returnUrl: $returnUrl
          test: $test
        ) {
          appSubscription {
            id
          }
          confirmationUrl
          userErrors {
            field
            message
          }
        }
      }
    `;

    const variables = {
      name: 'Tevlo AI Phone Support',
      returnUrl: `https://${shopDomain}/admin/apps/tevlo`,
      test: process.env.NODE_ENV !== 'production', // Test mode in development
      lineItems: [
        {
          plan: {
            appRecurringPricingDetails: {
              price: { amount: TEVLO_BILLING_CONFIG.monthlyCharge, currencyCode: 'USD' },
              interval: 'EVERY_30_DAYS',
            },
          },
        },
        {
          plan: {
            appUsagePricingDetails: {
              cappedAmount: { amount: 500, currencyCode: 'USD' }, // Max $500/month in usage
              terms: `$${TEVLO_BILLING_CONFIG.perMinuteRate} per minute after ${TEVLO_BILLING_CONFIG.freeMinutes} free minutes`,
            },
          },
        },
      ],
    };

    const response = await fetch(`https://${shopDomain}/admin/api/2025-01/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': accessToken,
      },
      body: JSON.stringify({ query: mutation, variables }),
    });

    const result = await response.json();

    if (result.data?.appSubscriptionCreate?.userErrors?.length > 0) {
      console.error('[Billing] Subscription creation errors:', result.data.appSubscriptionCreate.userErrors);
      return null;
    }

    const confirmationUrl = result.data?.appSubscriptionCreate?.confirmationUrl;
    const subscriptionId = result.data?.appSubscriptionCreate?.appSubscription?.id;

    console.log('[Billing] Subscription created:', subscriptionId);

    return confirmationUrl;
  } catch (error) {
    console.error('[Billing] Error creating subscription:', error);
    return null;
  }
}

/**
 * Create a usage charge for overage minutes
 */
export async function createUsageCharge(
  shop: Shop,
  minutes: number
): Promise<boolean> {
  try {
    const overageMinutes = Math.max(0, minutes - TEVLO_BILLING_CONFIG.freeMinutes);
    
    if (overageMinutes <= 0) {
      return true; // No charge needed
    }

    const amount = overageMinutes * TEVLO_BILLING_CONFIG.perMinuteRate;

    const mutation = `
      mutation appUsageRecordCreate($subscriptionLineItemId: ID!, $price: MoneyInput!, $description: String!) {
        appUsageRecordCreate(
          subscriptionLineItemId: $subscriptionLineItemId
          price: $price
          description: $description
        ) {
          appUsageRecord {
            id
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    // Note: You need to store the usage line item ID when creating the subscription
    // For now, this is a placeholder
    const usageLineItemId = shop.subscriptionId; // Should be stored separately

    const variables = {
      subscriptionLineItemId: usageLineItemId,
      price: {
        amount,
        currencyCode: 'USD',
      },
      description: `${overageMinutes} minutes of overage usage`,
    };

    const response = await fetch(`https://${shop.shopDomain}/admin/api/2025-01/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': shop.accessToken,
      },
      body: JSON.stringify({ query: mutation, variables }),
    });

    const result = await response.json();

    if (result.data?.appUsageRecordCreate?.userErrors?.length > 0) {
      console.error('[Billing] Usage charge errors:', result.data.appUsageRecordCreate.userErrors);
      return false;
    }

    console.log('[Billing] Usage charge created:', amount);
    return true;
  } catch (error) {
    console.error('[Billing] Error creating usage charge:', error);
    return false;
  }
}

/**
 * Check if a shop has an active subscription
 */
export async function hasActiveSubscription(shop: Shop): Promise<boolean> {
  // In development/test mode, always allow
  if (process.env.NODE_ENV !== 'production') {
    return true;
  }

  return shop.subscriptionStatus === 'active';
}

/**
 * Reset monthly usage (should be called at billing cycle start)
 */
export async function resetMonthlyUsage(shopId: string): Promise<void> {
  await prisma.shop.update({
    where: { id: shopId },
    data: {
      minutesUsedThisMonth: 0,
      billingPeriodStart: new Date(),
      billingPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });
}

