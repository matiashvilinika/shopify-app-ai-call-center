# 🏗️ Tevlo Architecture Documentation

This document provides a deep dive into Tevlo's architecture, design decisions, and technical implementation.

---

## 📐 System Overview

Tevlo is built as a **two-service architecture**:

1. **Shopify App** - React Router app embedded in Shopify admin
2. **Voice Gateway** - Node.js service handling real-time voice calls

Both services share:
- **PostgreSQL** database (via Prisma ORM)
- **Redis** cache (for rate limiting and session state)

---

## 🎯 Design Principles

### 1. Provider Abstractions
All external services are wrapped in clean interfaces:
- `STTProvider` → Deepgram implementation
- `TTSProvider` → ElevenLabs implementation
- `LLMProvider` → Claude implementation
- `ShopifyClient` → GraphQL API wrapper
- `RateLimiter` → Redis-backed limiter

**Why?** Easy to swap providers, mock for testing, and maintain.

### 2. Separation of Concerns
- **UI Layer**: React/Polaris components
- **API Layer**: React Router loaders/actions
- **Business Logic**: Service classes and providers
- **Data Layer**: Prisma ORM

### 3. Type Safety
- TypeScript everywhere (strict mode)
- Prisma generates types from database schema
- GraphQL responses typed via codegen

### 4. Scalability
- Stateless voice gateway (can run multiple instances)
- Redis for distributed state
- Database connection pooling
- Rate limiting per shop

---

## 🗂️ Directory Structure Explained

```
tevlo-ai-call-assistant/
│
├── app/                              # Shopify React Router app
│   ├── lib/                         # Shared business logic
│   │   ├── agent/                   # AI agent
│   │   │   ├── agent.server.ts      # Main agent orchestrator
│   │   │   ├── system-prompt.ts     # Claude system prompt
│   │   │   └── tools.ts             # Tool definitions for Claude
│   │   │
│   │   ├── providers/               # External service abstractions
│   │   │   ├── stt.server.ts        # Speech-to-Text (Deepgram)
│   │   │   ├── tts.server.ts        # Text-to-Speech (ElevenLabs)
│   │   │   ├── llm.server.ts        # LLM (Claude)
│   │   │   ├── shopify-client.server.ts  # Shopify GraphQL
│   │   │   └── rate-limiter.server.ts    # Redis rate limiter
│   │   │
│   │   ├── billing.server.ts        # Shopify billing integration
│   │   └── webhooks.server.ts       # Webhook handlers
│   │
│   ├── routes/                      # React Router routes
│   │   ├── app._index.tsx           # Dashboard (main page)
│   │   ├── app.calls.tsx            # Calls list page
│   │   ├── app.calls.$callId.tsx    # Call detail page
│   │   ├── app.settings.tsx         # Settings page
│   │   │
│   │   ├── api.calls.tsx            # API: List calls
│   │   ├── api.calls.$callId.tsx    # API: Get call details
│   │   ├── api.settings.tsx         # API: Manage settings
│   │   ├── api.billing.tsx          # API: Billing info
│   │   │
│   │   └── webhooks.*.tsx           # Shopify webhooks
│   │
│   ├── db.server.ts                 # Prisma client singleton
│   └── shopify.server.ts            # Shopify app configuration
│
├── voice-gateway/                   # Voice infrastructure service
│   └── src/
│       ├── index.ts                 # Express + WebSocket server
│       ├── call-handler.ts          # Orchestrates single call
│       ├── call-session-manager.ts  # Manages active sessions
│       └── types.ts                 # TypeScript types
│
├── prisma/                          # Database
│   ├── schema.prisma                # Database schema
│   └── migrations/                  # Migration history
│
└── [config files]                   # package.json, tsconfig.json, etc.
```

---

## 🔄 Call Flow Architecture

### Step-by-Step: What Happens When a Customer Calls

```
1. Customer dials Twilio number
   ↓
2. Twilio → POST /voice/incoming (voice gateway)
   ↓
3. Voice Gateway:
   - Looks up shop by phone number
   - Creates call record in DB
   - Returns TwiML with Media Stream connection
   ↓
4. Twilio opens WebSocket to /media-stream
   ↓
5. Voice Gateway:
   - Creates CallHandler instance
   - Initializes STT (Deepgram)
   - Sends AI greeting via TTS
   ↓
6. Caller speaks → audio chunks via WebSocket
   ↓
7. Audio → Deepgram STT → text transcript
   ↓
8. Transcript → TevloAgent (Claude + tools)
   ↓
9. Agent decides:
   - Answer from FAQ? → Direct response
   - Need order info? → Call Shopify GraphQL
   - Transfer request? → Initiate handoff
   ↓
10. Agent response → ElevenLabs TTS → audio
    ↓
11. Audio → Twilio → Customer hears AI
    ↓
12. Loop steps 6-11 until call ends
    ↓
13. Call ends:
    - Update DB with duration
    - Calculate minutes used
    - Clean up resources
```

---

## 🧠 AI Agent Architecture

### Components

```
TevloAgent
  ├── LLMProvider (Claude)
  │   ├── System Prompt (personality + instructions)
  │   ├── Conversation History
  │   └── Tool Definitions
  │
  ├── ShopifyClient (tools executor)
  │   ├── findCustomerByPhone
  │   ├── getCustomerOrders
  │   ├── getOrderByNumber
  │   ├── getOrderStatus
  │   └── addOrderNote
  │
  └── Tool Execution Loop
      ├── User speaks
      ├── Claude generates response + tool calls
      ├── Execute tools (Shopify API)
      ├── Return results to Claude
      └── Claude generates final response
```

### System Prompt Strategy

The system prompt defines:
1. **Role** - "You are Tevlo, an AI phone assistant..."
2. **Capabilities** - What tools are available
3. **Constraints** - What NOT to do (no refunds, etc.)
4. **Communication Style** - Friendly, concise, professional
5. **Shop-Specific Info** - FAQs, policies, hours

See `app/lib/agent/system-prompt.ts` for full prompt.

---

## 💾 Database Schema

### Core Models

#### Shop
Represents a Shopify merchant using Tevlo.

```prisma
model Shop {
  id                  String    @id @default(cuid())
  shopDomain          String    @unique
  accessToken         String
  phoneNumber         String?   @unique
  forwardingNumber    String?
  businessHours       Json?
  faqTexts            Json?
  isActive            Boolean   @default(true)
  subscriptionStatus  String?
  minutesUsedThisMonth Int      @default(0)
  calls               Call[]
}
```

#### Call
Represents a single phone call.

```prisma
model Call {
  id                String       @id @default(cuid())
  shopId            String
  twilioCallSid     String       @unique
  fromNumber        String
  status            String
  startedAt         DateTime
  endedAt           DateTime?
  durationSeconds   Int
  wasHandedOff      Boolean
  sentiment         String?
  summary           String?
  turns             CallTurn[]
}
```

#### CallTurn
Represents one utterance in a conversation.

```prisma
model CallTurn {
  id         String    @id @default(cuid())
  callId     String
  speaker    String    // "caller" | "ai"
  text       String
  timestamp  DateTime
  toolsCalled Json?
}
```

### Relationships

```
Shop (1) ──── (N) Call (1) ──── (N) CallTurn
```

---

## 🔐 Rate Limiting Strategy

### Why Rate Limiting?

Shopify limits API requests:
- **GraphQL:** 1000 points per 60 seconds
- Each query costs points (1-50+)

Tevlo can receive 200 concurrent calls → potential for 200+ API calls/sec.

### Implementation

**Redis-based sliding window:**
```typescript
// Per shop, per endpoint
Key: "ratelimit:{shopId}:shopify_graphql"
Data: Sorted set of request timestamps
TTL: 60 seconds

// On each request:
1. Remove old timestamps (>10s ago)
2. Count requests in window
3. If < limit, add new timestamp and allow
4. If >= limit, calculate retry-after and deny
```

**Limits:**
- 50 requests per 10 seconds per shop
- Fails open if Redis is unavailable

See `app/lib/providers/rate-limiter.server.ts`.

---

## 💰 Billing Architecture

### Shopify Billing API Integration

Tevlo uses **Subscriptions + Usage Charges**:

1. **Recurring Charge:** $29/month (fixed)
2. **Usage Charge:** $0.09/minute after 100 free minutes

### Flow

```
App Install
  ↓
createSubscription() → Shopify
  ↓
Merchant approves charge
  ↓
subscriptionId stored in DB
  ↓
Each month:
  - Track minutes in Shop.minutesUsedThisMonth
  - At billing cycle end:
    - Calculate overage: max(0, used - 100)
    - createUsageCharge() → Shopify
    - Reset counter
```

See `app/lib/billing.server.ts`.

---

## 🔄 WebSocket Protocol (Twilio Media Streams)

### Message Types

#### 1. Start Event
```json
{
  "event": "start",
  "start": {
    "callSid": "CA...",
    "accountSid": "AC..."
  }
}
```
**Action:** Initialize CallHandler, start STT, send greeting.

#### 2. Media Event (inbound audio)
```json
{
  "event": "media",
  "media": {
    "payload": "base64_encoded_audio",
    "timestamp": "12345"
  }
}
```
**Action:** Decode audio, send to Deepgram.

#### 3. Media Event (outbound audio)
```json
{
  "event": "media",
  "media": {
    "payload": "base64_encoded_audio"
  }
}
```
**Action:** Stream AI response audio to Twilio.

#### 4. Stop Event
```json
{
  "event": "stop",
  "stop": {
    "callSid": "CA..."
  }
}
```
**Action:** End call, update DB, cleanup.

---

## 🚀 Scalability Considerations

### Horizontal Scaling

**Voice Gateway:**
- Stateless service (all state in Redis/Postgres)
- Can run N instances behind load balancer
- Each handles subset of WebSocket connections

**Shopify App:**
- Already stateless (React Router)
- Scale with standard web app strategies

### Bottlenecks & Solutions

| Bottleneck | Solution |
|------------|----------|
| Database connections | Connection pooling (PgBouncer) |
| Shopify API limits | Per-shop rate limiting |
| Redis single-point | Redis Cluster or Sentinel |
| WebSocket connections | Sticky sessions on LB |
| LLM latency | Optimize prompts, cache responses |
| TTS generation | Cache common phrases |

### Load Testing Targets

- 200 concurrent calls (single shop)
- 1000 concurrent calls (across all shops)
- 100ms p95 latency for API endpoints
- <2s first response time for calls

---

## 🔍 Monitoring & Observability

### Key Metrics

**Call Metrics:**
- Calls/hour, calls/day
- Average duration
- Success rate (completed vs failed)
- Handoff rate

**Performance:**
- API response times (p50, p95, p99)
- LLM latency
- STT/TTS latency
- Database query times

**Business:**
- Minutes consumed per shop
- Revenue per shop
- Churn rate
- Support tickets

### Logging Strategy

```typescript
// Structured logs with context
console.log({
  level: 'info',
  service: 'voice-gateway',
  callSid: 'CA...',
  shopId: 'shop_123',
  event: 'call_started',
  metadata: { /* ... */ }
});
```

**Recommended Tools:**
- **Sentry** for error tracking
- **Datadog** or **New Relic** for APM
- **LogRocket** for session replay

---

## 🧪 Testing Strategy

### Unit Tests
- Provider implementations (mock external APIs)
- Agent logic (mock LLM responses)
- Shopify client (mock GraphQL)

### Integration Tests
- Full call flow (with test Twilio number)
- Billing integration (test charges)
- Database operations

### E2E Tests
- Install app on test store
- Make real test calls
- Verify dashboard updates

---

## 🔒 Security

### Authentication
- Shopify handles OAuth
- Session tokens stored in DB
- API routes use `authenticate.admin()`

### Authorization
- Each shop can only access their own data
- All DB queries filtered by `shopId`

### Data Protection
- No credit card storage
- Call recordings NOT stored (transcripts only)
- PII redacted on GDPR webhooks

### API Security
- Twilio webhook signature validation
- Shopify webhook HMAC validation
- Rate limiting per IP and per shop

---

## 📦 Deployment Architecture

```
┌─────────────────────────────────────────┐
│         Load Balancer (Railway)         │
└─────────────────┬───────────────────────┘
                  │
        ┌─────────┴─────────┐
        │                   │
┌───────▼────────┐  ┌───────▼────────┐
│  Shopify App   │  │ Voice Gateway  │
│   (Node.js)    │  │   (Node.js)    │
└───────┬────────┘  └───────┬────────┘
        │                   │
        └─────────┬─────────┘
                  │
        ┌─────────▼─────────┐
        │   PostgreSQL      │
        │   (Persistent)    │
        └───────────────────┘
                  │
        ┌─────────▼─────────┐
        │      Redis        │
        │     (Cache)       │
        └───────────────────┘
```

---

## 🎓 Learning Resources

### Shopify App Development
- [Shopify App Dev Docs](https://shopify.dev/docs/apps)
- [React Router Tutorial](https://reactrouter.com/en/main)
- [Polaris Components](https://polaris.shopify.com)

### Voice Technologies
- [Twilio Media Streams](https://www.twilio.com/docs/voice/twiml/stream)
- [Deepgram Docs](https://developers.deepgram.com)
- [ElevenLabs API](https://docs.elevenlabs.io)

### AI/LLM
- [Anthropic Claude Docs](https://docs.anthropic.com)
- [Function Calling Guide](https://docs.anthropic.com/claude/docs/functions)

---

## 📝 Code Conventions

### File Naming
- `*.server.ts` - Server-only code (not bundled for browser)
- `*.tsx` - React components
- `*.ts` - TypeScript files
- `route.tsx` - Route file (React Router convention)

### Function Naming
- `handle*` - Event handlers
- `create*` - Factory functions
- `get*` - Data fetchers
- `update*` - Data updaters

### Component Naming
- PascalCase for components
- camelCase for utilities
- UPPER_CASE for constants

---

## 🤝 Contributing Guidelines

1. **Branch naming:** `feat/`, `fix/`, `chore/`
2. **Commit messages:** Follow conventional commits
3. **PR template:** Include description, testing notes
4. **Code review:** Required before merge
5. **Tests:** Add tests for new features

---

For questions about architecture, contact: support@tevlo.ai

