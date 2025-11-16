/**
 * Tevlo Calls List Page
 */

import { json, type LoaderFunctionArgs } from 'react-router';
import { useLoaderData, useNavigate } from 'react-router';
import {
  Page,
  Card,
  IndexTable,
  Badge,
  Text,
  EmptyState,
} from '@shopify/polaris';
import { authenticate } from '../shopify.server';
import prisma from '../db.server';

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);

  // Find shop
  const shop = await prisma.shop.findUnique({
    where: { shopDomain: session.shop },
  });

  if (!shop) {
    return json({ calls: [] });
  }

  // Fetch calls
  const calls = await prisma.call.findMany({
    where: { shopId: shop.id },
    orderBy: { startedAt: 'desc' },
    take: 100,
  });

  return json({
    calls: calls.map(call => ({
      id: call.id,
      fromNumber: call.fromNumber,
      status: call.status,
      startedAt: call.startedAt,
      durationSeconds: call.durationSeconds,
      wasHandedOff: call.wasHandedOff,
      sentiment: call.sentiment,
    })),
  });
}

export default function CallsPage() {
  const { calls } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  const resourceName = {
    singular: 'call',
    plural: 'calls',
  };

  const rowMarkup = calls.map((call, index) => (
    <IndexTable.Row
      id={call.id}
      key={call.id}
      position={index}
      onClick={() => navigate(`/app/calls/${call.id}`)}
    >
      <IndexTable.Cell>
        <Text as="span" variant="bodyMd" fontWeight="semibold">
          {call.fromNumber}
        </Text>
      </IndexTable.Cell>
      <IndexTable.Cell>
        {new Date(call.startedAt).toLocaleString()}
      </IndexTable.Cell>
      <IndexTable.Cell>
        {Math.floor(call.durationSeconds / 60)}m {call.durationSeconds % 60}s
      </IndexTable.Cell>
      <IndexTable.Cell>
        <Badge tone={
          call.status === 'completed' ? 'success' :
          call.status === 'in-progress' ? 'info' :
          call.status === 'failed' ? 'critical' : 'attention'
        }>
          {call.status}
        </Badge>
      </IndexTable.Cell>
      <IndexTable.Cell>
        {call.sentiment && (
          <Badge tone={
            call.sentiment === 'positive' ? 'success' :
            call.sentiment === 'negative' ? 'critical' : 'attention'
          }>
            {call.sentiment}
          </Badge>
        )}
      </IndexTable.Cell>
      <IndexTable.Cell>
        {call.wasHandedOff && <Badge tone="attention">Handed Off</Badge>}
      </IndexTable.Cell>
    </IndexTable.Row>
  ));

  return (
    <Page
      title="Call History"
      subtitle="View all customer calls handled by Tevlo AI"
      backAction={{ url: '/app' }}
    >
      <Card padding="0">
        {calls.length === 0 ? (
          <EmptyState
            heading="No calls yet"
            image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
          >
            <p>Your call history will appear here once customers start calling.</p>
          </EmptyState>
        ) : (
          <IndexTable
            resourceName={resourceName}
            itemCount={calls.length}
            selectable={false}
            headings={[
              { title: 'From Number' },
              { title: 'Date & Time' },
              { title: 'Duration' },
              { title: 'Status' },
              { title: 'Sentiment' },
              { title: 'Handoff' },
            ]}
          >
            {rowMarkup}
          </IndexTable>
        )}
      </Card>
    </Page>
  );
}

