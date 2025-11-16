# 📚 Tevlo Documentation Index

Quick navigation to all project documentation.

---

## 🚀 Getting Started

### New to Tevlo? Start Here:

1. **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)** ⭐ START HERE
   - Complete overview of what was built
   - Feature list
   - What's ready and what's needed

2. **[QUICKSTART.md](QUICKSTART.md)** ⚡ 10-MINUTE SETUP
   - Step-by-step local development setup
   - Prerequisites and installation
   - Testing and verification

3. **[README.md](README.md)** 📖 MAIN DOCUMENTATION
   - Project overview
   - Features and tech stack
   - Usage guide

---

## 🔧 Configuration & Setup

4. **[ENVIRONMENT.md](ENVIRONMENT.md)** 🔐 REQUIRED CONFIG
   - All environment variables explained
   - How to get API keys
   - Security best practices

5. **[DEPLOYMENT.md](DEPLOYMENT.md)** 🌐 PRODUCTION GUIDE
   - Deploy to Railway (recommended)
   - Configure Shopify and Twilio
   - Post-deployment checklist
   - Monitoring and scaling

---

## 🏗️ Technical Documentation

6. **[ARCHITECTURE.md](ARCHITECTURE.md)** 🎓 DEEP DIVE
   - System design and architecture
   - Call flow explained
   - Database schema details
   - Scalability considerations
   - Code conventions

---

## 📂 Quick Reference

### File Structure
```
tevlo-ai-call-assistant/
├── 📄 PROJECT_SUMMARY.md     ← What was built
├── ⚡ QUICKSTART.md          ← Setup in 10 minutes
├── 📖 README.md              ← Main docs
├── 🔐 ENVIRONMENT.md         ← Config guide
├── 🌐 DEPLOYMENT.md          ← Production deploy
├── 🎓 ARCHITECTURE.md        ← Technical deep dive
├── 📚 DOCS_INDEX.md          ← This file
│
├── app/                      ← Shopify React Router app
│   ├── lib/                  ← Business logic
│   │   ├── agent/           ← AI agent
│   │   └── providers/       ← Service abstractions
│   └── routes/              ← UI & API routes
│
├── voice-gateway/           ← Voice infrastructure
│   └── src/
│       ├── index.ts         ← Main server
│       ├── call-handler.ts  ← Call orchestration
│       └── ...
│
└── prisma/                  ← Database
    └── schema.prisma        ← Models
```

---

## 🎯 By Use Case

### "I want to understand what was built"
→ Read **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)**

### "I want to run it locally"
→ Follow **[QUICKSTART.md](QUICKSTART.md)**

### "I want to deploy to production"
→ Follow **[DEPLOYMENT.md](DEPLOYMENT.md)**

### "I need to configure environment variables"
→ Reference **[ENVIRONMENT.md](ENVIRONMENT.md)**

### "I want to understand the architecture"
→ Study **[ARCHITECTURE.md](ARCHITECTURE.md)**

### "I want a general overview"
→ Read **[README.md](README.md)**

---

## 🔍 By Component

### Database
- Schema: `prisma/schema.prisma`
- Migrations: `prisma/migrations/`
- Docs: See "Database Schema" in **[ARCHITECTURE.md](ARCHITECTURE.md)**

### AI Agent
- Code: `app/lib/agent/`
- System Prompt: `app/lib/agent/system-prompt.ts`
- Tools: `app/lib/agent/tools.ts`
- Docs: See "AI Agent Architecture" in **[ARCHITECTURE.md](ARCHITECTURE.md)**

### Voice Gateway
- Code: `voice-gateway/src/`
- Main Server: `voice-gateway/src/index.ts`
- Call Handler: `voice-gateway/src/call-handler.ts`
- Docs: See "Call Flow Architecture" in **[ARCHITECTURE.md](ARCHITECTURE.md)**

### Shopify UI
- Code: `app/routes/app.*.tsx`
- Dashboard: `app/routes/app._index.tsx`
- Calls: `app/routes/app.calls.tsx`
- Settings: `app/routes/app.settings.tsx`

### API Routes
- Code: `app/routes/api.*.tsx`
- Calls API: `app/routes/api.calls.tsx`
- Settings API: `app/routes/api.settings.tsx`
- Billing API: `app/routes/api.billing.tsx`

### Providers
- Code: `app/lib/providers/`
- STT: `app/lib/providers/stt.server.ts` (Deepgram)
- TTS: `app/lib/providers/tts.server.ts` (ElevenLabs)
- LLM: `app/lib/providers/llm.server.ts` (Claude)
- Shopify: `app/lib/providers/shopify-client.server.ts`
- Rate Limiter: `app/lib/providers/rate-limiter.server.ts`

---

## 📝 Checklists

### Pre-Development Checklist
- [ ] Read [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)
- [ ] Review [README.md](README.md)
- [ ] Follow [QUICKSTART.md](QUICKSTART.md)
- [ ] Configure environment variables ([ENVIRONMENT.md](ENVIRONMENT.md))

### Pre-Deployment Checklist
- [ ] Get all API keys ([ENVIRONMENT.md](ENVIRONMENT.md))
- [ ] Set up PostgreSQL and Redis
- [ ] Test locally
- [ ] Read [DEPLOYMENT.md](DEPLOYMENT.md)
- [ ] Deploy to production
- [ ] Configure Shopify app settings
- [ ] Configure Twilio webhooks
- [ ] Test production installation

### Code Understanding Checklist
- [ ] Read [ARCHITECTURE.md](ARCHITECTURE.md)
- [ ] Review provider abstractions
- [ ] Study AI agent implementation
- [ ] Understand call flow
- [ ] Review database schema

---

## 🎓 Learning Path

### Beginner (New to Project)
1. Read **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)** (5 min)
2. Skim **[README.md](README.md)** (10 min)
3. Follow **[QUICKSTART.md](QUICKSTART.md)** (30 min)
4. Explore the UI in Shopify admin

### Intermediate (Ready to Deploy)
1. Review **[ENVIRONMENT.md](ENVIRONMENT.md)** (15 min)
2. Get all API keys
3. Follow **[DEPLOYMENT.md](DEPLOYMENT.md)** (2 hours)
4. Test production deployment

### Advanced (Understanding System)
1. Study **[ARCHITECTURE.md](ARCHITECTURE.md)** (1 hour)
2. Read provider code in `app/lib/providers/`
3. Study agent code in `app/lib/agent/`
4. Review call handler in `voice-gateway/src/call-handler.ts`

---

## 🆘 Troubleshooting

### Setup Issues
→ See "Troubleshooting" section in **[QUICKSTART.md](QUICKSTART.md)**

### Deployment Issues
→ See "Troubleshooting" section in **[DEPLOYMENT.md](DEPLOYMENT.md)**

### Architecture Questions
→ Check **[ARCHITECTURE.md](ARCHITECTURE.md)** or contact support

---

## 📞 Support

- **Email:** support@tevlo.ai
- **Website:** https://tevlo.ai
- **Documentation:** You're reading it! 📚

---

## 🗂️ All Files

| File | Purpose | When to Read |
|------|---------|--------------|
| **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)** | What was built | First |
| **[QUICKSTART.md](QUICKSTART.md)** | Local setup guide | Setup |
| **[README.md](README.md)** | Main documentation | Overview |
| **[ENVIRONMENT.md](ENVIRONMENT.md)** | Config reference | Configuration |
| **[DEPLOYMENT.md](DEPLOYMENT.md)** | Production guide | Deployment |
| **[ARCHITECTURE.md](ARCHITECTURE.md)** | Technical deep dive | Understanding |
| **[DOCS_INDEX.md](DOCS_INDEX.md)** | This file | Navigation |

---

**Happy building! 🚀**

*Need help? All docs are interconnected - jump to what you need.*

