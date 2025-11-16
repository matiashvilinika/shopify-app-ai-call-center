/**
 * Tevlo AI Agent
 * Orchestrates Claude with Shopify tools
 */

import type { LLMProvider, LLMMessage } from '../providers/llm.server';
import type { ShopifyClient } from '../providers/shopify-client.server';
import { TEVLO_TOOLS } from './tools';
import { getCustomizedSystemPrompt } from './system-prompt';

export interface AgentConfig {
  llmProvider: LLMProvider;
  shopifyClient: ShopifyClient;
  shopConfig: {
    storeName?: string;
    faqTexts?: Record<string, string>;
    businessHours?: Record<string, { open: string; close: string }>;
  };
  onToolCall?: (toolName: string, args: any, result: any) => void;
}

export interface AgentResponse {
  text: string;
  shouldTransfer?: boolean;
  toolsUsed?: string[];
}

export class TevloAgent {
  private llm: LLMProvider;
  private shopify: ShopifyClient;
  private systemPrompt: string;
  private conversationHistory: LLMMessage[] = [];
  private onToolCall?: (toolName: string, args: any, result: any) => void;

  constructor(config: AgentConfig) {
    this.llm = config.llmProvider;
    this.shopify = config.shopifyClient;
    this.systemPrompt = getCustomizedSystemPrompt(config.shopConfig);
    this.onToolCall = config.onToolCall;
  }

  /**
   * Process a user utterance and generate a response
   */
  async processUtterance(userText: string): Promise<AgentResponse> {
    // Add user message to history
    this.conversationHistory.push({
      role: 'user',
      content: userText,
    });

    const toolsUsed: string[] = [];
    let shouldTransfer = false;

    // Call LLM (may trigger tools)
    let llmResponse = await this.llm.generateResponse({
      systemPrompt: this.systemPrompt,
      messages: this.conversationHistory,
      tools: TEVLO_TOOLS,
      temperature: 0.7,
      maxTokens: 300, // Keep responses concise for phone calls
    });

    // Handle tool calls
    while (llmResponse.toolCalls && llmResponse.toolCalls.length > 0) {
      const toolResults: string[] = [];

      for (const toolCall of llmResponse.toolCalls) {
        const result = await this.executeTool(toolCall.name, toolCall.input);
        toolResults.push(`Tool: ${toolCall.name}\nResult: ${JSON.stringify(result, null, 2)}`);
        toolsUsed.push(toolCall.name);

        this.onToolCall?.(toolCall.name, toolCall.input, result);

        // Check if transfer was requested
        if (toolCall.name === 'transfer_to_human') {
          shouldTransfer = true;
        }
      }

      // Add assistant message with tool calls and tool results to history
      this.conversationHistory.push({
        role: 'assistant',
        content: `[Tool calls executed: ${toolResults.join(', ')}]`,
      });

      // Call LLM again with tool results
      llmResponse = await this.llm.generateResponse({
        systemPrompt: this.systemPrompt,
        messages: this.conversationHistory,
        tools: TEVLO_TOOLS,
        temperature: 0.7,
        maxTokens: 300,
      });
    }

    // Extract final text response
    const responseText = llmResponse.text || "I'm here to help. Could you please repeat that?";

    // Add assistant response to history
    this.conversationHistory.push({
      role: 'assistant',
      content: responseText,
    });

    return {
      text: responseText,
      shouldTransfer,
      toolsUsed: toolsUsed.length > 0 ? toolsUsed : undefined,
    };
  }

  /**
   * Execute a tool call
   */
  private async executeTool(toolName: string, args: any): Promise<any> {
    try {
      switch (toolName) {
        case 'find_customer_by_phone': {
          const customer = await this.shopify.findCustomerByPhone(args.phone);
          return customer || { error: 'Customer not found' };
        }

        case 'get_customer_orders': {
          const orders = await this.shopify.getOrdersForCustomer(
            args.customer_id,
            args.limit || 5
          );
          return orders;
        }

        case 'get_order_by_number': {
          const order = await this.shopify.getOrderByNumber(args.order_number);
          return order || { error: 'Order not found' };
        }

        case 'get_order_status': {
          const status = await this.shopify.getOrderStatus(args.order_id);
          return status || { error: 'Order not found' };
        }

        case 'add_order_note': {
          const success = await this.shopify.addOrderNote(args.order_id, args.note);
          return { success, note: args.note };
        }

        case 'transfer_to_human': {
          return { transfer_requested: true, reason: args.reason };
        }

        default:
          return { error: `Unknown tool: ${toolName}` };
      }
    } catch (error) {
      console.error(`[Agent] Tool execution error for ${toolName}:`, error);
      return { error: String(error) };
    }
  }

  /**
   * Get conversation history
   */
  getHistory(): LLMMessage[] {
    return [...this.conversationHistory];
  }

  /**
   * Clear conversation history
   */
  clearHistory(): void {
    this.conversationHistory = [];
  }
}

