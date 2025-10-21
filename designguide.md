# 🎭 ChatGPT Personas Studio — UI Design Guide

*(Custom-tailored for persona creation, browsing, and interaction inside ChatGPT)*

---

## 1. Core Design Principles (Persona Context)

| Principle                    | Definition                                                                               | Purpose                                       |
| ---------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------- |
| **Conversational-first**     | Every interaction feels like part of a dialogue — not a form or webpage.                 | Keeps persona creation intuitive and “alive.” |
| **Expressive minimalism**    | Visuals hint at emotion and creativity, but stay within ChatGPT’s clean visual language. | Balances creativity with professionalism.     |
| **Guided creation**          | Each UI step feels like co-creating with ChatGPT.                                        | Reduces complexity for new users.             |
| **Real-time reflection**     | UI updates live when persona sliders or settings change.                                 | Makes persona behavior tangible.              |
| **Respectful individuality** | Personalization without bias or unsafe expression.                                       | Maintains inclusivity and trust.              |

---

## 2. UI Scope & Context

### ✅ Appropriate Uses

* Persona creation, preview, and sharing.
* Conversational adjustments (“make this persona more confident”).
* Browsing or forking existing personas.

### ❌ Avoid

* Overly complex editors with multiple nested tabs.
* Web-app-like dashboards with menus or modals.
* Full-page canvases that disconnect from the chat context.

### Persona Validation Checklist

* Does the widget feel like a *dialogue tool* rather than a webpage?
* Does it visualize personality through subtle motion or tone cues?
* Can it adapt seamlessly to ChatGPT’s light/dark themes?

---

## 3. Component Planning & State Contracts

| Step              | Description                                                                                   | SDK Reference     |
| ----------------- | --------------------------------------------------------------------------------------------- | ----------------- |
| **Intent**        | `Builder` (create/edit persona) / `Preview` (talk with persona) / `Browser` (explore others). | `plan/components` |
| **Data Contract** | Persona config → JSON (name, tone, traits, dialogue seeds).                                   | `plan/components` |
| **Widget State**  | Ephemeral state for unsaved persona changes and live tone updates.                            | `build/custom-ux` |
| **Persistence**   | Supabase stores saved personas and forks.                                                     | Custom backend    |
| **Theme Sync**    | Access `window.openai.theme` to apply palettes.                                               | `build/custom-ux` |

---

## 4. Visual Design — Color System (Brand + SDK Harmony)

Personas Studio uses a **soft creative palette** built on the SDK’s system colors.

### Light Mode

| Role            | Token           | Hex       | Use                             |
| --------------- | --------------- | --------- | ------------------------------- |
| Background      | `Primary`       | `#FFFFFF` | Main canvas                     |
| Card            | `Tertiary`      | `#F3F3F3` | Persona cards/forms             |
| Text            | `TextPrimary`   | `#000000` | Main text                       |
| Subtext         | `TextSecondary` | `#505050` | Hints/labels                    |
| Accent          | `AccentBlue`    | `#265FFF` | Action buttons                  |
| Creative Accent | `AccentOrange`  | `#E2561F` | Tone sliders, live preview glow |
| Success         | `AccentGreen`   | `#0B8635` | “Persona Saved” confirmation    |
| Error           | `AccentRed`     | `#E6222A` | Moderation alerts               |

### Dark Mode

| Role            | Token               | Hex       | Use                     |
| --------------- | ------------------- | --------- | ----------------------- |
| Background      | `PrimaryDark`       | `#212121` | Canvas                  |
| Card            | `SecondaryDark`     | `#383838` | Builder/Preview widgets |
| Text            | `TextPrimaryDark`   | `#FFFFFF` | Main text               |
| Subtext         | `TextSecondaryDark` | `#CDCDCD` | Secondary labels        |
| Accent          | `AccentBlueDark`    | `#265FFF` | CTA highlights          |
| Creative Accent | `AccentOrangeDark`  | `#FF926C` | Personality UI          |
| Success         | `AccentGreenDark`   | `#1AD977` | Confirmation            |
| Error           | `AccentRedDark`     | `#FF5858` | Warnings                |

---

## 5. Typography & Motion

* Font: System font stack (`SF Pro`, `Roboto`, `Segoe UI`).
* Hierarchy:

  * **Title (Persona Name):** 20–24px, bold.
  * **Section Headings:** 16–18px, semi-bold.
  * **Body:** 14–16px regular.
* Rounded corners: 16px for cards, 24px for avatars.
* Subtle motion:

  * Tone sliders → color hue shift.
  * Persona preview → fade-in on changes.
  * Save/fork → “pulse” animation in accent color.

---

## 6. Interaction & Modes (Mapped to Persona Features)

| Mode               | Used For                                         | Rules                                     |
| ------------------ | ------------------------------------------------ | ----------------------------------------- |
| **Inline**         | Mini persona preview after creation.             | Keep compact (avatar + short bio).        |
| **Fullscreen**     | Persona Builder (editing name, tone, dialogues). | Maximize clarity; preserve chat composer. |
| **Carousel**       | Browsing public personas.                        | Image-first layout with name + tagline.   |
| **PiP / Floating** | Live preview chat.                               | One-line reply box; collapsible panel.    |

---

## 7. Branding & Iconography (for “Kairo.ai”)

* Accent color identity: `AccentOrange` — symbolizes creativity and individuality.
* Use small **spark/star glyphs** for “personality energy” indicators.
* Icons: outline style, rounded corners, minimal shadows.
* No large logos — “Kairo.ai” branding limited to headers or “Created by” tags.
* Share button: Blue gradient (AccentBlue → AccentOrange).

---

## 8. Accessibility

* Maintain AA contrast across light/dark themes.
* All avatars require alt text (`alt="Avatar of [PersonaName]"`).
* Focus outlines for all buttons/sliders.
* Voice mode controls (future): include play/pause keyboard shortcuts.

---

## 9. Fallback & Error Handling

| Scenario              | Fallback                                           |
| --------------------- | -------------------------------------------------- |
| Persona preview fails | Show text: “Couldn’t generate preview. Try again?” |
| API error             | Display neutral placeholder persona card.          |
| Moderation block      | Red accent warning: “Content flagged for review.”  |
| Offline               | Cached persona list + retry button.                |

---

## 10. Design Review Checklist (Personas Studio)

| #  | Guideline                                 | Status |
| -- | ----------------------------------------- | ------ |
| 1  | Conversational context maintained         | ☐      |
| 2  | Persona editor readable in chat viewport  | ☐      |
| 3  | Color tokens correctly applied            | ☐      |
| 4  | Light/dark modes consistent               | ☐      |
| 5  | Accessibility verified (contrast + focus) | ☐      |
| 6  | Moderation UI clear                       | ☐      |
| 7  | Responsive layout across devices          | ☐      |
| 8  | Subtle brand accents only                 | ☐      |
| 9  | Fallbacks for failed API                  | ☐      |
| 10 | Preview responsiveness smooth             | ☐      |

---

## 11. Developer UI Snippets (Personas Studio Specific)

**Theme Handling**

```js
const theme = window.openai?.theme;
const palette = theme === 'dark' ? darkPersonaPalette : lightPersonaPalette;
```

**Palette Example**

```js
const lightPersonaPalette = {
  background: '#FFFFFF',
  card: '#F3F3F3',
  accent: '#265FFF',
  creativeAccent: '#E2561F',
  text: '#000000'
};
```

**Persona Card Skeleton**

```jsx
<Card className="p-3 rounded-2xl bg-[var(--card)] flex items-center gap-3">
  <Avatar src={persona.avatar} alt={`Avatar of ${persona.name}`} className="rounded-full w-10 h-10" />
  <div>
    <h3 className="font-semibold text-[var(--text)]">{persona.name}</h3>
    <p className="text-sm text-[var(--text-secondary)]">{persona.tagline}</p>
  </div>
</Card>
```

---

### Summary

* The UI is **expressive but disciplined**, mirroring ChatGPT’s conversational clarity.
* Persona creation feels **alive and responsive**, not like filling forms.
* Colors and typography emphasize **creativity within structure**.
* Every pixel reinforces the illusion that ChatGPT itself is helping the user craft “digital personalities.”

---
