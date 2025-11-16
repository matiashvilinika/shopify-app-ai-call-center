/**
 * LLM Provider Abstraction
 * Default implementation: Anthropic Claude 3.5 Sonnet
 */

import Anthropic from '@anthropic-ai/sdk';

export interface LLMProvider {
  generateResponse(request: LLMRequest): Promise<LLMResponse>;
  close(): Promise<void>;
}

export interface LLMRequest {
  systemPrompt: string;
  messages: LLMMessage[];
  tools?: LLMTool[];
  maxTokens?: number;
  temperature?: number;
}

export interface LLMMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface LLMTool {
  name: string;
  description: string;
  input_schema: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
}

export interface LLMResponse {
  text?: string;
  toolCalls?: ToolCall[];
  stopReason: 'end_turn' | 'tool_use' | 'max_tokens';
}

export interface ToolCall {
  id: string;
  name: string;
  input: Record<string, any>;
}

class ClaudeLLMProvider implements LLMProvider {
  private client: Anthropic;
  private model: string;

  constructor(apiKey: string, model: string = 'claude-3-5-sonnet-20241022') {
    this.client = new Anthropic({ apiKey });
    this.model = model;
  }

  async generateResponse(request: LLMRequest): Promise<LLMResponse> {
    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: request.maxTokens || 1024,
        temperature: request.temperature ?? 0.7,
        system: request.systemPrompt,
        messages: request.messages.map(msg => ({
          role: msg.role,
          content: msg.content,
        })),
        tools: request.tools?.map(tool => ({
          name: tool.name,
          description: tool.description,
          input_schema: tool.input_schema,
        })),
      });

      // Parse response
      const result: LLMResponse = {
        stopReason: response.stop_reason as any,
      };

      // Extract text and tool calls
      const textBlocks = response.content.filter((block: any) => block.type === 'text');
      if (textBlocks.length > 0) {
        result.text = textBlocks.map((block: any) => block.text).join('\n');
      }

      const toolBlocks = response.content.filter((block: any) => block.type === 'tool_use');
      if (toolBlocks.length > 0) {
        result.toolCalls = toolBlocks.map((block: any) => ({
          id: block.id,
          name: block.name,
          input: block.input,
        }));
      }

      return result;
    } catch (error) {
      console.error('[Claude] LLM error:', error);
      throw error;
    }
  }

  async close(): Promise<void> {
    // Cleanup if needed
  }
}

// Factory function
export function createLLMProvider(apiKey: string, model?: string): LLMProvider {
  return new ClaudeLLMProvider(apiKey, model);
}

