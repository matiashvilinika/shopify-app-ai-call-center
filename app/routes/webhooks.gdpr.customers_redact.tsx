/**
 * GDPR Webhook: customers/redact
 */

import { json, type ActionFunctionArgs } from 'react-router';
import { handleCustomersRedact } from '../lib/webhooks.server';

export async function action({ request }: ActionFunctionArgs) {
  const payload = await request.json();
  await handleCustomersRedact(payload);
  return json({ success: true });
}

