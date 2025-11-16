/**
 * Tevlo Voice Gateway Server
 * Handles Twilio webhooks and Media Streams for inbound calls
 */

import express from 'express';
import type { Request, Response } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer } from 'http';
import twilio from 'twilio';
import { PrismaClient } from '@prisma/client';
import { CallSessionManager } from './call-session-manager';
import { CallHandler } from './call-handler';
import { createSTTProvider } from '../../app/lib/providers/stt.server';
import { createTTSProvider } from '../../app/lib/providers/tts.server';

// Environment variables
const PORT = process.env.VOICE_GATEWAY_PORT || 3001;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || '';
const DEEPGRAM_API_KEY = process.env.DEEPGRAM_API_KEY || '';
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || '';
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || '';
const REDIS_URL = process.env.REDIS_URL;

// Initialize services
const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/media-stream' });
const prisma = new PrismaClient();
const sessionManager = new CallSessionManager(REDIS_URL);

// Twilio signature validation middleware
const validateTwilioRequest = (req: Request, res: Response, next: any) => {
  const signature = req.headers['x-twilio-signature'] as string;
  const url = `${req.protocol}://${req.get('host')}${req.originalUrl}`;
  
  if (process.env.NODE_ENV === 'production') {
    const isValid = twilio.validateRequest(
      TWILIO_AUTH_TOKEN,
      signature,
      url,
      req.body
    );

    if (!isValid) {
      return res.status(403).send('Invalid signature');
    }
  }

  next();
};

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/**
 * Webhook: Incoming call
 * Twilio calls this when a call comes in to our Twilio number
 */
app.post('/voice/incoming', validateTwilioRequest, async (req: Request, res: Response) => {
  const { CallSid, From, To } = req.body;
  
  console.log(`[Voice Gateway] Incoming call: ${CallSid} from ${From} to ${To}`);

  try {
    // Find which shop owns this phone number
    const shop = await prisma.shop.findFirst({
      where: {
        phoneNumber: To,
        isActive: true,
      },
    });

    if (!shop) {
      console.error(`[Voice Gateway] No shop found for number: ${To}`);
      
      // Respond with error message
      const twiml = new twilio.twiml.VoiceResponse();
      twiml.say('Sorry, this number is not configured. Goodbye.');
      twiml.hangup();
      
      return res.type('text/xml').send(twiml.toString());
    }

    // Create session
    await sessionManager.createSession(CallSid, {
      shopId: shop.id,
      fromNumber: From,
      toNumber: To,
      startedAt: new Date(),
      status: 'connecting',
    });

    // Build TwiML response with Media Streams
    const twiml = new twilio.twiml.VoiceResponse();
    
    // Connect to Media Stream
    const connect = twiml.connect();
    connect.stream({
      url: `wss://${req.get('host')}/media-stream`,
      parameters: {
        callSid: CallSid,
      },
    });

    console.log(`[Voice Gateway] TwiML response sent for ${CallSid}`);
    
    res.type('text/xml').send(twiml.toString());
  } catch (error) {
    console.error('[Voice Gateway] Error handling incoming call:', error);
    
    const twiml = new twilio.twiml.VoiceResponse();
    twiml.say('Sorry, we encountered an error. Please try again later.');
    twiml.hangup();
    
    res.type('text/xml').send(twiml.toString());
  }
});

/**
 * Webhook: Call status updates
 */
app.post('/voice/status', validateTwilioRequest, async (req: Request, res: Response) => {
  const { CallSid, CallStatus } = req.body;
  
  console.log(`[Voice Gateway] Call status update: ${CallSid} -> ${CallStatus}`);

  // Update session
  await sessionManager.updateSession(CallSid, {
    status: CallStatus === 'completed' ? 'completed' : 'active',
  });

  if (CallStatus === 'completed') {
    // Cleanup
    await sessionManager.endSession(CallSid);
  }

  res.sendStatus(200);
});

/**
 * WebSocket: Twilio Media Streams
 * Handles bidirectional audio streaming
 */
wss.on('connection', async (ws: WebSocket) => {
  console.log('[Voice Gateway] WebSocket connection established');

  let callHandler: CallHandler | null = null;
  let callSid: string | null = null;

  ws.on('message', async (message: Buffer) => {
    try {
      const msg = JSON.parse(message.toString());

      switch (msg.event) {
        case 'start': {
          callSid = msg.start.callSid;
          console.log(`[Voice Gateway] Media stream started for ${callSid}`);

          // Get session
          const session = await sessionManager.getSession(callSid);
          if (!session) {
            console.error(`[Voice Gateway] Session not found for ${callSid}`);
            ws.close();
            return;
          }

          // Get shop
          const shop = await prisma.shop.findUnique({
            where: { id: session.shopId },
          });

          if (!shop) {
            console.error(`[Voice Gateway] Shop not found: ${session.shopId}`);
            ws.close();
            return;
          }

          // Create providers
          const sttProvider = createSTTProvider(DEEPGRAM_API_KEY);
          const ttsProvider = createTTSProvider({
            apiKey: ELEVENLABS_API_KEY,
            defaultVoiceId: shop.aiVoiceId || undefined,
          });

          // Create call handler
          callHandler = new CallHandler({
            callSid,
            shop,
            fromNumber: session.fromNumber,
            sttProvider,
            ttsProvider,
            anthropicApiKey: ANTHROPIC_API_KEY,
            prisma,
            onAudioOutput: (audioStream) => {
              // In production, stream audio back to Twilio via WebSocket
              // This requires converting audio format and sending media messages
              console.log(`[Voice Gateway] Audio output ready for ${callSid}`);
            },
            onTransferRequest: async (reason) => {
              console.log(`[Voice Gateway] Transfer requested for ${callSid}: ${reason}`);
              // In production, use Twilio API to transfer call
            },
          });

          // Initialize
          await callHandler.initialize();
          await callHandler.startListening(sttProvider);
          
          // Send greeting
          await callHandler.sendGreeting();

          await sessionManager.updateSession(callSid, { status: 'active' });
          break;
        }

        case 'media': {
          // Audio chunk from caller
          if (callHandler && msg.media.payload) {
            const audioBuffer = Buffer.from(msg.media.payload, 'base64');
            callHandler.sendAudio(audioBuffer);
          }
          break;
        }

        case 'stop': {
          console.log(`[Voice Gateway] Media stream stopped for ${callSid}`);
          if (callHandler) {
            await callHandler.end();
          }
          break;
        }

        default:
          // Ignore other events (mark, clear, etc.)
          break;
      }
    } catch (error) {
      console.error('[Voice Gateway] WebSocket message error:', error);
    }
  });

  ws.on('close', async () => {
    console.log(`[Voice Gateway] WebSocket closed for ${callSid}`);
    if (callHandler && callSid) {
      await callHandler.end();
      await sessionManager.endSession(callSid);
    }
  });

  ws.on('error', (error) => {
    console.error('[Voice Gateway] WebSocket error:', error);
  });
});

/**
 * Health check
 */
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'tevlo-voice-gateway' });
});

/**
 * Start server
 */
server.listen(PORT, () => {
  console.log(`🎙️  Tevlo Voice Gateway listening on port ${PORT}`);
  console.log(`   WebSocket endpoint: ws://localhost:${PORT}/media-stream`);
  console.log(`   Webhook endpoint: http://localhost:${PORT}/voice/incoming`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await sessionManager.close();
  await prisma.$disconnect();
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

