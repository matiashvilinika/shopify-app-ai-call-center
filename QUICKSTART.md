# ⚡ Quick Start Guide - Tevlo Development

Get Tevlo running locally in under 10 minutes.

---

## 📦 Prerequisites

Ensure you have installed:
- **Node.js** 20+ or 22+
- **PostgreSQL** (running locally or via Docker)
- **Redis** (running locally or via Docker)
- **Shopify CLI** (`npm install -g @shopify/cli`)

---

## 🚀 Step-by-Step Setup

### 1. Install Dependencies

```bash
cd tevlo-ai-call-assistant
npm install
```

### 2. Set Up Database

**Start PostgreSQL** (if using Docker):
```bash
docker run --name tevlo-postgres -e POSTGRES_PASSWORD=password -p 5432:5432 -d postgres:15
```

**Create database:**
```bash
psql -U postgres -c "CREATE DATABASE tevlo_db;"
```

### 3. Set Up Redis

**Start Redis** (if using Docker):
```bash
docker run --name tevlo-redis -p 6379:6379 -d redis:7
```

### 4. Configure Environment

Create `.env` file in root:

```bash
# Copy and fill this in
SHOPIFY_API_KEY=your_key_here
SHOPIFY_API_SECRET=your_secret_here
SHOPIFY_APP_URL=https://your-tunnel-url.ngrok.io
SCOPES=read_orders,write_orders,read_customers,write_customers

DATABASE_URL=postgresql://postgres:password@localhost:5432/tevlo_db
REDIS_URL=redis://localhost:6379

TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token

DEEPGRAM_API_KEY=your_deepgram_key
ELEVENLABS_API_KEY=your_elevenlabs_key
ANTHROPIC_API_KEY=your_anthropic_key

VOICE_GATEWAY_PORT=3001
NODE_ENV=development
```

### 5. Run Database Migrations

```bash
npm run prisma migrate dev
npm run prisma generate
```

### 6. Start Development Servers

**Terminal 1 - Shopify App:**
```bash
npm run dev
```

**Terminal 2 - Voice Gateway:**
```bash
npm run dev:voice
```

The Shopify app will start on `http://localhost` (port assigned by CLI).  
The voice gateway will start on `http://localhost:3001`.

---

## 🧪 Testing Locally

### Test the Shopify Admin UI

1. Install app on your development store (CLI will prompt)
2. Open Shopify admin
3. Navigate to Apps → Tevlo AI Call Assistant
4. You should see the dashboard

### Test Voice Gateway (without actual calls)

```bash
curl http://localhost:3001/health
# Should return: {"status":"ok","service":"tevlo-voice-gateway"}
```

### Test API Endpoints

```bash
# Get settings (requires auth)
curl http://localhost:3000/api/settings \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"

# Get calls
curl http://localhost:3000/api/calls \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"
```

---

## 🔍 Verify Everything is Working

### ✅ Database Connection
```bash
npm run prisma studio
# Opens Prisma Studio on http://localhost:5555
```

### ✅ Redis Connection
```bash
redis-cli ping
# Should return: PONG
```

### ✅ Shopify Connection
- Install app on dev store
- Check app appears in admin
- No console errors

### ✅ Voice Gateway
```bash
curl http://localhost:3001/health
# Should return: {"status":"ok","service":"tevlo-voice-gateway"}
```

---

## 🛠️ Common Development Tasks

### Reset Database
```bash
npm run prisma migrate reset
```

### Generate Prisma Client (after schema changes)
```bash
npm run prisma generate
```

### View Database in GUI
```bash
npm run prisma studio
```

### Check TypeScript Errors
```bash
npm run typecheck
```

### Run Linter
```bash
npm run lint
```

---

## 🐛 Troubleshooting

### "Port 5432 already in use"
PostgreSQL is already running. Either use it or stop the existing instance.

### "Cannot connect to database"
Check `DATABASE_URL` in `.env` and ensure PostgreSQL is running:
```bash
psql -U postgres -c "SELECT 1"
```

### "Redis connection refused"
Ensure Redis is running:
```bash
redis-cli ping
```

### Shopify app won't install
- Check `SHOPIFY_API_KEY` and `SHOPIFY_API_SECRET` are correct
- Ensure `SHOPIFY_APP_URL` matches your tunnel URL
- Verify scopes are correct in `.env` and `shopify.app.toml`

### Voice gateway crashes on start
- Check all API keys are set in `.env`
- Ensure `VOICE_GATEWAY_PORT` is not in use
- Review logs for specific errors

---

## 📚 Next Steps

Once everything is running:

1. **Configure Settings**
   - Go to Settings page in Shopify admin
   - Add FAQ texts (shipping, returns, etc.)
   - Set forwarding number (optional)

2. **Make a Test Call** (requires Twilio number)
   - Configure Twilio webhooks (see DEPLOYMENT.md)
   - Call your Twilio number
   - Watch logs in both terminals

3. **Explore the Codebase**
   - `app/lib/agent/` - AI agent logic
   - `app/lib/providers/` - Service abstractions
   - `app/routes/` - UI and API routes
   - `voice-gateway/src/` - Voice infrastructure

4. **Read Full Docs**
   - See README.md for architecture overview
   - See DEPLOYMENT.md for production setup
   - See ENVIRONMENT.md for all config options

---

## 🎯 Development Workflow

```bash
# 1. Pull latest code
git pull

# 2. Install any new dependencies
npm install

# 3. Run migrations (if any)
npm run prisma migrate dev

# 4. Start dev servers
npm run dev          # Terminal 1
npm run dev:voice    # Terminal 2

# 5. Make changes and test

# 6. Check for errors
npm run typecheck
npm run lint

# 7. Commit and push
git add .
git commit -m "feat: your changes"
git push
```

---

## 💡 Tips

- Use **Shopify CLI** for easy tunnel setup: `shopify app dev` handles ngrok automatically
- Keep both terminals visible to monitor logs
- Use **Prisma Studio** to inspect database while testing
- Test with a real development store for best results
- Check Redis keys: `redis-cli keys "*"` to debug cache issues

---

## 📞 Need Help?

- Check README.md for detailed documentation
- Review code comments in source files
- Contact: support@tevlo.ai

---

**Happy coding! 🎉**

