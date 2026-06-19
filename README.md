# FormCraft AI — Conversational Form Builder


## Screenshots

### Home Screen

![Home Screen](screenshots/home-screen.png)

### AI Generated Form

![Generated Form](screenshots/generated-form.png)

### Schema Version Diff

![Schema Diff](screenshots/schema-diff.png)

An AI-powered full-stack application that lets users describe forms in natural language and instantly see them rendered in real-time. Built with **React + Node.js**, powered by **Google Gemini** (or Anthropic Claude), and containerized with **Docker**.

---

## Quick Start

### Prerequisites

- Docker + Docker Compose
- A **Google AI Studio API key** (free at https://aistudio.google.com) **or** an Anthropic API key

### 1. Clone & Configure

```bash
git clone <your-repo-url>
cd ai-form-builder

# Create backend .env from example
cp backend/.env.example backend/.env

# Edit backend/.env and set your API key and provider:
# LLM_PROVIDER=gemini
# LLM_API_KEY="your_google_ai_studio_key_here"
```

### 2. Run with Docker (One Command)

```bash
docker-compose up --build
```

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8080
- **Health check**: http://localhost:8080/health

### 3. Local Development (without Docker)

**Backend:**

```bash
cd backend
npm install
cp .env.example .env   # set LLM_API_KEY and LLM_PROVIDER
npm run dev
```

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                   Docker Compose                     │
│                                                     │
│  ┌─────────────────┐      ┌─────────────────────┐  │
│  │   Frontend      │      │     Backend         │  │
│  │   React + Vite  │─────▶│   Express + Node    │  │
│  │   Port 3000     │      │   Port 8080         │  │
│  └─────────────────┘      └────────┬────────────┘  │
│                                    │                │
│                            ┌───────▼────────┐       │
│                            │  LLM Provider  │       │
│                            │  Gemini / Claude│       │
│                            └────────────────┘       │
└─────────────────────────────────────────────────────┘
```

### Backend (`/backend`)

- **Express.js** REST API on port 8080
- **LLM Provider Router**: Supports both **Google Gemini** (`gemini-2.5-flash`) and **Anthropic Claude** (`claude-3-5-sonnet`), selected via `LLM_PROVIDER` env variable
- **Conversation state**: In-memory `Map` keyed by UUID, stores history + current schema + version number
- **Prompt engineering**: System prompt with few-shot examples, explicit JSON output instructions, and ambiguity detection rules
- **Schema validation**: `ajv` validates every LLM response against JSON Schema Draft-7 meta-schema
- **Retry logic**: Up to 2 self-correcting retries; validation errors are fed back into the next prompt so the model can fix its own mistakes

### Frontend (`/frontend`)

- **React 18** SPA with Vite
- **Responsive Layout**: Split-pane on desktop (380px chat + form preview); tabbed layout ("AI Assistant" / "Form Preview") on mobile (< 768px)
- **AppContext**: Single context manages conversation state, schema history, diffs, loading state
- **FormRenderer**: Dynamically renders any JSON Schema property:
  - `string` → text, email, date, tel, url inputs
  - `boolean` → checkbox
  - `number` / `integer` → number input
  - `enum` → select dropdown or radio group (`x-widget: "radio"`)
  - `string` with `x-widget: "textarea"` → resizable textarea
  - **`array`** → dynamic list with Add/Remove buttons:
    - Array of primitives → dynamic text/number list
    - Array of `enum` items → multi-select checklist
    - Array of `object` items → nested card forms (e.g. work experience)
  - **`x-show-when`** → conditional field visibility based on sibling field values
- **SchemaDiffPanel**: Computes `added/removed/modified` field diffs between schema versions; auto-appears after refinement
- **ExportPanel**:
  - Download JSON Schema file
  - Copy dynamically-generated React component code (correctly uses textareas, selects, checkboxes based on the schema)
  - Copy cURL command to reproduce the schema via API

---

## API Endpoints

### `GET /health`

Returns `{ "status": "healthy" }`.

### `POST /api/form/generate`

**Body:**

```json
{
  "prompt": "A contact form with name, email, and message",
  "conversationId": "optional-uuid-for-follow-up"
}
```

**Query params (for testing):**

- `?mock_llm_failure=N` — Forces N validation failures to test retry logic

**Success response:**

```json
{
  "formId": "uuid",
  "conversationId": "uuid",
  "version": 1,
  "schema": { "$schema": "...", "type": "object", "properties": { ... } }
}
```

**Clarification response:**

```json
{
  "status": "clarification_needed",
  "conversationId": "uuid",
  "questions": ["Question 1?", "Question 2?"]
}
```

---

## Environment Variables

| Variable       | Required | Default     | Description                           |
| -------------- | -------- | ----------- | ------------------------------------- |
| `API_PORT`     | No       | `8080`      | Port for the backend API server       |
| `LLM_API_KEY`  | **Yes**  | —           | API key for your LLM provider         |
| `LLM_PROVIDER` | No       | `anthropic` | LLM provider: `gemini` or `anthropic` |

---

## Design Decisions

### Dual LLM Provider Support

The `llm.js` module routes requests to either **Google Gemini** or **Anthropic Claude** based on the `LLM_PROVIDER` environment variable. Gemini is configured to use `responseMimeType: "application/json"` for reliable JSON-only outputs. Anthropic uses the Claude SDK with the system prompt enforcing structured JSON.

### Structured LLM Output

The LLM is prompted to return one of two JSON shapes (`type: "schema"` or `type: "clarification"`). No markdown fences are requested, but the backend strips them defensively in the `extractJSON()` function.

### Ambiguity Detection

The system prompt lists specific patterns that require clarification (e.g., "booking a meeting room") and instructs the model to return a clarification object with ≥2 questions.

### Retry with Error Feedback

When `ajv` validation fails, the error message is sent back to the LLM in the next turn: _"Your previous attempt failed: [error]. Please fix your schema."_ This allows self-correction rather than blind retrying.

### Conditional Fields (`x-show-when`)

A custom JSON Schema extension. The `FormRenderer` checks `x-show-when.field` and `x-show-when.equals` against live form values and conditionally renders fields in real-time.

### Responsive UI

On desktop, a fixed 380px chat pane sits beside the form preview. On mobile (< 768px), the layout switches to full-width tabs so both panes are fully usable on small screens.

---

## Testing the Requirements

| Requirement         | How to test                                                                       |
| ------------------- | --------------------------------------------------------------------------------- |
| Health check        | `curl http://localhost:8080/health`                                               |
| Form generation     | Send any prompt in the chat                                                       |
| Multi-turn          | Send follow-up in same conversation (e.g. "Add a phone field")                    |
| Ambiguity detection | Type exactly: _"Make a form for booking a meeting room"_                          |
| Retry on failure    | `POST /api/form/generate?mock_llm_failure=1` → returns 200                        |
| Retry exhausted     | `POST /api/form/generate?mock_llm_failure=3` → returns 500                        |
| Split-pane layout   | Inspect DOM for `data-testid="chat-pane"` and `data-testid="form-renderer-pane"`  |
| Live form render    | Generate a form, inspect `form-renderer-pane` for input fields                    |
| Conditional logic   | Generate form with newsletter+frequency fields, check `x-show-when`               |
| Schema diff         | Generate, then refine — diff panel appears with `data-testid="schema-diff-panel"` |
| Export panel        | Generate any form, check `data-testid="export-panel"` for 3 buttons               |
| Array fields        | Ask for "work experience list" — renders dynamic nested cards                     |
| Mobile layout       | Open DevTools, set width < 768px — tab bar appears                                |

## Assumptions

- Conversation state is stored in memory for simplicity.
- Gemini or Anthropic can be used interchangeably through the provider abstraction.
- Generated schemas are validated before being rendered in the UI.

## Trade-offs

- In-memory storage was chosen instead of a database to keep deployment simple.
- Custom form rendering was implemented to support x-show-when conditional logic.
- Schema validation is performed server-side to prevent invalid AI output from reaching the frontend.
