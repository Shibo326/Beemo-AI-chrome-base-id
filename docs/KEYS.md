# Adding Your API Keys to Beemo Crew

Beemo Crew uses your own API keys — nothing is sent to our servers. Keys live in `.env` on your machine only.

## Quickest setup (30 seconds)

```powershell
npm run setup-keys
```

The wizard walks you through each provider one at a time. Paste a key or press Enter to skip. Keys are saved to `.env` and never committed to git.

## Manual setup

1. Copy the example file:
   ```powershell
   cp .env.example .env
   ```

2. Open `.env` and paste your keys:
   ```env
   GROQ_API_KEY=gsk_your_key_here
   GEMINI_API_KEY=AIza_your_key_here
   ANTHROPIC_API_KEY=sk-ant-your_key_here
   OPENAI_API_KEY=sk-your_key_here
   MISTRAL_API_KEY=your_key_here
   ```

3. Save. Beemo Crew picks them up automatically on next run.

## Where to get keys (free ones first)

| Provider | Free tier | Link | Best for |
|----------|-----------|------|----------|
| **Groq** | ✅ Yes — instant | [console.groq.com/keys](https://console.groq.com/keys) | Fast scans, Llama 3.1 |
| **Google Gemini** | ✅ Yes | [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey) | Summarization, speed |
| **OpenAI** | Limited | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) | GPT-4o, o1-mini |
| **Anthropic** | No | [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys) | Best code review |
| **Mistral** | Limited | [console.mistral.ai/api-keys](https://console.mistral.ai/api-keys) | EU-hosted option |

**Start with Groq** — free, instant signup, no credit card needed. Gives you Llama 3.1 70B for code review and Llama 3.1 8B for fast scans.

## How the router uses your keys

Beemo Crew's LLM router (Phase 2) automatically picks the best available model for each task:

```
Your prompt → classify task type → score available models → pick best → call API
                                         ↓
                    Uses YOUR keys, maximizes free tiers first (budget=auto)
```

**Budget modes** (set in `.env`):
- `auto` *(default)* — free tiers first, escalates to paid only when needed
- `free` — only use free-tier models
- `pro` — always use the highest quality model

## Which providers does each task use?

| Task | First choice | Free fallback |
|------|-------------|---------------|
| Code review | Claude Sonnet | Llama 3.1 70B (Groq) |
| Code editing | Claude Sonnet | Gemini 1.5 Flash |
| Summarize | Gemini 1.5 Flash | Gemini 1.5 Flash |
| Reasoning / planning | o1-mini | Claude Sonnet |
| Fast scan | Gemini 1.5 Flash | Llama 3.1 8B (Groq) |

## Rotating keys / using multiple accounts

Add all the keys you have — the router uses all of them and rotates when one hits its quota:

```env
GROQ_API_KEY=gsk_key_one
GEMINI_API_KEY=AIza_key_one
ANTHROPIC_API_KEY=sk-ant-key_one
```

Quota usage is tracked locally in `.crew/quota.json` (git-ignored). Reset it any time:

```powershell
Remove-Item .crew/quota.json -ErrorAction SilentlyContinue
```

## Security

- `.env` is git-ignored — it will never be committed
- Keys are read from env at runtime — never stored in code or reports
- The redactor strips any key-like string from all scan output before it reaches the report
- Logs go to stderr only — keys never appear in MCP protocol output (stdout)
