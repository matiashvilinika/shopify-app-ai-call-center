/**
 * GDPR Webhook: customers/data_request
 */

import { json, type ActionFunctionArgs } from 'react-router';
import { handleCustomersDataRequest } from '../lib/webhooks.server';

export async function action({ request }: ActionFunctionArgs) {
  const payload = await request.json();
  const data = await handleCustomersDataRequest(payload);
  return json(data);
}

