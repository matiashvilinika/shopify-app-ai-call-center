# 🎙️ Tevlo - AI Phone Support for Shopify

**Never miss a customer call again.**

Tevlo is a production-ready Shopify app that provides AI-powered phone support for your store. Built with modern technologies and designed to qualify for the **Built for Shopify** badge.

---

## 🌟 Features

- ✅ **AI Phone Agent** - Answers customer calls 24/7 with human-like voice
- ✅ **Order Status Lookup** - Checks order status and tracking via Shopify GraphQL
- ✅ **FAQ Handling** - Answers common questions about shipping, returns, hours, etc.
- ✅ **Call Handoff** - Transfers calls to human support when needed
- ✅ **Call Transcripts** - Full conversation logs with AI insights
- ✅ **Usage-Based Billing** - $29/month + $0.09/min after 100 free minutes
- ✅ **Dashboard** - Beautiful Polaris-based UI in Shopify admin

---

## 🏗️ Architecture

### Tech Stack

**Frontend:**
- React Router (Shopify app template)
- Shopify Polaris (UI components)
- TypeScript

**Backend:**
- Node.js + Express
- TypeScript
- Prisma ORM
- PostgreSQL
- Redis

**Voice Stack:**
- **Twilio** - Voice calls + Media Streams
- **Deepgram** - Speech-to-Text (STT)
- **ElevenLabs** - Text-to-Speech (TTS)
- **Claude 3.5 Sonnet** - LLM brain (Anthropic)

**Shopify Integration:**
- Admin GraphQL API
- App Bridge
- Billing API (Subscriptions + Usage Charges)

---

## 📁 Project Structure

```
tevlo-ai-call-assistant/
├── app/                          # Shopify React Router app
│   ├── lib/
│   │   ├── agent/               # Claude agent + system prompt
│   │   │   ├── agent.server.ts
│   │   │   ├── system-prompt.ts
│   │   │   └── tools.ts
│   │   └── providers/           # Clean abstractions
│   │       ├── stt.server.ts    # Deepgram
│   │       ├── tts.server.ts    # ElevenLabs
│   │       ├── llm.server.ts    # Claude
│   │       ├── shopify-client.server.ts
│   │       └── rate-limiter.server.ts
│   ├── routes/
│   │   ├── app._index.tsx       # Dashboard
│   │   ├── app.calls.tsx        # Calls list
│   │   ├── app.calls.$callId.tsx # Call detail
│   │   ├── app.settings.tsx     # Settings page
│   │   ├── api.calls.tsx        # API: Get calls
│   │   ├── api.calls.$callId.tsx # API: Get call detail
│   │   ├── api.settings.tsx     # API: Settings
│   │   └── api.billing.tsx      # API: Billing info
│   ├── db.server.ts
│   └── shopify.server.ts
├── voice-gateway/               # Voice service
│   └── src/
│       ├── index.ts             # Express + WebSocket server
│       ├── call-handler.ts      # Orchestrates STT/TTS/LLM
│       ├── call-session-manager.ts
│       └── types.ts
├── prisma/
│   └── schema.prisma            # Database models
├── package.json
├── .env.example
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 20+ or 22+
- PostgreSQL
- Redis
- Shopify Partner account
- API keys: Twilio, Deepgram, ElevenLabs, Anthropic

### 1. Clone & Install

```bash
cd tevlo-ai-call-assistant
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

**Required variables:**
- `SHOPIFY_API_KEY` & `SHOPIFY_API_SECRET`
- `DATABASE_URL` (PostgreSQL)
- `REDIS_URL`
- `TWILIO_ACCOUNT_SID` & `TWILIO_AUTH_TOKEN`
- `DEEPGRAM_API_KEY`
- `ELEVENLABS_API_KEY`
- `ANTHROPIC_API_KEY`

### 3. Set Up Database

```bash
npm run prisma migrate dev
npm run prisma generate
```

### 4. Run Development Servers

**Terminal 1 - Shopify App:**
```bash
npm run dev
```

**Terminal 2 - Voice Gateway:**
```bash
npm run dev:voice
```

### 5. Configure Twilio Webhooks

In your Twilio console, set the following webhooks for your phone number:

- **Voice URL (Incoming Call):** `https://your-domain.com/voice/incoming`
- **Voice Status Callback:** `https://your-domain.com/voice/status`

---

## 🎨 Brand Guidelines

### Tevlo Brand Colors

```css
--tevlo-primary-blue: #3B6FFF;
--tevlo-deep-navy: #0A1124;
--tevlo-neon-violet: #9B4DFF;
--tevlo-soft-cyan: #4DFFE3;
--tevlo-deep-slate: #1E293B;
--tevlo-graphite-grey: #D1D5DB;
--tevlo-slate-grey: #64748B;
--tevlo-white: #FFFFFF;
```

### Voice & Tone
- Modern, minimal, premium SaaS
- Calm, confident, smart
- Professional but approachable

---

## 📊 Database Schema

### Core Models

- **Shop** - Store configuration, billing, settings
- **Call** - Call metadata (status, duration, sentiment)
- **CallTurn** - Individual conversation turns (caller/AI)
- **ShopSetting** - Key-value settings per shop
- **Session** - Shopify OAuth sessions

---

## 🤖 AI Agent Behavior

The Claude agent is configured to:

1. **Greet customers** warmly and professionally
2. **Answer FAQs** from merchant-configured policies
3. **Look up orders** using phone number or order number
4. **Provide order status** in clear, natural language
5. **Log interactions** by adding notes to Shopify orders
6. **Escalate to humans** when needed

### System Prompt

The agent uses a carefully crafted system prompt (see `app/lib/agent/system-prompt.ts`) that:
- Defines personality and communication style
- Sets boundaries (no refunds, no data modification)
- Provides tool usage guidelines
- Includes merchant-specific FAQs and policies

---

## 💰 Billing Model

### Shopify Billing Integration

- **Recurring Charge:** $29/month
- **Usage Charge:** $0.09/minute after 100 free minutes
- Automatically tracks minutes per shop
- Creates usage charges at billing cycle end

### Implementation

See `app/lib/billing.server.ts` for:
- `createSubscription()` - Set up recurring + usage billing
- `createUsageCharge()` - Charge for overage minutes
- `resetMonthlyUsage()` - Reset counter each billing cycle

---

## 🔐 Security & Privacy

### Rate Limiting

- Redis-backed per-shop rate limiting
- Prevents abuse of Shopify GraphQL API
- Soft limits with intelligent retry

### Data Protection

- No sensitive data stored beyond necessary
- Call recordings NOT stored (only transcripts)
- Complies with Shopify's Protected Customer Data policies

---

## 🎯 Built for Shopify Compliance

This app is designed to meet all requirements:

✅ Fast loading times  
✅ Accessible UI (Polaris components)  
✅ Clear navigation and breadcrumbs  
✅ Proper error handling  
✅ Safe data practices  
✅ Mobile-responsive admin  
✅ Clear pricing and billing  

---

## 🛠️ Development Commands

```bash
# Start Shopify app
npm run dev

# Start voice gateway
npm run dev:voice

# Run database migrations
npm run prisma migrate dev

# Generate Prisma client
npm run prisma generate

# Type checking
npm run typecheck

# Linting
npm run lint

# Build for production
npm run build
```

---

## 🚢 Deployment

### Recommended Platforms

- **Railway** - Easy Node.js + PostgreSQL + Redis hosting
- **Render** - Similar to Railway
- **Heroku** - Classic choice
- **DigitalOcean App Platform** - Good for containers

### Environment Setup

1. Set up PostgreSQL database
2. Set up Redis instance
3. Configure environment variables
4. Deploy both services:
   - Shopify app (main app)
   - Voice gateway (separate service or same container)
5. Update Twilio webhooks to production URLs
6. Update Shopify app URL in Partner Dashboard

---

## 📝 Environment Variables Reference

See `.env.example` for complete list with descriptions.

### Critical Variables

- `DATABASE_URL` - PostgreSQL connection
- `REDIS_URL` - Redis connection
- `SHOPIFY_API_KEY` - From Partner Dashboard
- `SHOPIFY_API_SECRET` - From Partner Dashboard
- `ANTHROPIC_API_KEY` - Claude LLM
- `TWILIO_AUTH_TOKEN` - For webhook validation
- `DEEPGRAM_API_KEY` - STT
- `ELEVENLABS_API_KEY` - TTS

---

## 🤝 Contributing

This is a production app. If you're working on it:

1. Keep TypeScript strict
2. Use provider abstractions (don't call vendor SDKs directly)
3. Follow Polaris design system
4. Test billing flows carefully
5. Never commit `.env` file

---

## 📞 Support

For issues or questions:
- Email: support@tevlo.ai
- Website: https://tevlo.ai

---

## 📄 License

Proprietary - All rights reserved.

---

## 🎉 Acknowledgments

- Built on Shopify's React Router app template
- Powered by Anthropic's Claude 3.5 Sonnet
- Voice infrastructure by Twilio, Deepgram, and ElevenLabs

---

**Made with ❤️ for Shopify merchants**
