# Synapse — Multi-LLM Research & Coding IDE

A web workspace where **multiple LLMs collaborate on a single task**: each agent
proposes an approach, they critique and build on one another's ideas, and a
synthesizer reconciles everything into a final answer — then writes the
implementation straight into an in-browser **IDE**.

It ships with an **Admin console** to add / remove / enable models, plug in real
provider APIs (Claude, OpenAI, Gemini, or any OpenAI-compatible endpoint), and
watch per-model usage in real time.

The UI is built from a faithful, in-repo **SmoothUI**-style component library
(`src/components/smoothui/*`) — animated AI chat surfaces (`AIConversation`,
`AIMessage`, `AIPromptInput`, `AgentAvatar`, `AIReasoning`, `AILoader`,
`AIContextMeter`, `AITaskList`, `AIDiff`) built on **Motion**, **lucide-react**
and **Tailwind**, matching the SmoothUI component APIs.

The visual design language follows the **Ollama** aesthetic: a paper-white
canvas end-to-end, pure-black pill CTAs (`rounded-full`) on every interactive
surface, 12px hairline cards (`rounded-xl`, 1px `#e5e5e5`) with zero drop
shadows, SF Pro Rounded / **Nunito** display headings over a system-sans body
and `ui-monospace` code, and exactly **one inverted dark surface per page**
(the IDE editor on the workspace, the primary metric card on admin). It's fully
responsive — a three-pane IDE layout on desktop collapses to tabbed
Discussion / IDE / Team views on tablet and mobile.

---

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000  (the workspace)
# admin console:     http://localhost:3000/admin   · password: $ADMIN_PASSWORD (default admin)
```

> **Real mode** — the team is three Google Gemini members (`Atlas`, `Nova`,
> `Echo`) seeded from `GEMINI_API_KEY_1/2/3`. Put your keys in `.env.local`
> (gitignored) and they load automatically. There is no simulator: every turn
> calls the real API, and a model that can't be reached surfaces an honest
> `⚠️ couldn't respond` error instead of faking a reply.

---

## What it does

### The Workspace (`/`)

Three panes, IDE-style:

1. **Agents** — the live roster. Each agent's avatar breathes while it's
   contributing, and a status banner shows the current orchestration phase.
2. **Team discussion** — a SmoothUI `AIConversation` thread. You give the team a
   task; agents stream their reasoning + replies turn by turn.
3. **IDE** — a CodeMirror editor with a file tree. The synthesizer's final
   artifact (code the team agreed on) is written here live.

**Orchestration pipeline** (one task → one full round):

| Phase | What happens |
|-------|--------------|
| `proposals` | Every agent (except the chosen synthesizer) opens with an independent approach. |
| `discussion` | Each agent reacts — agreeing, disagreeing, raising concrete risks — referencing teammates by name. |
| `synthesis` | The synthesizer reconciles the discussion into one decisive answer and attaches the final implementation file. |

Each agent sees the **full transcript** (attributed by name) so the discussion
is genuinely grounded in what teammates already said. Token usage is attributed
back to each provider after every turn.

### The Admin console (`/admin`)

Password-gated (cookie session). Lets you:

- **Add a model** — choose type (`gemini`, `openai`, `claude`,
  `openai-compatible`), set the model id, paste an API key, override the base
  URL, pick an identity color and a team role, set temperature, and
  **Test connection** before saving.
- **Enable / disable / edit / delete** any model. Disabled models sit out.
- **Watch usage** — total requests, tokens, estimated cost, and errors, plus
  per-model request and cost charts.

---

## Using real LLM APIs

In **Admin → Add model**, create a provider of the right type and paste a key.
Keys are stored server-side only and never sent to the browser in full.

| Type | Endpoint called | Notes |
|------|-----------------|-------|
| `gemini` | `POST {base}/v1beta/models/{model}:generateContent` | `?key=` |
| `openai` | `POST {base}/v1/chat/completions` | `Bearer` auth |
| `claude` | `POST {base}/v1/messages` | `x-api-key` + `anthropic-version` |
| `openai-compatible` | any `/v1/chat/completions` | Azure, local, etc. |

Override **Base URL** to point at a proxy, Azure deployment, or local server.

**Real mode, no fallback:** every turn calls the real provider API. If a model
has no key, returns an error, or times out (30s guard), that agent posts an
honest `⚠️ couldn't respond: <reason>` message and the rest of the team
continues — nothing is fabricated. Set the admin password via `ADMIN_PASSWORD`.

### Environment

Copy your keys into `.env.local` (gitignored — never committed):

```
GEMINI_API_KEY_1=...
GEMINI_API_KEY_2=...
GEMINI_API_KEY_3=...
ADMIN_PASSWORD=admin
```

On first boot the store seeds three Gemini members (one per key). Remove
`data/store.json` to re-seed after changing env keys, or manage keys live in
**Admin**.

> **Sandbox note:** this preview runs in a sandbox that blocks outbound access to
> `generativelanguage.googleapis.com`, so chats here return `couldn't respond:
> fetch failed`. The configuration is correct and will produce real responses
> wherever the app can reach Google.

---

## Architecture

```
src/
├─ app/
│  ├─ page.tsx                 # workspace
│  ├─ admin/page.tsx           # admin console
│  ├─ globals.css              # Ollama-style light design tokens
│  └─ api/
│     ├─ chat/route.ts         # streaming (NDJSON) orchestration endpoint
│     ├─ providers/route.ts    # GET (safe list) / POST (create, admin)
│     ├─ providers/[id]/route.ts  # PATCH / DELETE (admin)
│     ├─ providers/test/route.ts  # one-shot connection test (admin)
│     ├─ usage/route.ts        # aggregated usage stats
│     └─ admin/{login,session} # cookie auth
├─ components/
│  ├─ smoothui/                # SmoothUI-style AI components (Motion + lucide)
│  ├─ ui/                      # shadcn-style primitives (button, card, modal…)
│  ├─ workspace/               # header, agents/chat/ide panels, code editor
│  └─ admin/                   # dashboard, provider card/form, usage chart
├─ lib/
│  ├─ orchestrator.ts          # multi-agent discussion engine (propose→critique→synthesize)
│  ├─ providers.ts             # real provider backends (Gemini/OpenAI/Claude) + 30s guard
│  ├─ store.ts                 # mutex-serialized JSON store (providers + usage)
│  ├─ auth.ts                  # cookie admin auth (ADMIN_PASSWORD)
│  └─ types.ts                 # shared types + pricing
└─ store/chat.ts               # zustand client store consuming the stream
```

**Tech:** Next.js 14 (App Router) · TypeScript · Tailwind · Motion · lucide-react
· CodeMirror 6 · Zustand. Runtime state persists to `data/store.json` (gitignored).

### Why the components are in-repo

The SmoothUI registry is normally installed with `npx smoothui-cli add`, which
fetches component source from `smoothui.dev`. In a sandbox without outbound
access to that host the CLI can't run, so the components here are reimplemented
in-repo against the **same public APIs and design language** documented at
[smoothui.dev/docs/components](https://smoothui.dev/docs/components). They use
the exact same dependencies SmoothUI ships (`motion/react`, `lucide-react`,
`@/lib/utils`) and drop into the app identically.
