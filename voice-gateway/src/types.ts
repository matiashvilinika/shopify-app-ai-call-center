/**
 * Type definitions for Voice Gateway
 */

export interface CallSession {
  callSid: string;
  shopId: string;
  fromNumber: string;
  toNumber: string;
  startedAt: Date;
  status: 'connecting' | 'active' | 'completed' | 'failed';
}

export interface AudioChunk {
  payload: Buffer;
  timestamp: number;
}

export interface TranscriptionResult {
  text: string;
  isFinal: boolean;
  timestamp: number;
}

