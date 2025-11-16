/**
 * Tevlo Call Detail Page
 */

import { json, type LoaderFunctionArgs } from 'react-router';
import { useLoaderData } from 'react-router';
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  Badge,
  Divider,
  Box,
  InlineStack,
} from '@shopify/polaris';
import { authenticate } from '../shopify.server';
import prisma from '../db.server';

export async function loader({ request, params }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);
  const { callId } = params;

  if (!callId) {
    throw new Response('Call ID required', { status: 400 });
  }

  // Find shop
  const shop = await prisma.shop.findUnique({
    where: { shopDomain: session.shop },
  });

  if (!shop) {
    throw new Response('Shop not found', { status: 404 });
  }

  // Fetch call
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
    throw new Response('Call not found', { status: 404 });
  }

  return json({ call });
}

export default function CallDetailPage() {
  const { call } = useLoaderData<typeof loader>();

  return (
    <Page
      title={`Call from ${call.fromNumber}`}
      subtitle={`Started ${new Date(call.startedAt).toLocaleString()}`}
      backAction={{ url: '/app/calls' }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingMd">
                Call Information
              </Text>

              <InlineStack gap="400">
                <Box>
                  <BlockStack gap="100">
                    <Text as="p" variant="bodySm" tone="subdued">
                      Status
                    </Text>
                    <Badge tone={
                      call.status === 'completed' ? 'success' :
                      call.status === 'in-progress' ? 'info' :
                      call.status === 'failed' ? 'critical' : 'attention'
                    }>
                      {call.status}
                    </Badge>
                  </BlockStack>
                </Box>

                <Box>
                  <BlockStack gap="100">
                    <Text as="p" variant="bodySm" tone="subdued">
                      Duration
                    </Text>
                    <Text as="p" variant="bodyMd" fontWeight="semibold">
                      {Math.floor(call.durationSeconds / 60)}m {call.durationSeconds % 60}s
                    </Text>
                  </BlockStack>
                </Box>

                {call.sentiment && (
                  <Box>
                    <BlockStack gap="100">
                      <Text as="p" variant="bodySm" tone="subdued">
                        Sentiment
                      </Text>
                      <Badge tone={
                        call.sentiment === 'positive' ? 'success' :
                        call.sentiment === 'negative' ? 'critical' : 'attention'
                      }>
                        {call.sentiment}
                      </Badge>
                    </BlockStack>
                  </Box>
                )}

                {call.wasHandedOff && (
                  <Box>
                    <BlockStack gap="100">
                      <Text as="p" variant="bodySm" tone="subdued">
                        Handed Off
                      </Text>
                      <Badge tone="attention">Yes</Badge>
                    </BlockStack>
                  </Box>
                )}
              </InlineStack>

              {call.customerName && (
                <>
                  <Divider />
                  <BlockStack gap="100">
                    <Text as="p" variant="bodySm" tone="subdued">
                      Customer
                    </Text>
                    <Text as="p" variant="bodyMd" fontWeight="semibold">
                      {call.customerName}
                    </Text>
                  </BlockStack>
                </>
              )}

              {call.summary && (
                <>
                  <Divider />
                  <BlockStack gap="100">
                    <Text as="p" variant="bodySm" tone="subdued">
                      Summary
                    </Text>
                    <Text as="p" variant="bodyMd">
                      {call.summary}
                    </Text>
                  </BlockStack>
                </>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingMd">
                Conversation Transcript
              </Text>

              {call.turns.length === 0 ? (
                <Box paddingBlock="400">
                  <Text as="p" tone="subdued" alignment="center">
                    No conversation data available
                  </Text>
                </Box>
              ) : (
                <BlockStack gap="300">
                  {call.turns.map((turn) => (
                    <Box
                      key={turn.id}
                      padding="300"
                      background={turn.speaker === 'ai' ? 'bg-surface-secondary' : 'bg-surface'}
                      borderRadius="200"
                    >
                      <BlockStack gap="200">
                        <InlineStack align="space-between">
                          <Badge tone={turn.speaker === 'ai' ? 'info' : 'success'}>
                            {turn.speaker === 'ai' ? 'AI Assistant' : 'Customer'}
                          </Badge>
                          <Text as="p" variant="bodySm" tone="subdued">
                            {new Date(turn.timestamp).toLocaleTimeString()}
                          </Text>
                        </InlineStack>
                        <Text as="p" variant="bodyMd">
                          {turn.text}
                        </Text>
                        {turn.toolsCalled && Array.isArray(turn.toolsCalled) && turn.toolsCalled.length > 0 && (
                          <Box paddingBlockStart="200">
                            <Text as="p" variant="bodySm" tone="subdued">
                              Tools used: {(turn.toolsCalled as string[]).join(', ')}
                            </Text>
                          </Box>
                        )}
                      </BlockStack>
                    </Box>
                  ))}
                </BlockStack>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

