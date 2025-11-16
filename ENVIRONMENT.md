# 🔧 Environment Variables Configuration

## Required Environment Variables

### Shopify App Configuration

```bash
SHOPIFY_API_KEY=your_shopify_api_key
SHOPIFY_API_SECRET=your_shopify_api_secret
SHOPIFY_APP_URL=https://your-app-url.com
SCOPES=read_orders,write_orders,read_customers,write_customers
```

**How to get:**
1. Create Shopify Partner account: https://partners.shopify.com
2. Create new app in Partner Dashboard
3. Copy API key and secret from app settings

---

### Database (PostgreSQL)

```bash
DATABASE_URL=postgresql://user:password@localhost:5432/tevlo_db?schema=public
```

**Options:**
- Local: Install PostgreSQL and create database
- Hosted: Railway, Render, Supabase, Heroku Postgres

---

### Redis

```bash
REDIS_URL=redis://localhost:6379
```

**Options:**
- Local: Install Redis locally
- Hosted: Railway Redis, Upstash, Redis Cloud

---

### Twilio (Voice Infrastructure)

```bash
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
```

**How to get:**
1. Sign up at https://www.twilio.com
2. Get Account SID and Auth Token from console dashboard
3. Purchase a phone number with Voice capabilities
4. Configure webhooks in phone number settings

---

### Deepgram (Speech-to-Text)

```bash
DEEPGRAM_API_KEY=your_deepgram_api_key
```

**How to get:**
1. Sign up at https://deepgram.com
2. Create new API key in console
3. Copy key to environment variable

**Pricing:** Free tier available, then pay-as-you-go

---

### ElevenLabs (Text-to-Speech)

```bash
ELEVENLABS_API_KEY=your_elevenlabs_api_key
```

**How to get:**
1. Sign up at https://elevenlabs.io
2. Go to Profile Settings
3. Generate new API key
4. Copy key to environment variable

**Pricing:** Free tier: 10,000 characters/month

---

### Anthropic (Claude LLM)

```bash
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

**How to get:**
1. Sign up at https://console.anthropic.com
2. Go to API Keys section
3. Create new key
4. Copy key to environment variable

**Pricing:** Pay-as-you-go, ~$3 per million tokens for Claude 3.5 Sonnet

---

### Voice Gateway

```bash
VOICE_GATEWAY_PORT=3001
```

**Default:** 3001  
**Description:** Port for the voice gateway WebSocket server

---

### Environment Mode

```bash
NODE_ENV=development
# or
NODE_ENV=production
```

**Options:**
- `development` - Local development, test billing mode
- `production` - Production deployment, real billing

---

## Complete .env Template

Create a `.env` file in the root directory with:

```bash
# Shopify
SHOPIFY_API_KEY=
SHOPIFY_API_SECRET=
SHOPIFY_APP_URL=
SCOPES=read_orders,write_orders,read_customers,write_customers

# Database
DATABASE_URL=postgresql://localhost:5432/tevlo_db

# Redis
REDIS_URL=redis://localhost:6379

# Voice Gateway
VOICE_GATEWAY_PORT=3001

# Twilio
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=

# Deepgram
DEEPGRAM_API_KEY=

# ElevenLabs
ELEVENLABS_API_KEY=

# Anthropic
ANTHROPIC_API_KEY=

# Environment
NODE_ENV=development
```

---

## Security Best Practices

1. ✅ **Never commit `.env` to version control**
2. ✅ **Use different keys for dev/staging/production**
3. ✅ **Rotate API keys regularly**
4. ✅ **Use environment variables, not hardcoded values**
5. ✅ **Set proper permissions on `.env` file (chmod 600)**

---

## Deployment Checklist

When deploying to production:

- [ ] Set `NODE_ENV=production`
- [ ] Update `SHOPIFY_APP_URL` to production URL
- [ ] Configure production PostgreSQL database
- [ ] Configure production Redis instance
- [ ] Update Twilio webhooks to production URLs
- [ ] Verify all API keys are production-ready
- [ ] Test billing charges in Shopify
- [ ] Enable SSL/TLS for all connections

---

## Cost Estimates (Monthly)

Based on typical usage (1,000 calls/month, 3 min avg):

| Service | Usage | Cost |
|---------|-------|------|
| Twilio | 3,000 min voice | ~$90 |
| Deepgram | 3,000 min STT | ~$15 |
| ElevenLabs | ~150k characters | ~$15 |
| Anthropic | ~5M tokens | ~$15 |
| PostgreSQL | Basic tier | $10-20 |
| Redis | Basic tier | $5-10 |
| **Total** | | **~$150-165** |

**Tevlo Revenue:** 1,000 calls × 3 min × $0.09 = $270  
**Margin:** ~$105-120 per 1,000 calls

---

## Troubleshooting

### "Connection refused" errors

- Check PostgreSQL is running: `psql -U postgres`
- Check Redis is running: `redis-cli ping`

### Twilio webhooks not working

- Ensure public URL is accessible
- Check webhook URLs in Twilio console
- Verify `TWILIO_AUTH_TOKEN` is correct

### "Invalid API key" errors

- Double-check all API keys are copied correctly
- Ensure no extra spaces or newlines
- Try regenerating keys

---

## Development Setup (Quick Start)

```bash
# 1. Install dependencies
npm install

# 2. Set up environment
cp ENVIRONMENT.md .env
# (Then fill in your actual keys)

# 3. Set up database
npm run prisma migrate dev

# 4. Start services
npm run dev           # Terminal 1
npm run dev:voice     # Terminal 2
```

---

For more help, see README.md or contact support@tevlo.ai

