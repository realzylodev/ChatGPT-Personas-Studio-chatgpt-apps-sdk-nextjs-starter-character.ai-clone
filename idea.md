---

# 🧠 ChatGPT Personas Studio — AI Agent Build Specification (MVP)

---

## 1. Core Purpose

A ChatGPT-native application that allows users to **create, preview, and share custom AI personas** directly inside ChatGPT.
The experience must feel conversational, context-aware, and visually aligned with the *Personas Studio Design Guide.*

---

## 2. System Overview

| Layer                          | Role                                                                      | Context                  |
| ------------------------------ | ------------------------------------------------------------------------- | ------------------------ |
| **MCP Server**                 | Defines tools for persona management (create, preview, save, list, fork). | `/mcp` routes            |
| **Widgets (React Components)** | UI for persona builder, live preview, and persona browser.                | `/app` folder            |
| **Backend Storage**            | Stores persona data (JSON), user info, and moderation flags.              | Supabase DB              |
| **External APIs**              | OpenAI (chat, moderation, image_gen).                                     | Controlled via MCP tools |

---

## 3. Functional Modules

### 3.1 Persona Builder

Purpose: Create or edit a persona configuration.
**Inputs:** name, bio, tone sliders, behavior flags, sample dialogues.
**Outputs:** persona JSON schema.
**UI Reference:** See *Design Guide → Section 6 (Fullscreen Mode)*

Data schema (JSON):

```json
{
  "name": "string",
  "bio": "string",
  "avatar_url": "string",
  "tone": {
    "formality": "number",
    "humor": "number",
    "warmth": "number"
  },
  "behavior": {
    "verbosity": "string",
    "memory_enabled": "boolean",
    "filter_enabled": "boolean"
  },
  "example_dialogues": ["string"],
  "visibility": "private | public"
}
```

---

### 3.2 Persona Preview

Purpose: Simulate chat with a configured persona.
**Process:**

1. Send persona JSON + user message to `generatePersonaPreview` MCP tool.
2. Receive generated reply → render in live chat UI.
3. Allow quick editing of tone/behavior → re-render preview.

**UI Reference:** *Design Guide → Section 6 (PiP / Floating Mode)*

---

### 3.3 Persona Browser

Purpose: View and fork public personas.
**Process:**

* Fetch persona list from `listPublicPersonas`.
* Display as carousel grid (avatar, name, tagline, likes).
* Support `forkPersona(id)` → duplicates persona to user’s workspace.

**UI Reference:** *Design Guide → Section 6 (Carousel Mode)*

---

## 4. MCP Tool Definitions

| Tool                     | Function                              | Input                  | Output                   |
| ------------------------ | ------------------------------------- | ---------------------- | ------------------------ |
| `generatePersonaPreview` | Generates a persona-based reply.      | `{ persona, message }` | `{ response_text }`      |
| `savePersona`            | Saves a persona config to DB.         | `{ persona, user }`    | `{ id, status }`         |
| `listPublicPersonas`     | Lists public personas for browsing.   | `{ limit, sort }`      | `[personaSummary]`       |
| `forkPersona`            | Duplicates persona to user’s account. | `{ persona_id, user }` | `{ new_id }`             |
| `moderatePersona`        | Checks safety of persona content.     | `{ text }`             | `{ passed, categories }` |

All tools respond with structured JSON; errors must include `{ error: string }`.

---

## 5. Data Contracts

| Entity           | Description                         | Stored In             |
| ---------------- | ----------------------------------- | --------------------- |
| **Persona**      | Core persona object.                | `personas` table      |
| **User**         | Creator info.                       | `users` table         |
| **Conversation** | Optional logs for preview sessions. | `conversations` table |

---

## 6. UI Components (Logical Overview)

*(Styling and interaction rules follow the **Personas Studio Design Guide**.)*

| Component                 | Description                                     | Mode              |
| ------------------------- | ----------------------------------------------- | ----------------- |
| `PersonaCard`             | Small summary view (avatar, name, tagline).     | Inline / Carousel |
| `PersonaBuilder`          | Form for creating/editing persona attributes.   | Fullscreen        |
| `PersonaPreview`          | Chat simulation panel.                          | PiP               |
| `PersonaBrowser`          | Scrollable gallery of public personas.          | Carousel          |
| `PersonaModerationNotice` | Warning banner when unsafe content is detected. | Inline            |

---

## 7. Workflow Logic (State Machine)

1. **Create Persona**

   * Open Builder → Fill form → Moderate → Save → Confirmation.
2. **Preview Persona**

   * Load Persona → Send message → Generate reply → Show in preview.
3. **Share Persona**

   * Mark `visibility = public` → Re-run moderation → Publish → Get share link.
4. **Fork Persona**

   * Clone JSON config → Save under new owner.

---

## 8. Theme & Accessibility

* Light/Dark adaptation via `window.openai.theme`.
* Color, typography, and spacing tokens: *see Design Guide → Sections 4–5.*
* Accessible labels for all avatars, sliders, and buttons.
* Ensure all contrast ratios ≥ 4.5:1.

---

## 9. Error & Fallback Behavior

| Case                     | Response                                     |
| ------------------------ | -------------------------------------------- |
| Failed OpenAI generation | Show text fallback: “Preview unavailable.”   |
| Moderation fail          | Display red warning + retry option.          |
| Lost connection          | Cache persona locally + show “Reconnecting…” |
| Invalid persona config   | Show structured JSON error block.            |

---

## 10. File Structure (Recommended)

```
/app
 ├─ /widgets
 │   ├─ PersonaBuilder.tsx
 │   ├─ PersonaPreview.tsx
 │   ├─ PersonaBrowser.tsx
 │   ├─ PersonaCard.tsx
 │   └─ PersonaModerationNotice.tsx
/mcp
 ├─ generatePersonaPreview.ts
 ├─ savePersona.ts
 ├─ listPublicPersonas.ts
 ├─ forkPersona.ts
 └─ moderatePersona.ts
/lib
 ├─ supabase.ts
 └─ schema.ts
```

---

## 11. Behavioral Contracts

| Trigger                       | Result                                                   |
| ----------------------------- | -------------------------------------------------------- |
| User edits tone slider        | Persona preview updates immediately.                     |
| User hits “Save Persona”      | Calls `savePersona`; shows toast.                        |
| User selects “Share Publicly” | Auto-runs moderation; returns shareable link.            |
| Persona flagged unsafe        | `moderatePersona` → UI shows warning + disables publish. |

---

## 12. Compliance Rules

1. Never allow impersonation of real individuals.
2. All persona data passes moderation before becoming public.
3. Chat previews must stay within ChatGPT UI — no external popups.
4. Respect user data privacy; no cross-user conversation logs.

---

### Reference Summary

* **For visuals, color, and component style:** *See “ChatGPT Personas Studio — UI Design Guide.”*
* **For system logic & tool interactions:** follow this MVP specification strictly.

---
