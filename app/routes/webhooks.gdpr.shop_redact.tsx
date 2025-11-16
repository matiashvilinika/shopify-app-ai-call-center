/**
 * GDPR Webhook: shop/redact
 */

import { json, type ActionFunctionArgs } from 'react-router';
import { handleShopRedact } from '../lib/webhooks.server';

export async function action({ request }: ActionFunctionArgs) {
  const payload = await request.json();
  await handleShopRedact(payload);
  return json({ success: true });
}

