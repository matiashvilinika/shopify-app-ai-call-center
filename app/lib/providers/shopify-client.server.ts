/**
 * Shopify GraphQL Client Abstraction
 * Provides clean methods for all Shopify operations needed by Tevlo
 */

import type { Shop } from '@prisma/client';

export interface ShopifyClient {
  findCustomerByPhone(phone: string): Promise<ShopifyCustomer | null>;
  findCustomerByEmail(email: string): Promise<ShopifyCustomer | null>;
  getOrdersForCustomer(customerId: string, limit?: number): Promise<ShopifyOrder[]>;
  getOrderByNumber(orderNumber: string): Promise<ShopifyOrder | null>;
  getOrderStatus(orderId: string): Promise<ShopifyOrderStatus | null>;
  addOrderNote(orderId: string, note: string): Promise<boolean>;
}

export interface ShopifyCustomer {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  ordersCount: number;
}

export interface ShopifyOrder {
  id: string;
  name: string; // e.g., "#1234"
  createdAt: string;
  displayFulfillmentStatus: string;
  displayFinancialStatus: string;
  totalPrice: string;
  currencyCode: string;
  trackingNumbers?: string[];
  trackingUrls?: string[];
}

export interface ShopifyOrderStatus {
  id: string;
  name: string;
  fulfillmentStatus: string;
  financialStatus: string;
  trackingInfo?: {
    number: string;
    url?: string;
    company?: string;
  }[];
}

class ShopifyGraphQLClient implements ShopifyClient {
  constructor(
    private shop: Shop,
    private accessToken: string,
  ) {}

  private async query<T>(query: string, variables?: Record<string, any>): Promise<T> {
    const response = await fetch(`https://${this.shop.shopDomain}/admin/api/2025-01/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': this.accessToken,
      },
      body: JSON.stringify({ query, variables }),
    });

    if (!response.ok) {
      throw new Error(`Shopify API error: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    
    if (result.errors) {
      throw new Error(`GraphQL errors: ${JSON.stringify(result.errors)}`);
    }

    return result.data as T;
  }

  async findCustomerByPhone(phone: string): Promise<ShopifyCustomer | null> {
    const cleanPhone = phone.replace(/[^\d+]/g, '');
    
    const query = `
      query findCustomerByPhone($query: String!) {
        customers(first: 1, query: $query) {
          edges {
            node {
              id
              firstName
              lastName
              email
              phone
              numberOfOrders
            }
          }
        }
      }
    `;

    const data = await this.query<any>(query, { query: `phone:${cleanPhone}` });
    const customer = data.customers?.edges?.[0]?.node;

    if (!customer) return null;

    return {
      id: customer.id,
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.email,
      phone: customer.phone,
      ordersCount: customer.numberOfOrders || 0,
    };
  }

  async findCustomerByEmail(email: string): Promise<ShopifyCustomer | null> {
    const query = `
      query findCustomerByEmail($query: String!) {
        customers(first: 1, query: $query) {
          edges {
            node {
              id
              firstName
              lastName
              email
              phone
              numberOfOrders
            }
          }
        }
      }
    `;

    const data = await this.query<any>(query, { query: `email:${email}` });
    const customer = data.customers?.edges?.[0]?.node;

    if (!customer) return null;

    return {
      id: customer.id,
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.email,
      phone: customer.phone,
      ordersCount: customer.numberOfOrders || 0,
    };
  }

  async getOrdersForCustomer(customerId: string, limit: number = 5): Promise<ShopifyOrder[]> {
    const query = `
      query getCustomerOrders($customerId: ID!, $first: Int!) {
        customer(id: $customerId) {
          orders(first: $first, sortKey: CREATED_AT, reverse: true) {
            edges {
              node {
                id
                name
                createdAt
                displayFulfillmentStatus
                displayFinancialStatus
                totalPriceSet {
                  shopMoney {
                    amount
                    currencyCode
                  }
                }
                fulfillments {
                  trackingInfo {
                    number
                    url
                  }
                }
              }
            }
          }
        }
      }
    `;

    const data = await this.query<any>(query, { customerId, first: limit });
    const orders = data.customer?.orders?.edges || [];

    return orders.map((edge: any) => ({
      id: edge.node.id,
      name: edge.node.name,
      createdAt: edge.node.createdAt,
      displayFulfillmentStatus: edge.node.displayFulfillmentStatus,
      displayFinancialStatus: edge.node.displayFinancialStatus,
      totalPrice: edge.node.totalPriceSet?.shopMoney?.amount || '0',
      currencyCode: edge.node.totalPriceSet?.shopMoney?.currencyCode || 'USD',
      trackingNumbers: edge.node.fulfillments?.flatMap((f: any) => 
        f.trackingInfo?.map((t: any) => t.number).filter(Boolean) || []
      ),
      trackingUrls: edge.node.fulfillments?.flatMap((f: any) => 
        f.trackingInfo?.map((t: any) => t.url).filter(Boolean) || []
      ),
    }));
  }

  async getOrderByNumber(orderNumber: string): Promise<ShopifyOrder | null> {
    const cleanNumber = orderNumber.replace(/^#/, '');
    
    const query = `
      query getOrderByNumber($query: String!) {
        orders(first: 1, query: $query) {
          edges {
            node {
              id
              name
              createdAt
              displayFulfillmentStatus
              displayFinancialStatus
              totalPriceSet {
                shopMoney {
                  amount
                  currencyCode
                }
              }
              fulfillments {
                trackingInfo {
                  number
                  url
                }
              }
            }
          }
        }
      }
    `;

    const data = await this.query<any>(query, { query: `name:${cleanNumber}` });
    const order = data.orders?.edges?.[0]?.node;

    if (!order) return null;

    return {
      id: order.id,
      name: order.name,
      createdAt: order.createdAt,
      displayFulfillmentStatus: order.displayFulfillmentStatus,
      displayFinancialStatus: order.displayFinancialStatus,
      totalPrice: order.totalPriceSet?.shopMoney?.amount || '0',
      currencyCode: order.totalPriceSet?.shopMoney?.currencyCode || 'USD',
      trackingNumbers: order.fulfillments?.flatMap((f: any) => 
        f.trackingInfo?.map((t: any) => t.number).filter(Boolean) || []
      ),
      trackingUrls: order.fulfillments?.flatMap((f: any) => 
        f.trackingInfo?.map((t: any) => t.url).filter(Boolean) || []
      ),
    };
  }

  async getOrderStatus(orderId: string): Promise<ShopifyOrderStatus | null> {
    const query = `
      query getOrderStatus($orderId: ID!) {
        order(id: $orderId) {
          id
          name
          displayFulfillmentStatus
          displayFinancialStatus
          fulfillments {
            trackingInfo {
              number
              url
              company
            }
          }
        }
      }
    `;

    const data = await this.query<any>(query, { orderId });
    const order = data.order;

    if (!order) return null;

    return {
      id: order.id,
      name: order.name,
      fulfillmentStatus: order.displayFulfillmentStatus,
      financialStatus: order.displayFinancialStatus,
      trackingInfo: order.fulfillments?.flatMap((f: any) =>
        f.trackingInfo?.map((t: any) => ({
          number: t.number,
          url: t.url,
          company: t.company,
        })).filter(Boolean) || []
      ),
    };
  }

  async addOrderNote(orderId: string, note: string): Promise<boolean> {
    const mutation = `
      mutation addOrderNote($input: OrderInput!) {
        orderUpdate(input: $input) {
          order {
            id
            note
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    try {
      const data = await this.query<any>(mutation, {
        input: {
          id: orderId,
          note,
        },
      });

      const errors = data.orderUpdate?.userErrors || [];
      if (errors.length > 0) {
        console.error('[Shopify] Order note error:', errors);
        return false;
      }

      return true;
    } catch (error) {
      console.error('[Shopify] Failed to add order note:', error);
      return false;
    }
  }
}

// Factory function
export function createShopifyClient(shop: Shop, accessToken: string): ShopifyClient {
  return new ShopifyGraphQLClient(shop, accessToken);
}

