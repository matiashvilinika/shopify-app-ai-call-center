/**
 * Text-to-Speech Provider Abstraction
 * Default implementation: ElevenLabs
 */

import { ElevenLabsClient, stream } from 'elevenlabs';
import type { Readable } from 'stream';

export interface TTSProvider {
  synthesizeSpeech(text: string, voiceId?: string): Promise<Readable>;
  close(): Promise<void>;
}

export interface TTSConfig {
  apiKey: string;
  defaultVoiceId?: string;
}

class ElevenLabsTTSProvider implements TTSProvider {
  private client: ElevenLabsClient;
  private defaultVoiceId: string;

  constructor(config: TTSConfig) {
    this.client = new ElevenLabsClient({ apiKey: config.apiKey });
    this.defaultVoiceId = config.defaultVoiceId || 'pNInz6obpgDQGcFmaJgB'; // Adam voice
  }

  async synthesizeSpeech(text: string, voiceId?: string): Promise<Readable> {
    try {
      const audioStream = await this.client.textToSpeech.convert(voiceId || this.defaultVoiceId, {
        text,
        model_id: 'eleven_turbo_v2_5',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.0,
          use_speaker_boost: true,
        },
      });

      return audioStream as any as Readable;
    } catch (error) {
      console.error('[ElevenLabs] TTS error:', error);
      throw error;
    }
  }

  async close(): Promise<void> {
    // Cleanup if needed
  }
}

// Factory function
export function createTTSProvider(config: TTSConfig): TTSProvider {
  return new ElevenLabsTTSProvider(config);
}

