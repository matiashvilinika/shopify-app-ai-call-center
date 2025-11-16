/**
 * Claude Tool Definitions for Tevlo Agent
 */

import type { LLMTool } from '../providers/llm.server';

export const TEVLO_TOOLS: LLMTool[] = [
  {
    name: 'find_customer_by_phone',
    description: 'Find a customer in Shopify by their phone number. Use this to identify who is calling.',
    input_schema: {
      type: 'object',
      properties: {
        phone: {
          type: 'string',
          description: 'The phone number to search for (with or without formatting)',
        },
      },
      required: ['phone'],
    },
  },
  {
    name: 'get_customer_orders',
    description: 'Get recent orders for a specific customer. Requires customer ID from find_customer_by_phone.',
    input_schema: {
      type: 'object',
      properties: {
        customer_id: {
          type: 'string',
          description: 'The Shopify customer ID (starts with gid://)',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of orders to return (default 5)',
        },
      },
      required: ['customer_id'],
    },
  },
  {
    name: 'get_order_by_number',
    description: 'Look up an order by its order number (e.g., #1234). Use when customer provides order number.',
    input_schema: {
      type: 'object',
      properties: {
        order_number: {
          type: 'string',
          description: 'The order number (with or without # symbol)',
        },
      },
      required: ['order_number'],
    },
  },
  {
    name: 'get_order_status',
    description: 'Get detailed status and tracking information for a specific order. Requires order ID.',
    input_schema: {
      type: 'object',
      properties: {
        order_id: {
          type: 'string',
          description: 'The Shopify order ID (starts with gid://)',
        },
      },
      required: ['order_id'],
    },
  },
  {
    name: 'add_order_note',
    description: 'Add a note to an order to log this call interaction. Use after helping with an order.',
    input_schema: {
      type: 'object',
      properties: {
        order_id: {
          type: 'string',
          description: 'The Shopify order ID (starts with gid://)',
        },
        note: {
          type: 'string',
          description: 'The note to add (describe the call briefly)',
        },
      },
      required: ['order_id', 'note'],
    },
  },
  {
    name: 'transfer_to_human',
    description: 'Transfer the call to a human team member. Use when customer requests human help or issue cannot be resolved.',
    input_schema: {
      type: 'object',
      properties: {
        reason: {
          type: 'string',
          description: 'Brief reason for the transfer',
        },
      },
      required: ['reason'],
    },
  },
];

