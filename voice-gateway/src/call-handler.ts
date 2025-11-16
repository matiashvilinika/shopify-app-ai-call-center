/**
 * Call Handler
 * Orchestrates STT, TTS, LLM, and Shopify for a single call
 */

import type { STTProvider, STTConnection } from '../../app/lib/providers/stt.server';
import type { TTSProvider } from '../../app/lib/providers/tts.server';
import type { Shop } from '@prisma/client';
import { TevloAgent } from '../../app/lib/agent/agent.server';
import { createLLMProvider } from '../../app/lib/providers/llm.server';
import { createShopifyClient } from '../../app/lib/providers/shopify-client.server';
import { Readable } from 'stream';
import { PrismaClient } from '@prisma/client';

export interface CallHandlerConfig {
  callSid: string;
  shop: Shop;
  fromNumber: string;
  sttProvider: STTProvider;
  ttsProvider: TTSProvider;
  anthropicApiKey: string;
  prisma: PrismaClient;
  onAudioOutput: (audioStream: Readable) => void;
  onTransferRequest?: (reason: string) => void;
}

export class CallHandler {
  private callSid: string;
  private shop: Shop;
  private sttConnection?: STTConnection;
  private agent: TevloAgent;
  private prisma: PrismaClient;
  private callDbId?: string;
  private onAudioOutput: (audioStream: Readable) => void;
  private onTransferRequest?: (reason: string) => void;
  private isSpeaking = false;
  private currentTranscript = '';
  
  constructor(config: CallHandlerConfig) {
    this.callSid = config.callSid;
    this.shop = config.shop;
    this.onAudioOutput = config.onAudioOutput;
    this.onTransferRequest = config.onTransferRequest;
    this.prisma = config.prisma;

    // Create agent
    const llmProvider = createLLMProvider(config.anthropicApiKey);
    const shopifyClient = createShopifyClient(config.shop, config.shop.accessToken);

    this.agent = new TevloAgent({
      llmProvider,
      shopifyClient,
      shopConfig: {
        storeName: config.shop.shopDomain,
        faqTexts: config.shop.faqTexts as any,
        businessHours: config.shop.businessHours as any,
      },
      onToolCall: async (toolName, args, result) => {
        console.log(`[Call ${this.callSid}] Tool called: ${toolName}`, args);
        // Log tool usage to database
        // Could be added to call_turns table
      },
    });
  }

  /**
   * Initialize the call and create DB record
   */
  async initialize(): Promise<void> {
    // Create call record in database
    const call = await this.prisma.call.create({
      data: {
        shopId: this.shop.id,
        twilioCallSid: this.callSid,
        fromNumber: this.fromNumber,
        toNumber: this.shop.phoneNumber || '',
        status: 'in-progress',
        startedAt: new Date(),
      },
    });

    this.callDbId = call.id;
    console.log(`[Call ${this.callSid}] Database record created: ${this.callDbId}`);
  }

  /**
   * Start listening to caller audio
   */
  async startListening(sttProvider: STTProvider): Promise<void> {
    this.sttConnection = await sttProvider.createLiveTranscription({
      language: 'en-US',
      interimResults: true,
      onTranscript: async (text, isFinal) => {
        console.log(`[Call ${this.callSid}] Transcript (final=${isFinal}): ${text}`);
        
        if (isFinal) {
          // Stop AI speaking if user starts talking (barge-in)
          if (this.isSpeaking) {
            console.log(`[Call ${this.callSid}] Barge-in detected, stopping AI`);
            this.isSpeaking = false;
            // In production, you'd interrupt the TTS stream here
          }

          // Process the utterance
          await this.handleUserUtterance(text);
        } else {
          // Track interim transcript for barge-in detection
          this.currentTranscript = text;
        }
      },
      onError: (error) => {
        console.error(`[Call ${this.callSid}] STT error:`, error);
      },
    });
  }

  /**
   * Send audio chunk to STT
   */
  sendAudio(audioChunk: Buffer): void {
    this.sttConnection?.send(audioChunk);
  }

  /**
   * Handle a complete user utterance
   */
  private async handleUserUtterance(text: string): Promise<void> {
    try {
      // Save to database
      if (this.callDbId) {
        await this.prisma.callTurn.create({
          data: {
            callId: this.callDbId,
            speaker: 'caller',
            text,
            timestamp: new Date(),
          },
        });
      }

      // Get AI response
      const response = await this.agent.processUtterance(text);

      console.log(`[Call ${this.callSid}] AI response: ${response.text}`);

      // Check for transfer request
      if (response.shouldTransfer) {
        this.onTransferRequest?.(response.text);
        return;
      }

      // Save AI response to database
      if (this.callDbId) {
        await this.prisma.callTurn.create({
          data: {
            callId: this.callDbId,
            speaker: 'ai',
            text: response.text,
            timestamp: new Date(),
            toolsCalled: response.toolsUsed ? response.toolsUsed : undefined,
          },
        });
      }

      // Synthesize and stream audio response
      await this.speakResponse(response.text);
    } catch (error) {
      console.error(`[Call ${this.callSid}] Error handling utterance:`, error);
      await this.speakResponse("I'm sorry, I encountered an error. Could you please repeat that?");
    }
  }

  /**
   * Synthesize and stream AI response audio
   */
  private async speakResponse(text: string): Promise<void> {
    this.isSpeaking = true;

    try {
      // Get TTS audio stream
      // Note: In production, you'd use this.ttsProvider
      // For now, we'll just log
      console.log(`[Call ${this.callSid}] Speaking: ${text}`);
      
      // In production implementation:
      // const audioStream = await this.ttsProvider.synthesizeSpeech(text, this.shop.aiVoiceId);
      // this.onAudioOutput(audioStream);
      
      // Simulate speaking delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      this.isSpeaking = false;
    } catch (error) {
      console.error(`[Call ${this.callSid}] TTS error:`, error);
      this.isSpeaking = false;
    }
  }

  /**
   * Send greeting when call starts
   */
  async sendGreeting(): Promise<void> {
    const greeting = "Hello! Thanks for calling. How can I help you today?";
    await this.speakResponse(greeting);

    // Save greeting to database
    if (this.callDbId) {
      await this.prisma.callTurn.create({
        data: {
          callId: this.callDbId,
          speaker: 'ai',
          text: greeting,
          timestamp: new Date(),
        },
      });
    }
  }

  /**
   * End the call and cleanup
   */
  async end(): Promise<void> {
    console.log(`[Call ${this.callSid}] Ending call`);

    this.sttConnection?.close();

    // Update call record
    if (this.callDbId) {
      const call = await this.prisma.call.findUnique({
        where: { id: this.callDbId },
        include: { turns: true },
      });

      if (call) {
        const duration = Math.floor((Date.now() - call.startedAt.getTime()) / 1000);

        await this.prisma.call.update({
          where: { id: this.callDbId },
          data: {
            status: 'completed',
            endedAt: new Date(),
            durationSeconds: duration,
          },
        });

        // Update shop's minute usage
        const minutes = Math.ceil(duration / 60);
        await this.prisma.shop.update({
          where: { id: this.shop.id },
          data: {
            minutesUsedThisMonth: {
              increment: minutes,
            },
          },
        });
      }
    }
  }

  private fromNumber: string;

  // Add fromNumber to constructor
  constructor(config: CallHandlerConfig) {
    this.callSid = config.callSid;
    this.shop = config.shop;
    this.fromNumber = config.fromNumber;
    this.onAudioOutput = config.onAudioOutput;
    this.onTransferRequest = config.onTransferRequest;
    this.prisma = config.prisma;

    const llmProvider = createLLMProvider(config.anthropicApiKey);
    const shopifyClient = createShopifyClient(config.shop, config.shop.accessToken);

    this.agent = new TevloAgent({
      llmProvider,
      shopifyClient,
      shopConfig: {
        storeName: config.shop.shopDomain,
        faqTexts: config.shop.faqTexts as any,
        businessHours: config.shop.businessHours as any,
      },
      onToolCall: async (toolName, args, result) => {
        console.log(`[Call ${this.callSid}] Tool called: ${toolName}`, args);
      },
    });
  }
}

