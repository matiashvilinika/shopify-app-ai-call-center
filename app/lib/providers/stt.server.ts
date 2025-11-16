/**
 * Speech-to-Text Provider Abstraction
 * Default implementation: Deepgram
 */

import { createClient, LiveTranscriptionEvents } from '@deepgram/sdk';
import type { Readable } from 'stream';

export interface STTProvider {
  createLiveTranscription(config: STTConfig): Promise<STTConnection>;
  close(): Promise<void>;
}

export interface STTConfig {
  language?: string;
  model?: string;
  interimResults?: boolean;
  onTranscript: (text: string, isFinal: boolean) => void;
  onError?: (error: Error) => void;
}

export interface STTConnection {
  send(audioChunk: Buffer): void;
  close(): void;
}

class DeepgramSTTProvider implements STTProvider {
  private client: ReturnType<typeof createClient>;

  constructor(apiKey: string) {
    this.client = createClient(apiKey);
  }

  async createLiveTranscription(config: STTConfig): Promise<STTConnection> {
    const connection = this.client.listen.live({
      model: config.model || 'nova-2',
      language: config.language || 'en-US',
      smart_format: true,
      interim_results: config.interimResults ?? true,
      utterance_end_ms: 1000,
      vad_events: true,
    });

    connection.on(LiveTranscriptionEvents.Open, () => {
      console.log('[Deepgram] Connection opened');
    });

    connection.on(LiveTranscriptionEvents.Transcript, (data) => {
      const transcript = data.channel?.alternatives?.[0]?.transcript;
      const isFinal = data.is_final ?? false;
      
      if (transcript && transcript.trim().length > 0) {
        config.onTranscript(transcript, isFinal);
      }
    });

    connection.on(LiveTranscriptionEvents.Error, (error) => {
      console.error('[Deepgram] Error:', error);
      config.onError?.(new Error(String(error)));
    });

    connection.on(LiveTranscriptionEvents.Close, () => {
      console.log('[Deepgram] Connection closed');
    });

    return {
      send: (audioChunk: Buffer) => {
        if (connection.getReadyState() === 1) {
          connection.send(audioChunk);
        }
      },
      close: () => {
        connection.finish();
      },
    };
  }

  async close(): Promise<void> {
    // Cleanup if needed
  }
}

// Factory function
export function createSTTProvider(apiKey: string): STTProvider {
  return new DeepgramSTTProvider(apiKey);
}

