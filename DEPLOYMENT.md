# 🚀 Deployment Guide - Tevlo AI Call Assistant

This guide will walk you through deploying Tevlo to production.

---

## 📋 Pre-Deployment Checklist

Before deploying, ensure you have:

- [x] Shopify Partner account with app created
- [x] Production API keys for:
  - Twilio (with phone number)
  - Deepgram
  - ElevenLabs
  - Anthropic (Claude)
- [x] PostgreSQL database (production-ready)
- [x] Redis instance (production-ready)
- [x] SSL certificate for your domain
- [x] Domain pointing to your deployment

---

## 🏗️ Recommended Hosting Architecture

### Option 1: Single Platform (Railway - Recommended)

**Railway.app** makes it easy to deploy Node.js apps with PostgreSQL and Redis:

1. Connect GitHub repository
2. Add PostgreSQL service
3. Add Redis service
4. Deploy web app
5. All environment variables managed in Railway dashboard

**Cost:** ~$20-40/month for starter plan

### Option 2: Separate Services

- **App Hosting:** Render, Heroku, DigitalOcean App Platform
- **Database:** Supabase, Railway, Amazon RDS
- **Redis:** Upstash, Redis Cloud, Railway Redis

---

## 🚢 Deployment Steps (Railway Example)

### 1. Create Railway Project

```bash
# Install Railway CLI
npm i -g @railway/cli

# Login
railway login

# Create new project
railway init
```

### 2. Add Services

In Railway dashboard:
- Add **PostgreSQL** plugin
- Add **Redis** plugin
- Both will automatically populate `DATABASE_URL` and `REDIS_URL`

### 3. Configure Environment Variables

In Railway, go to your project settings and add:

```bash
# Shopify
SHOPIFY_API_KEY=<from Partner Dashboard>
SHOPIFY_API_SECRET=<from Partner Dashboard>
SHOPIFY_APP_URL=https://your-domain.up.railway.app
SCOPES=read_orders,write_orders,read_customers,write_customers

# Twilio
TWILIO_ACCOUNT_SID=<from Twilio>
TWILIO_AUTH_TOKEN=<from Twilio>

# AI Services
DEEPGRAM_API_KEY=<from Deepgram>
ELEVENLABS_API_KEY=<from ElevenLabs>
ANTHROPIC_API_KEY=<from Anthropic>

# Environment
NODE_ENV=production

# Voice Gateway
VOICE_GATEWAY_PORT=3001
```

**Note:** `DATABASE_URL` and `REDIS_URL` are auto-populated by Railway plugins.

### 4. Deploy

```bash
# Push to Railway
railway up

# Or connect GitHub and auto-deploy on push
```

### 5. Run Database Migrations

```bash
# Run migrations on Railway
railway run npm run prisma migrate deploy
```

### 6. Configure Custom Domain (Optional)

1. In Railway, go to Settings → Domains
2. Add your custom domain (e.g., `app.tevlo.ai`)
3. Update DNS records as instructed
4. Update `SHOPIFY_APP_URL` to your custom domain

---

## 🔧 Post-Deployment Configuration

### 1. Update Shopify App URLs

In Shopify Partner Dashboard:

1. Go to your app → Configuration
2. Update **App URL** to your deployment URL
3. Update **Allowed redirection URL(s)** to:
   ```
   https://your-domain.com/api/auth
   https://your-domain.com/api/auth/callback
   ```
4. Save changes

### 2. Configure Twilio Webhooks

In Twilio Console, for each phone number:

1. **Voice Configuration:**
   - **A Call Comes In:** Webhook
   - **URL:** `https://your-domain.com/voice/incoming`
   - **HTTP Method:** POST

2. **Status Callback:**
   - **URL:** `https://your-domain.com/voice/status`
   - **HTTP Method:** POST

### 3. Test Installation

1. Install app on a test Shopify store
2. Configure phone number and settings
3. Make a test call to your Twilio number
4. Verify:
   - Call connects
   - AI responds
   - Conversation logs in dashboard
   - Billing tracking works

---

## 🔐 Security Checklist

Before going live:

- [ ] All environment variables set in production
- [ ] `NODE_ENV=production` set
- [ ] Database has strong password
- [ ] Redis requires authentication
- [ ] Twilio webhook signature validation enabled
- [ ] SSL/TLS enabled on all endpoints
- [ ] CORS configured properly
- [ ] Rate limiting enabled
- [ ] Monitoring and logging set up

---

## 📊 Monitoring & Logging

### Recommended Tools

1. **Sentry** - Error tracking
   ```bash
   npm install @sentry/node
   ```

2. **LogRocket** or **Datadog** - Session replay and logs

3. **Railway Logs** - Built-in log viewer

### Key Metrics to Monitor

- Call volume (calls/hour)
- Call duration (avg, p95, p99)
- Error rates (failed calls, API errors)
- Latency (response times)
- Billing/usage (minutes consumed)
- Database connections
- Redis hit rate

---

## 🔄 CI/CD Pipeline (GitHub Actions Example)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Railway

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Install Railway CLI
        run: npm i -g @railway/cli
      
      - name: Deploy to Railway
        run: railway up
        env:
          RAILWAY_TOKEN: ${{ secrets.RAILWAY_TOKEN }}
```

---

## 🧪 Testing Production

### Test Scenarios

1. **Installation Flow**
   - Install app on test store
   - Approve billing charge
   - Configure settings

2. **Basic Call Flow**
   - Call Tevlo number
   - AI greets customer
   - Ask general question (FAQ)
   - Verify response

3. **Order Lookup Flow**
   - Call with phone number in Shopify
   - AI identifies customer
   - Ask about recent order
   - Verify order details provided

4. **Handoff Flow**
   - Request human support
   - Verify call transfers to forwarding number

5. **Billing Flow**
   - Make calls totaling >100 minutes
   - Verify usage charges created in Shopify

---

## 🐛 Troubleshooting

### Common Issues

#### Calls not connecting

- Check Twilio webhooks are correct
- Verify `TWILIO_AUTH_TOKEN` is set
- Check voice gateway is running
- Review Railway logs for errors

#### AI not responding

- Check `ANTHROPIC_API_KEY` is valid
- Verify Redis connection
- Check DeepgRAM STT is working
- Review logs for LLM errors

#### Database connection errors

- Verify `DATABASE_URL` is correct
- Check PostgreSQL is running
- Run migrations: `railway run npm run prisma migrate deploy`
- Check connection pool settings

#### Billing charges not created

- Verify shop has active subscription
- Check `subscriptionId` is stored in database
- Review billing API response logs
- Ensure usage tracking is working

---

## 📈 Scaling Considerations

### When to Scale

- \>100 concurrent calls
- \>1000 shops installed
- Database query times >100ms
- Redis connection pool exhausted

### Scaling Strategies

1. **Horizontal Scaling**
   - Add more voice gateway instances
   - Use load balancer (Railway Pro)
   - Shared Redis for session state

2. **Database Optimization**
   - Add read replicas
   - Optimize queries with indexes
   - Use connection pooling (PgBouncer)

3. **Caching**
   - Cache Shopify API responses
   - Cache shop settings
   - Use Redis for hot data

4. **Voice Gateway**
   - Separate voice gateway from web app
   - Deploy multiple gateway instances
   - Use WebSocket load balancing

---

## 💰 Cost Optimization

### Expected Monthly Costs (1,000 calls, 3 min avg)

| Service | Usage | Cost |
|---------|-------|------|
| Railway (Pro) | Hosting | $20 |
| PostgreSQL | Database | $10 |
| Redis | Cache | $5 |
| Twilio | 3,000 min | $90 |
| Deepgram | 3,000 min | $15 |
| ElevenLabs | 150k chars | $15 |
| Anthropic | 5M tokens | $15 |
| **Total** | | **$170** |

**Revenue:** 1,000 calls × 3 min × $0.09 = $270  
**Gross Margin:** $100 (37%)

### Optimization Tips

1. Use Deepgram's cheaper model for non-critical calls
2. Cache ElevenLabs audio for common phrases
3. Reduce Claude token usage with better prompts
4. Bundle Shopify API calls
5. Use Twilio call recording sparingly

---

## 📞 Support & Resources

- **Railway Docs:** https://docs.railway.app
- **Shopify App Docs:** https://shopify.dev/docs/apps
- **Twilio Docs:** https://www.twilio.com/docs
- **Tevlo Support:** support@tevlo.ai

---

## ✅ Final Deployment Checklist

- [ ] All services deployed and running
- [ ] Database migrated
- [ ] Environment variables configured
- [ ] Shopify app URLs updated
- [ ] Twilio webhooks configured
- [ ] Test installation completed
- [ ] Test calls successful
- [ ] Billing tested
- [ ] Monitoring enabled
- [ ] Error tracking set up
- [ ] Documentation updated
- [ ] Team onboarded

---

**🎉 Congratulations! Tevlo is now live in production.**

Monitor your logs closely for the first few days and be ready to respond to issues quickly.

For questions, contact: support@tevlo.ai

