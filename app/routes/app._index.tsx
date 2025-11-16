/**
 * Tevlo Dashboard - Main overview page
 */

import { json, type LoaderFunctionArgs } from 'react-router';
import { useLoaderData, Link } from 'react-router';
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Badge,
  Button,
  Banner,
  Box,
} from '@shopify/polaris';
import { authenticate } from '../shopify.server';
import prisma from '../db.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);

  // Find or create shop
  let shop = await prisma.shop.findUnique({
    where: { shopDomain: session.shop },
  });

  if (!shop) {
    shop = await prisma.shop.create({
      data: {
        shopDomain: session.shop,
        accessToken: session.accessToken,
        scope: session.scope,
      },
    });
  }

  // Get stats
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [totalCalls, todayCalls, recentCalls] = await Promise.all([
    prisma.call.count({ where: { shopId: shop.id } }),
    prisma.call.count({
      where: {
        shopId: shop.id,
        startedAt: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) },
      },
    }),
    prisma.call.findMany({
      where: { shopId: shop.id },
      orderBy: { startedAt: 'desc' },
      take: 5,
      select: {
        id: true,
        fromNumber: true,
        status: true,
        startedAt: true,
        durationSeconds: true,
      },
    }),
  ]);

  const freeMinutes = 100;
  const minutesUsed = shop.minutesUsedThisMonth;
  const minutesRemaining = Math.max(0, freeMinutes - minutesUsed);

  return json({
    shop: {
      phoneNumber: shop.phoneNumber,
      isActive: shop.isActive,
      subscriptionStatus: shop.subscriptionStatus,
    },
    stats: {
      totalCalls,
      todayCalls,
      minutesUsed,
      minutesRemaining,
      freeMinutes,
    },
    recentCalls,
  });
}

export default function Dashboard() {
  const { shop, stats, recentCalls } = useLoaderData<typeof loader>();

  return (
    <Page
      title="Tevlo Dashboard"
      subtitle="AI Phone Support for Your Store"
    >
      <Layout>
        {!shop.phoneNumber && (
          <Layout.Section>
            <Banner
              title="Get started with Tevlo"
              tone="info"
              action={{ content: 'Configure Settings', url: '/app/settings' }}
            >
              <p>Configure your phone number and settings to start receiving AI-powered calls.</p>
            </Banner>
          </Layout.Section>
        )}

        {shop.phoneNumber && !shop.isActive && (
          <Layout.Section>
            <Banner
              title="Tevlo is paused"
              tone="warning"
              action={{ content: 'Activate', url: '/app/settings' }}
            >
              <p>Your AI assistant is currently paused. Activate it to start handling calls.</p>
            </Banner>
          </Layout.Section>
        )}

        <Layout.Section>
          <InlineStack gap="400">
            <Box width="25%">
              <Card>
                <BlockStack gap="200">
                  <Text as="h2" variant="headingMd">
                    Total Calls
                  </Text>
                  <Text as="p" variant="heading2xl">
                    {stats.totalCalls}
                  </Text>
                </BlockStack>
              </Card>
            </Box>

            <Box width="25%">
              <Card>
                <BlockStack gap="200">
                  <Text as="h2" variant="headingMd">
                    Today
                  </Text>
                  <Text as="p" variant="heading2xl">
                    {stats.todayCalls}
                  </Text>
                </BlockStack>
              </Card>
            </Box>

            <Box width="25%">
              <Card>
                <BlockStack gap="200">
                  <Text as="h2" variant="headingMd">
                    Minutes Used
                  </Text>
                  <Text as="p" variant="heading2xl">
                    {stats.minutesUsed}
                    <Text as="span" variant="bodyMd" tone="subdued">
                      {' '}/ {stats.freeMinutes}
                    </Text>
                  </Text>
                </BlockStack>
              </Card>
            </Box>

            <Box width="25%">
              <Card>
                <BlockStack gap="200">
                  <Text as="h2" variant="headingMd">
                    Status
                  </Text>
                  <div style={{ paddingTop: '8px' }}>
                    <Badge tone={shop.isActive ? 'success' : 'attention'}>
                      {shop.isActive ? 'Active' : 'Paused'}
                    </Badge>
                  </div>
                </BlockStack>
              </Card>
            </Box>
          </InlineStack>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <InlineStack align="space-between">
                <Text as="h2" variant="headingLg">
                  Recent Calls
                </Text>
                <Button url="/app/calls">View All</Button>
              </InlineStack>

              {recentCalls.length === 0 ? (
                <Box paddingBlock="800">
                  <BlockStack gap="200" inlineAlign="center">
                    <Text as="p" tone="subdued" alignment="center">
                      No calls yet
                    </Text>
                    <Text as="p" variant="bodySm" tone="subdued" alignment="center">
                      Your recent calls will appear here
                    </Text>
                  </BlockStack>
                </Box>
              ) : (
                <BlockStack gap="300">
                  {recentCalls.map((call) => (
                    <Card key={call.id}>
                      <InlineStack align="space-between" blockAlign="center">
                        <BlockStack gap="100">
                          <Text as="p" variant="bodyMd" fontWeight="semibold">
                            {call.fromNumber}
                          </Text>
                          <Text as="p" variant="bodySm" tone="subdued">
                            {new Date(call.startedAt).toLocaleString()} • {Math.floor(call.durationSeconds / 60)}m {call.durationSeconds % 60}s
                          </Text>
                        </BlockStack>
                        <InlineStack gap="200">
                          <Badge tone={call.status === 'completed' ? 'success' : 'info'}>
                            {call.status}
                          </Badge>
                          <Button url={`/app/calls/${call.id}`}>View</Button>
                        </InlineStack>
                      </InlineStack>
                    </Card>
                  ))}
                </BlockStack>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>

        {shop.phoneNumber && (
          <Layout.Section>
            <Card>
              <BlockStack gap="200">
                <Text as="h2" variant="headingMd">
                  Your Tevlo Phone Number
                </Text>
                <Text as="p" variant="headingLg" fontWeight="semibold">
                  {shop.phoneNumber}
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  Share this number with your customers for AI-powered support
                </Text>
              </BlockStack>
            </Card>
          </Layout.Section>
        )}
      </Layout>
    </Page>
  );
}
