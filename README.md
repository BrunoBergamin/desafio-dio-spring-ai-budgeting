<div align="center">

# Lumi: a voice expense assistant

**Say what you spent. Lumi saves it, checks your budget and answers out loud.**

Java 25 · Spring Boot 4 · Spring AI 2 (tool calling) · Claude, Groq or OpenAI · React 19 · English and Portuguese

[![CI](https://github.com/BrunoBergamin/desafio-dio-spring-ai-budgeting/actions/workflows/ci.yml/badge.svg)](https://github.com/BrunoBergamin/desafio-dio-spring-ai-budgeting/actions/workflows/ci.yml)
[![Java](https://img.shields.io/badge/Java-25-ED8B00?style=flat-square&logo=openjdk&logoColor=white)](https://openjdk.org/projects/jdk/25/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1-6DB33F?style=flat-square&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Spring AI](https://img.shields.io/badge/Spring%20AI-2.0-6DB33F?style=flat-square&logo=spring&logoColor=white)](https://docs.spring.io/spring-ai/reference/)
[![Claude](https://img.shields.io/badge/Claude-optional-D97757?style=flat-square&logo=anthropic&logoColor=white)](#-ai-providers)
[![Tests](https://img.shields.io/badge/tests-256%20%2B%209%20with%20real%20AI-success?style=flat-square&logo=junit5&logoColor=white)](#-tests)
[![License: MIT](https://img.shields.io/badge/license-MIT-yellow?style=flat-square)](LICENSE)

[Run it](#-run-it-in-one-command) · [What it does](#-what-it-does) · [How it works](#-how-it-works) · [Design decisions](#-design-decisions) · [Tests](#-tests) · [Versão em português](README.pt-BR.md)

<img src="docs/images/en-dashboard.png" alt="Lumi dashboard in English: income, spending, balance, charts and budgets" width="900">

</div>

---

## 💡 What it does

You talk (or type) to Lumi like you would to a friend who is good with money:

```
🎙️  you:  "I spent 85 dollars on groceries today"
     ↓  speech to text (Whisper)
🤖  Lumi picks the tool registrar_transacao  →  💾 database  →  🎯 checks the grocery budget
     ↓
💬  Lumi: "Saved eighty-five dollars on groceries for today. Heads up, you have used
           eighty-five percent of your grocery budget this month."
```

- **Expenses and income** by voice or text: "I got my 3800 dollar salary" is income, "pizza for 27" is an expense.
- **Questions about your money**: "how much did I spend this month?", "how much is left?", "and yesterday?" (Lumi remembers the conversation).
- **Monthly budgets per category** with warnings at 80% and 100%, **recurring bills** (rent, Netflix, salary) that add themselves every month, **savings goals** with "how much per month" and a **monthly report** Lumi can read to you.
- **Lumi speaks**: replies are read out loud by the browser's own voice (free, no server), or as MP3 with the OpenAI profile.
- **English and Portuguese**: each account has a language. Lumi talks in it, transcribes audio in it, and the screen shows dollars or reais. The PT | EN switch at the top changes everything at once.
- **WhatsApp**: send a voice note to yourself and Lumi answers right there (optional profile, open source Evolution API).
- **Demo mode**: the site opens straight into a demo account full of made-up data, no sign-up. English browsers land on the English demo.

<p align="center">
  <img src="docs/images/en-chat.png" alt="Chat with Lumi: microphone, audio upload, voice on/off" width="640">
  <img src="docs/images/en-mobile.png" alt="Mobile layout with bottom navigation" width="200">
</p>

---

## 🐳 Run it in one command

All you need is [Docker](https://www.docker.com/products/docker-desktop/). No Java, Maven or Node: everything builds inside the image.

```bash
git clone https://github.com/BrunoBergamin/desafio-dio-spring-ai-budgeting.git lumi
cd lumi
cp .env.example .env        # add GROQ_API_KEY (free, no credit card) and APP_JWT_SECRET
docker compose up --build
```

Open **http://localhost:8080**. It logs you into the demo account automatically. Swagger is at `/swagger-ui.html`.

- The free Groq key: https://console.groq.com/keys
- Want Claude to do the talking? See [AI providers](#-ai-providers).
- Free hosting (Koyeb + Aiven MySQL, no credit card) is described step by step in the [Portuguese README](README.pt-BR.md#️-colocando-no-ar-de-graça); the Docker image is published to GHCR on every push to `main`.

---

## 🤖 AI providers

Same code, different Spring profile. Only the chat model changes; audio transcription always uses Whisper.

| Profile | Chat | Speech to text | Voice reply | Cost |
|---|---|---|---|---|
| `groq` (default in Docker) | `openai/gpt-oss-120b` | `whisper-large-v3-turbo` | browser voice | free tier |
| `groq,claude` | **Claude** (`claude-opus-5-5` by default, `ANTHROPIC_MODEL` to change) | Whisper on Groq | browser voice | pay per use |
| no profile (OpenAI) | `gpt-4o-mini` | `whisper-1` | MP3 (`gpt-4o-mini-tts`) or browser voice | pay per use |

```bash
# .env
SPRING_PROFILES_ACTIVE=groq,claude,mysql
ANTHROPIC_API_KEY=sk-ant-...          # https://console.anthropic.com/settings/keys
```

The Claude profile does not send `temperature`, `top_p` or `top_k`, because current Claude models reject them; a test checks that.

---

## 🔄 How it works

```mermaid
sequenceDiagram
    participant U as Browser (React)
    participant AC as AssistantController
    participant AS as AssistantService
    participant W as Whisper
    participant L as Lumi (ChatClient + memory)
    participant T as @Tool methods
    participant S as Services
    participant DB as Database (JPA + Flyway)

    U->>AC: POST /api/assistant/voice/text (audio + JWT cookie)
    AC->>AS: voiceToText(userId, conversation, audio)
    AS->>W: transcribe(audio, language of the account)
    W-->>AS: "I spent 85 dollars on groceries"
    AS->>L: answer(userId, language, conversation key, text)
    Note over L: system prompt in the account language<br/>toolContext = {userId}<br/>conversation history
    L->>T: registrar_transacao(85.00, GROCERIES) + ToolContext
    T->>S: ExpenseService.register(userId, ...)
    S->>DB: save + sum the month for that category
    S-->>L: transaction + budget status (WARNING, 85%)
    L-->>U: "Saved... heads up, 85% of your grocery budget"
```

The rule I kept from start to finish: **the AI is just another way in, like a REST endpoint**. The controller never knows the repository, the model never touches the database, and the REST API and Lumi go through the same services with the same validation. `userId` is the first parameter of every service method, so forgetting the user does not compile.

```
src/main/java/dio/budgeting
├── controller/   REST endpoints (all under /api)
├── service/      business rules: transactions, budgets, recurring bills, goals, reports, LumiChat, AssistantService
├── tool/         @Tool classes: the bridge between the model and the services
├── whatsapp/     WhatsAppGateway (port) + EvolutionApiGateway (adapter)
├── security/     JWT (Spring Security, HS256), HttpOnly cookie, rate limit, ProblemDetail for 401/403
├── demo/         two demo accounts (Portuguese/reais and English/dollars)
├── entity/ repository/ dto/ mapper/ exception/ config/
src/main/resources/prompts   system prompt in Portuguese and in English
src/main/resources/db/migration   9 Flyway migrations (same SQL for H2 and MySQL)
frontend/                    React 19 + Vite + TypeScript
```

---

## 🧠 Design decisions

**1. The model never chooses the user.** If `userId` were a tool parameter, the model could make one up and read someone else's data. Spring AI passes a `ToolContext` that is **not** part of the JSON schema the model sees. A test sends a fake `userId` in the tool arguments and proves it is ignored.

**2. Budget warnings do not depend on the model remembering.** `registrar_transacao` returns the transaction **and** the budget status, so the warning arrives in the tool result itself. Limits are checked with exact values, not rounded percentages: `399.99 of 500` is still OK (a boundary test found that bug).

**3. Language belongs to the account, not to the request.** One column (`users.language`) decides the system prompt, the Whisper language and hint, the currency on screen and the demo data. WhatsApp messages get the right language for free, because they go through the same service.

**4. Conversation memory stays out of the tool loop.** `MessageChatMemoryAdvisor` runs before tool calling, so the history keeps only question/answer pairs, not every tool round trip. It lives in the database (survives restarts), keyed by `userId:conversation`, and a daily job deletes anything older than 30 days.

**5. Nothing grows without a limit.** Paginated lists (50 per page, max 500), rate limit per IP on login and per user on Lumi (each call spends AI quota), virtual threads with a concurrency cap for the WhatsApp webhook, and a JVM that respects the container memory.

**6. The token is in an HttpOnly cookie.** JavaScript never sees it, so an XSS cannot steal it. `SameSite=Strict` covers CSRF. Swagger and curl still work with the `Authorization` header.

**7. "Today" comes from a single `Clock`** in the account's time zone, so an expense at 11 PM does not land on tomorrow while the container runs in UTC.

**8. Library bugs are part of the job.** Tool calling on Groq broke because of an open Spring AI bug ([#6968](https://github.com/spring-projects/spring-ai/issues/6968)), and in Spring AI 2.0 per-request transcription options silently replace the default model even when they do not set one. Both are worked around and documented in the code.

---

## 🧪 Tests

```bash
./mvnw test          # 236 tests, no keys needed (unit, @WebMvcTest with the real security, JPA on the real migrations)
./mvnw verify        # + MySQL with Testcontainers + 9 end-to-end tests with a real AI (when a key is set)
cd frontend && npm test   # 20 tests (Vitest + Testing Library)
```

Some of what they guarantee: user B never sees user A's totals (also end to end with a real model), the fake `userId` from the model is ignored, budget boundaries at 80%/100%, recurring bills on February 31st and after days with the app turned off, the CSV opens correctly in Excel, the English demo account is created in English, the Claude profile sends no sampling parameters, and the browser voice picks the most natural voice for the language. JaCoCo fails the build below 70% line coverage on business code (76% at the last run).

---

## 🛠️ Tech stack

- **Backend:** Java 25, Spring Boot 4.1 (Web, Validation, Data JPA, Security, OAuth2 Resource Server, Actuator), Spring AI 2.0 (`ChatClient`, `@Tool` + `ToolContext`, chat memory, transcription, text to speech), Flyway, MySQL 9 / H2, springdoc-openapi
- **AI:** Anthropic Claude (optional), Groq, OpenAI, Whisper
- **Frontend:** React 19, Vite, TypeScript, React Query, Recharts, Web Speech API, plain CSS with light/dark themes
- **Quality and delivery:** JUnit 5, Mockito, Testcontainers, Vitest, ESLint, JaCoCo, Docker (multi-stage, non-root), GitHub Actions, Dependabot, image on GHCR

---

## 🤝 How I used AI

I built this with Claude Code as a pair programmer, and I would rather say it than pretend otherwise. The decisions are mine (architecture, security choices, which provider, what to build next), and so is the testing: with my own voice, my own WhatsApp and my phone. A lot of the code, especially the React frontend, was written by the AI from what I asked for, and I reviewed, ran and pushed back when something was wrong. That is how bugs like the rounding in budget warnings or the Windows `.m4a` format were found. I can explain every piece, and that is how I plan to keep working: the AI speeds things up, I decide and I answer for the result.

This started as my project for the DIO + Itaú Spring AI challenge and grew into a full app. More details, screenshots and every decision are in the [Portuguese README](README.pt-BR.md).

---

<div align="center">

Made by **Bruno Alves Bergamin** · Boituva, Brazil · [GitHub](https://github.com/BrunoBergamin)

</div>
