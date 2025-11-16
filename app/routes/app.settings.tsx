/**
 * Tevlo Settings Page
 */

import { json, type LoaderFunctionArgs, type ActionFunctionArgs } from 'react-router';
import { useLoaderData, useSubmit, Form } from 'react-router';
import { useState, useCallback } from 'react';
import {
  Page,
  Layout,
  Card,
  FormLayout,
  TextField,
  Button,
  BlockStack,
  InlineStack,
  Text,
  Banner,
  Checkbox,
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

  return json({
    settings: {
      phoneNumber: shop.phoneNumber || '',
      forwardingNumber: shop.forwardingNumber || '',
      isActive: shop.isActive,
      faqTexts: shop.faqTexts || {},
      businessHours: shop.businessHours || {},
    },
  });
}

export async function action({ request }: ActionFunctionArgs) {
  const { session } = await authenticate.admin(request);
  
  const formData = await request.formData();
  const forwardingNumber = formData.get('forwardingNumber') as string;
  const isActive = formData.get('isActive') === 'true';
  const shippingPolicy = formData.get('shippingPolicy') as string;
  const returnPolicy = formData.get('returnPolicy') as string;

  // Find shop
  const shop = await prisma.shop.findUnique({
    where: { shopDomain: session.shop },
  });

  if (!shop) {
    return json({ error: 'Shop not found' }, { status: 404 });
  }

  // Build FAQ texts
  const faqTexts: Record<string, string> = {};
  if (shippingPolicy) faqTexts.shipping = shippingPolicy;
  if (returnPolicy) faqTexts.returns = returnPolicy;

  // Update shop
  await prisma.shop.update({
    where: { id: shop.id },
    data: {
      forwardingNumber: forwardingNumber || null,
      isActive,
      faqTexts: Object.keys(faqTexts).length > 0 ? faqTexts : null,
    },
  });

  return json({ success: true });
}

export default function SettingsPage() {
  const { settings } = useLoaderData<typeof loader>();
  const submit = useSubmit();

  const [forwardingNumber, setForwardingNumber] = useState(settings.forwardingNumber);
  const [isActive, setIsActive] = useState(settings.isActive);
  const [shippingPolicy, setShippingPolicy] = useState(
    (settings.faqTexts as any)?.shipping || ''
  );
  const [returnPolicy, setReturnPolicy] = useState(
    (settings.faqTexts as any)?.returns || ''
  );
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = useCallback(() => {
    setIsSaving(true);
    
    const formData = new FormData();
    formData.append('forwardingNumber', forwardingNumber);
    formData.append('isActive', String(isActive));
    formData.append('shippingPolicy', shippingPolicy);
    formData.append('returnPolicy', returnPolicy);

    submit(formData, { method: 'post' });
    
    setTimeout(() => setIsSaving(false), 1000);
  }, [forwardingNumber, isActive, shippingPolicy, returnPolicy, submit]);

  return (
    <Page
      title="Settings"
      subtitle="Configure your Tevlo AI assistant"
      backAction={{ url: '/app' }}
      primaryAction={{
        content: 'Save',
        onAction: handleSubmit,
        loading: isSaving,
      }}
    >
      <Layout>
        {!settings.phoneNumber && (
          <Layout.Section>
            <Banner title="Phone number needed" tone="warning">
              <p>
                To get started with Tevlo, you'll need a Twilio phone number. Contact support at{' '}
                <strong>support@tevlo.ai</strong> to get your number configured.
              </p>
            </Banner>
          </Layout.Section>
        )}

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingMd">
                Phone Configuration
              </Text>

              <FormLayout>
                <TextField
                  label="Your Tevlo Phone Number"
                  value={settings.phoneNumber}
                  disabled
                  helpText="This is your dedicated phone number for customer calls"
                  autoComplete="off"
                />

                <TextField
                  label="Forwarding Number (Optional)"
                  value={forwardingNumber}
                  onChange={setForwardingNumber}
                  placeholder="+1234567890"
                  helpText="Number to forward calls to when a human is requested"
                  autoComplete="tel"
                />

                <Checkbox
                  label="AI Assistant Active"
                  checked={isActive}
                  onChange={setIsActive}
                  helpText="Toggle to enable or pause the AI assistant"
                />
              </FormLayout>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingMd">
                FAQ & Policies
              </Text>
              <Text as="p" variant="bodySm" tone="subdued">
                Configure responses for common questions. The AI will use these to answer customer inquiries.
              </Text>

              <FormLayout>
                <TextField
                  label="Shipping Policy"
                  value={shippingPolicy}
                  onChange={setShippingPolicy}
                  multiline={4}
                  placeholder="e.g., We offer free shipping on orders over $50. Standard shipping takes 3-5 business days."
                  helpText="How the AI should explain your shipping policy"
                  autoComplete="off"
                />

                <TextField
                  label="Return Policy"
                  value={returnPolicy}
                  onChange={setReturnPolicy}
                  multiline={4}
                  placeholder="e.g., We accept returns within 30 days of purchase. Items must be unused and in original packaging."
                  helpText="How the AI should explain your return policy"
                  autoComplete="off"
                />
              </FormLayout>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <Text as="h2" variant="headingMd">
                AI Voice Settings
              </Text>

              <Banner tone="info">
                <p>
                  Advanced voice customization (voice selection, speed, tone) is coming soon.
                  Currently using the default professional voice.
                </p>
              </Banner>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

