ch# SignalForge AI: UI/UX Specification

**Save as `docs/UI-UX.md`.** For anything visual, this file overrides `docs/design.md`
(its indigo/teal palette, Inter font, emoji icons, and rainbow stage colors are
replaced here). `design.md` is still fine for page lists and component names.

The AI must read this file before building or changing any UI.

---

## 1. Design intent

**Who uses it:** a freelancer or small agency owner in India, working through a list
of leads for hours. They read a lot, compare evidence, and make a judgment call on
every message before it goes out.

**What it must feel like:** a calm, precise working tool. Trustworthy, quick to scan,
easy on the eyes after two hours. It should feel like software made by a careful team
for one specific job, not a generic dashboard template.

**The one memorable thing:** *evidence*. The product's promise is that every claim is
backed by something measured. So the lead page shows the website's real screenshots
next to the measured findings, and the lead score is shown as an itemised ledger, not
a single flashy number. Everything else stays quiet so these two things stand out.

**Principles**
1. Show what the user needs to decide next, not everything we know.
2. Real data only. An honest empty state beats a decorated fake one.
3. Structure carries meaning. A line, a mark, or a colour exists because it tells the
   user something.
4. Every blocked action says why it is blocked.
5. Never make the user wonder whether something was sent.

---

## 2. No fake data. Ever.

This is a hard rule for the AI writing the code.

- **No sample, demo, placeholder, or seeded data in any component or page.** No fake
  businesses, people, phone numbers, scores, charts, messages, or statistics.
- **No lorem ipsum, no "John Doe", no "Acme", no "example.com".**
- **No hardcoded arrays of leads, campaigns, or metrics in the frontend.** All data
  comes from the backend API. Test data lives only in `tests/` or a dev database.
- **Input placeholders describe the format, not an example record.** Good: "City or
  area". Bad: a made-up business name.
- **A new account shows zeros and empty states.** Counts display `0`. Charts do not
  render until there is data to plot; they show a short explanation instead.
- **Missing fields are labelled, not invented or left blank:** show "Not listed" in
  muted text (for phone, website, email, rating).
- **No marketing filler inside the app:** no fake testimonials, user counts, or
  "trusted by" strips.
- Before finishing any UI task the AI must search the code for: `lorem`, `John`,
  `Acme`, `example.com`, `foo`, `dummy`, `sample`, `mock` (outside tests), and large
  hardcoded arrays, and remove them.

---

## 3. Design tokens

Define these once in `globals.css` as CSS variables and map them to the shadcn
variable names (`--background`, `--foreground`, `--primary`, `--muted-foreground`,
`--border`, `--ring`, `--destructive`). Components use tokens only. **No hex codes
inside components.**

### 3.1 Colour

Light theme is the default. The app follows the system setting, and the user can
override it from the user menu. Dark is fully supported.

| Token | Light | Dark | Use |
|---|---|---|---|
| `paper` (page background) | `#F4F6F7` | `#0F161D` | App background |
| `surface` | `#FFFFFF` | `#16202A` | Tables, panels, dialogs, inputs |
| `ink` (text) | `#17212B` | `#E6EBEF` | Primary text |
| `ink-soft` (secondary text) | `#556270` | `#9AA7B3` | Secondary text, metadata |
| `line` (borders, dividers) | `#D9DFE4` | `#26333F` | All hairlines |
| `petrol` (primary) | `#0E5A6B` | `#5BB5C8` | Primary buttons, links, focus, score fill |
| `petrol-soft` | `#E3F0F3` | `#15323A` | Selected rows, subtle highlights |
| `good` / `good-soft` | `#2B7A4F` / `#E4F2EA` | `#62C08A` / `#15291F` | Verified, won, delivered |
| `caution` / `caution-soft` | `#8F5A07` / `#FAF0DC` | `#E0A94A` / `#33280F` | Medium severity, warnings, quiet hours |
| `problem` / `problem-soft` | `#B0352A` / `#FBE9E7` | `#F08A7F` / `#3A1A17` | Critical issues, failures, opt-outs |

Rules:
- Text on any background must meet **WCAG AA (4.5:1)**. Check every pair with a
  contrast checker before shipping and adjust the hex if a pair fails.
- **No gradients. No glassmorphism or blur. No coloured glows.**
- **No pure black or pure white text.**
- Colour never carries meaning alone: every status also has a text label or icon.
- One accent only (`petrol`). Do not add a second brand colour.

### 3.2 Typography

Two families, each with one clear job. Load with `next/font` (self-hosted, no layout
shift).

| Role | Font | Used for |
|---|---|---|
| Interface | **Hanken Grotesk** | Everything: navigation, tables, forms, buttons, body text |
| Reading | **Source Serif 4** | Only two places: the business name on the lead page, and the AI-written summary text |

Why: Google data includes business names in Devanagari (Hindi/Marathi). Set fallbacks
to `Noto Sans Devanagari` (sans) and `Noto Serif Devanagari` (serif), and test a
Devanagari name in tables and headers.

| Style | Size / weight / line height |
|---|---|
| Page title | 24 / 600 / 1.25, letter-spacing -0.01em |
| Lead name (serif) | 28 / 600 / 1.2 |
| Section heading | 16 / 600 / 1.3 |
| Body | 14 / 400 / 1.5 |
| AI summary (serif) | 16 / 400 / 1.65, max width 68 characters |
| Table text | 13 / 400 / 1.4 |
| Caption, timestamps | 12 / 400 / 1.4 |
| Field labels | 13 / 500, **sentence case** |
| Score numeral | 28 / 600 |

Rules:
- All numbers use `font-variant-numeric: tabular-nums` so columns line up.
- **No ALL CAPS labels. No letter-spaced eyebrow text above headings.** No monospace
  for labels.
- Do not highlight a single word in a heading with a different colour or italics.
- Paragraph line length under 80 characters.

### 3.3 Shape, space, depth

- **Spacing** is a 4px base: 4, 8, 12, 16, 24, 32, 48.
- **Radius depends on the element, not one value everywhere:**
  controls (buttons, inputs) 6px, panels 8px, dialogs 12px, status chips fully
  rounded, screenshots 4px.
- **Do not put everything in a card.** Group content with spacing and 1px `line`
  dividers. Use a bordered panel only when content must read as a separate unit
  (a draft message, a finding, a form section).
- **Shadows only on things that float:** menus, popovers, dialogs, and a card being
  dragged. Never on static panels. Override the shadcn defaults that add shadows.
- Content max width 1280px. Tables may use full width.

### 3.4 Icons

- `lucide-react` only, 16px in buttons and rows, 18px in navigation, stroke width 1.5,
  one consistent style.
- **No emoji anywhere in the interface** (this replaces the emoji in `design.md`).
- **No sparkle or magic-wand icons for AI features.** AI content is labelled with
  words (see 5.7).

### 3.5 Motion

- Nothing animates on page load. No staggered fade-ins. No hover lift on cards.
- Motion appears only as a response to something the user did, or to show real
  progress: a dialog opening, a drawer sliding, a card being dragged, a toast arriving,
  a progress bar advancing.
- Durations 120 to 200ms, ease-out. Respect `prefers-reduced-motion` (turn all
  transitions off).
- Loading uses skeletons that match the final layout. Spinners only inside buttons
  while an action runs.

---

## 4. App shell and navigation

```
+----------------+---------------------------------------------------+
| SignalForge    |  Page title                     Bell   User menu  |
|                +---------------------------------------------------+
| Today          |                                                   |
| Campaigns      |                                                   |
| Pipeline       |                  Page content                     |
| Tasks          |                                                   |
| Analytics      |                                                   |
|                |                                                   |
| Templates      |                                                   |
| Settings       |                                                   |
+----------------+---------------------------------------------------+
```

- Sidebar 224px, `surface` background, 1px right `line`. Text labels with small line
  icons. The active item has a `petrol-soft` background and `petrol` text (not a
  decorative left bar).
- Name the first item **Today** (not "Home" or "Dashboard"): it is the user's work
  queue.
- **Templates** is a real page (WhatsApp template list with approval status). Settings
  holds profile and the suppression list.
- Header is 56px: page title on the left, notification bell and user menu on the right.
  **No global search box in V1.** Add it only when there is enough data to need it.
- Notification bell opens a popover list of real events with an unread dot. Empty state:
  "No notifications."
- User menu: profile, theme (System, Light, Dark), sign out.
- Under 1024px the sidebar collapses to an icon rail. Under 768px it becomes a sheet
  opened from a menu button.
- Breadcrumbs only on detail pages: Campaigns / campaign name / lead name.

---

## 5. Core components

### 5.1 Buttons

- One **primary** button per screen section (`petrol` fill). Secondary = outlined.
  Tertiary = text only. Destructive = `problem` text on outline; filled only inside a
  confirmation dialog.
- Label says exactly what happens: "Start discovery", "Approve and send", "Save
  changes". Never "Submit", "OK", or "Click here".
- While running, the button shows a spinner and the active-voice label ("Starting...")
  and stays the same width.
- Disabled buttons always have a visible reason (see 5.8).

### 5.2 Status chips (pipeline stage)

Sixteen stages must not become sixteen colours. Chips are an outlined pill with a small
dot and the stage name in words. Four tones:

| Tone | Stages |
|---|---|
| Neutral (grey dot) | Discovered, Researching, Researched |
| Petrol (petrol dot) | Qualified, Contacted, Follow-up due, Replied |
| Good (green dot; Won gets a check mark) | Interested, Meeting scheduled, Proposal sent, Negotiation, Won |
| Closed (muted text, grey or red dot) | Not interested, No response, Closed lost, Opted out |

Display names are sentence case with spaces, never the database value
(`followup_due` becomes "Follow-up due").

### 5.3 Score ledger (the signature element)

The lead score is never just a coloured number.

```
Lead fit   86 of 100                      Qualifies from 60
[=========================================|=======---]
 Industry 20/20   Location 15/15   Website issues 11/25
 Evidence 15/15   Contact 10/10    Phone 10/10   Rating 5/5
```

- A horizontal bar fills in `petrol` up to the score, with a thin tick at the qualify
  line (60). Below 60 the fill is `ink-soft` (grey), because the meaning is "qualifies
  or not", not good or bad.
- Under it, the seven components as `earned/max` with a short plain-language reason on
  expand ("Mobile layout overflows by 240 px", "No email found on the site").
- In tables the score is a number plus a small 48px bar. Sortable.
- A lead with no valid phone shows a note "No phone number: cannot be messaged on
  WhatsApp" next to the score, and the chip does not advance to Qualified.
- Text under the ledger: "This shows how well the lead fits your campaign. It is not a
  chance of winning the deal."

### 5.4 Findings and evidence

Each finding is a row, not a card:

```
| Mobile layout overflows by 240 px               Verified by audit     |
| Tested 12 Oct 2026, https://...    375 px wide                [View]  |
```

- A 3px left edge shows severity (Critical and High use `problem`, Medium `caution`,
  Low `ink-soft`) and the severity is also written as a word.
- Verification label with icon, always in words: "Verified by audit",
  "Not verified", "Contradicted by audit".
- "View" opens a side drawer with the full evidence: the measured value, the tested
  URL, the timestamp, and the screenshot if one exists.
- Screenshots: desktop and mobile shown side by side in plain flat frames (4px
  radius, 1px `line`, no fake browser chrome or phone mockup). Click to enlarge in a
  dialog with the capture time.
- Possible-impact text is worded as a possibility, never as proof ("Some mobile
  visitors may find parts of the page hard to see").

### 5.5 Tables

- Row height 44px, 13px text, sticky header, 1px bottom `line` per row, no zebra
  stripes, hover shows `petrol-soft`.
- Text columns left-aligned, number columns right-aligned.
- Long text truncates with the full value in a tooltip. Never wrap names into three
  lines.
- Sorting and filters are in the URL query string so a reload or shared link keeps
  them.
- Pagination shows "Showing 1 to 25 of N" with real counts. Rows per page: 25, 50.
- Bulk selection: a bar appears with the count and actions ("Audit 12 leads").

### 5.6 Forms

- Labels above fields, sentence case. Help text under the field in `ink-soft`.
- Validate on blur and on submit. The error sits under the field in `problem`, with an
  icon, and says how to fix it ("Enter a city or area").
- Keep the user's input on error. Never clear a form.
- Long forms are divided into titled sections on one page (not a multi-step wizard),
  with a sticky footer holding the actions.
- Required fields are marked with the word "Required" in the label only when most
  fields are optional; otherwise mark the optional ones "Optional".

### 5.7 AI-written content

- Mark it plainly: a small caption "Written by AI from the audit results" under the
  summary. No sparkle icons, no gradient borders.
- AI summary uses the serif style. Opportunities are listed with their verification
  label (5.4).
- If confidence is Low, show "Low confidence: limited evidence found" and highlight
  which evidence is missing.
- Message drafts are always editable. Never show AI text in a state that looks
  final or already sent.

### 5.8 Blocked actions (important)

When an action is unavailable, the button is disabled **and a line next to it says
why**, with the way out if there is one:

| Reason | Message shown |
|---|---|
| Lead opted out | "This number opted out on 12 Oct. It cannot be messaged." |
| Quiet hours | "Quiet hours until 9:00 am. [Schedule for 9:00 am]" |
| Daily limit reached | "Daily send limit reached (50). Resets at midnight." |
| Budget used up | "Campaign budget used. [Raise budget]" |
| Template not approved | "This template is waiting for approval." |
| No phone | "No phone number on this lead." |
| Already sent | "Already sent on 12 Oct, 4:10 pm." |

### 5.9 Dialogs, toasts, confirmations

- Confirm only what cannot be undone. Deleting a campaign: the dialog lists what will
  be removed with real counts ("42 leads, 38 audits, 12 messages") and the user types
  the campaign name to confirm.
- Reversible actions (moving a stage, completing a task) do not ask; they show a toast
  with **Undo** for 6 seconds.
- Toast text repeats the action's verb: button "Save changes", toast "Changes saved".
  Use `sonner`. Bottom right on desktop. Errors stay until dismissed; success clears
  after 4 seconds.
- **Sending a WhatsApp message always goes through a preview step** (see 6.7).

---

## 6. Pages

Build each page in the stage where its data exists. Do not create pages or tabs ahead
of their backend.

### 6.1 Login and signup

- Centred single column, 400px wide, on `paper`. Product name, the form, a Google
  button, and a link to the other page. Nothing else: no hero image, no feature list,
  no testimonials.
- Fields: email, password (with show/hide). Signup adds name. Password rules are shown
  as the user types.
- Errors from Supabase are translated: "Email or password is incorrect.", "Check your
  email to confirm your account."
- After signup with email confirmation on, show a plain confirmation screen with the
  address used and a "Resend email" button.
- Forgot password is a link under the password field.

### 6.2 Today (home)

Purpose: tell the user what to do next, in order of importance.

```
Today
-----------------------------------------------------------------
 3 replies waiting     5 drafts to approve     2 follow-ups due     1 task overdue
-----------------------------------------------------------------
 Needs your attention                         (list, newest first)
  [Replied]   Business name . "Reply preview text"          2 h ago
  [Draft]     Business name . Follow-up 1 ready             Approve
 ...
-----------------------------------------------------------------
 Campaigns                                     (small table: name, stage progress, leads)
```

- The four counts are a single text row with dividers, each one a link to the filtered
  list. Not four boxes with big numbers, trend arrows, or sparklines.
- The attention list is a real work queue built from replies, drafts, due follow-ups,
  and tasks.
- **First-time state (no campaigns):** the page shows one short panel: "Create your
  first campaign to start finding leads." with a primary "New campaign" button and a
  three-line plain explanation of the flow. The checklist is derived from real state
  (profile completed, campaign created, discovery run, template approved) and ticks
  itself off.
- **Nothing to do state:** "Nothing needs your attention right now."

### 6.3 Campaigns list

- Table: name, industry, location, status chip, leads, last activity, spend vs budget.
- Primary button: "New campaign". Row click opens the campaign.
- Empty: "No campaigns yet." + "New campaign".
- Status labels in words: Draft, Finding leads, Leads found, Auditing, Active, Paused,
  Completed.

### 6.4 New campaign form

One page, four titled sections, sticky footer with "Save draft" (secondary) and
"Start discovery" (primary).

1. **Who to find:** industry (searchable select with the 19 templates plus "Other,
   type your own"), city or area, optional keywords, how many leads, minimum rating.
   When an industry is chosen, show a short real summary from its template: "We will
   check: online menu, table booking, delivery links..." (content from
   `industry-templates.md`, not invented).
2. **What you offer:** service dropdown.
3. **What to look for:** checkboxes for opportunity signals, each with a one-line
   explanation of what is checked.
4. **Messaging and limits:** follow-up gap, maximum follow-ups, quiet hours (default
   9:00 pm to 9:00 am IST), **budget in rupees**. Show a warning in `caution` when the
   budget is empty: "No budget set. Spending will not be capped."
   Do not show an auto-send toggle in V1: every message is approved by hand.

### 6.5 Campaign detail

- Header: campaign name, status chip, edit, pause or resume.
- **Progress strip** (real status, not decoration): Discovery, Audit, Analysis, Drafts,
  each with a done/total count. Example of the format: "Audit 18 of 42". The current
  step is highlighted in `petrol`.
- During discovery: a progress bar with "Searched 3 of 6 queries, 31 leads found" and
  the cost so far. Updates by polling every 3 seconds. A "Pause" action is available.
  If it fails: what failed, whether leads found so far are kept, and a "Retry" button.
- Lead table below with filters: score range, stage, has website, has phone, search by
  name. Default sort: score, highest first. Bulk actions: "Audit selected", "Analyze
  selected", "Create drafts".
- Cost panel: spent vs budget with a thin bar, turning `caution` at 80%.

### 6.6 Lead detail (the main page)

```
Campaigns / Campaign name / Lead name
Lead name (serif)                                     [Stage chip v]
Category . Address . Rating (n reviews) . Phone . Website
-----------------------------------------------------------------------
 Score ledger (5.3)
-----------------------------------------------------------------------
 LEFT (about 62%)                          | RIGHT (about 38%, sticky)
                                           |
 Summary (serif, AI-labelled)              | Next step
 Opportunities (with verification)         |  (one clear action for this lead)
 Findings (5.4)                            |
 Screenshots: desktop | mobile             | Conversation
 Lighthouse: four scores                   |  (messages, draft, window status)
                                           |
                                           | Tasks
                                           | Activity
```

- The right column keeps messaging in view while the user reads evidence.
- **Next step panel** shows exactly one primary action chosen from real state:
  "Start audit", "Run analysis", "Create draft", "Review and send draft", "Reply to
  message", "Schedule follow-up", or "Nothing to do".
- Lighthouse: four plain numbers (Performance, SEO, Accessibility, Best practices)
  each with a short bar. Colour by threshold: under 50 `problem`, 50 to 89 `caution`,
  90 and above `good`, always with the number. If Lighthouse failed: "Performance test
  did not run for this site."
- No website: the audit section reads "No website found for this business" with the
  evidence that supports it. It is not an error.
- Under 1024px, the right column moves below the left, and a sticky bottom bar shows
  the Next step action.
- Mobile (under 640px): single column, order: header, Next step, score, conversation,
  summary, findings, screenshots, tasks.

### 6.7 Message draft and conversation

**Draft review (the moment before sending)**

- Show the approved template with fixed text in normal ink and the AI-filled variables
  in `petrol-soft` highlights, so the user sees exactly which words are theirs to edit.
- Show a preview as it will appear on the lead's phone: a plain bubble, no copied
  WhatsApp branding.
- Under it: the recipient (name and formatted number), template name and its approval
  status, the evidence the message cites (linked to the finding), and estimated cost in
  rupees.
- Actions: "Regenerate", "Save draft", and primary "Approve and send". Blocked states
  follow 5.8.
- After sending, the draft is replaced in place by a sent message with status, never by
  a toast alone.

**Conversation**

- Newest at the bottom. Outbound right, inbound left, neutral colours (outbound
  `petrol-soft`, inbound `surface` with a `line` border).
- Status is words and time under each outbound message: "Sent 4:10 pm", "Delivered",
  "Read". Failed: `problem` text with the provider reason and "Retry".
- Inbound messages show the AI classification as a small chip ("Interested",
  "Not interested") with the confidence; Low confidence shows "Needs your review".
- **24-hour window banner above the composer:** "You can send a free-form reply until
  4:10 pm today." or "The 24-hour window has closed. Only approved templates can start
  a new message."
- Opt-out: the thread ends with a system line "Opted out on 12 Oct. No further
  messages will be sent." and the composer is removed.

### 6.8 Pipeline board

The board shows leads that are being worked, not all 16 stages.

- **Board columns (9):** Qualified, Contacted, Follow-up due, Replied, Interested,
  Meeting scheduled, Proposal sent, Negotiation, Won.
- **Closed rail** (collapsed, opened from a "Closed" button): Not interested, No
  response, Closed lost, Opted out.
- Early stages (Discovered, Researching, Researched) live in the campaign lead table.
- Cards are compact: business name, one meta line, score number, last activity.
  Column headers show real counts.
- **Drag rules match the backend:** cards can only be dropped into stages the user sets
  by hand (Meeting scheduled, Proposal sent, Negotiation, Won, Closed lost, Not
  interested). Other columns do not accept drops, and the tooltip says "Moves
  automatically when a message is sent." Opted-out cards cannot be moved at all.
- Dropping into Won or Closed lost asks for an optional note. Every move shows an Undo
  toast.
- Every card also has a "Move to" menu, so the board works with keyboard and touch
  (drag-and-drop is never the only way).
- On phones the board becomes a list grouped by stage.
- Empty column: "No leads here." Empty board: "No leads in your pipeline yet. Leads
  appear here once they are qualified."

### 6.9 Tasks

- Grouped: Overdue, Today, Upcoming, Completed (collapsed).
- Each row: checkbox, task text, lead name (link), due time, priority word.
- Actions: complete (checkbox), snooze (Later today, Tomorrow, Next week, Pick a date).
- Empty: "No open tasks."

### 6.10 Templates

- Table: template name, purpose, status (Draft, Waiting for approval, Approved,
  Rejected), last updated. A rejected template shows the reason from the provider.
- Plain note at the top: "Messages that start a conversation must use an approved
  template. Approval can take a few days."

### 6.11 Analytics

- Build only after real data exists. Until there are sent messages, show: "Analytics
  appear after you send your first messages."
- **Funnel** as horizontal bars: Leads found, Audited, Qualified, Contacted, Replied,
  Interested, Won, each with a count and the conversion from the previous step.
- **Cost** as a table by service in rupees, with cost per qualified lead.
- **Messages:** sent, delivered, read, replied as counts with rates.
- Charts use `recharts` styled with tokens (one `petrol` series, grey for the rest),
  directly labelled values, no legend when a label can sit on the mark, no 3D, no
  gradients. Every chart has its numbers available in a table or text summary.
- Show the date range and let the user change it.

### 6.12 Settings

- Profile: name, company, WhatsApp number, service descriptions.
- Suppression list: a table of opted-out numbers with date and source. Read-only. It
  proves to the user that the safeguard works.

---

## 7. Writing in the interface

- **Sentence case** everywhere. Plain words, active voice, no filler.
- Describe what things do, not how the system works. Say "Sent", not "Dispatched to
  provider". Say "Message could not be delivered", not "Twilio error 63016".
- **One name per thing, used everywhere:** Campaign, Lead, Audit, Analysis, Draft,
  Approve and send, Follow-up, Opted out. Do not mix "Prospect/Lead/Contact".
- **Errors say what happened and what to do.** They never apologise, never say "Oops",
  and are never vague.

| Situation | Message |
|---|---|
| Network down | "Could not reach the server. Check your connection and try again." |
| Audit failed | "This site did not load within 60 seconds. [Retry audit]" |
| Site blocked us | "This site blocked the automated check. You can review it manually." |
| AI returned bad output | "The analysis could not be completed. [Retry]. No credits were charged twice." (only if true) |
| Session expired | "Your session ended. Sign in again to continue." |
| Not found | "This lead does not exist or you do not have access." |

- **Empty states invite one action**, in one or two sentences, with the button:
  "No leads yet. Start discovery to find businesses for this campaign."
- Loading text is specific: "Searching for businesses..." not "Loading...".
- Do not use exclamation marks, emoji, or phrases like "Let's get started!" or "Supercharge".

---

## 8. Data formatting (India)

| Data | Format |
|---|---|
| Money | Rupee sign with Indian grouping (`en-IN`): lakh and crore separators. Costs under 1 rupee show two decimals. |
| Dates | Day, short month, year (12 Oct 2026). Never US order. |
| Times | 12-hour with am/pm in IST. Relative time ("2 h ago") with the exact time on hover. |
| Phone | Stored as E.164. Displayed with country code and the number grouped for reading, as a `tel:` link. |
| Website | Show the domain only, without protocol or trailing slash. Opens in a new tab with `rel="noopener noreferrer"`. |
| Rating | One decimal, review count in brackets. "Not rated" when missing. |
| Large numbers | Full numbers with grouping, no "1.2k" in tables. |

---

## 9. States every screen must handle

| State | Requirement |
|---|---|
| Loading | Skeleton matching the final layout. No blank screen, no layout jump. |
| Empty | One sentence plus one action. No illustration needed. |
| Error | What failed, what to do, a Retry button. The rest of the page still works. |
| Partial | Show what exists (for example a lead with an audit but no analysis yet) with a clear "not run yet" line and its action. |
| Running | Real progress with counts. The user can leave and come back; state comes from the backend. |
| Blocked | Disabled action plus the reason (5.8). |
| Offline / expired | Clear message and a way back to sign in. |

---

## 10. Accessibility and responsive

- Keyboard: every action reachable, logical tab order, visible focus ring (2px
  `petrol`, 2px offset). Never remove outlines.
- Kanban supports keyboard dragging (`@dnd-kit` keyboard sensor) and the "Move to" menu.
- Hit targets at least 40px on touch screens.
- Forms: every input has a label, errors are linked with `aria-describedby`.
- Progress and new messages use `aria-live="polite"`.
- Dialogs trap focus and return it on close.
- Respect `prefers-reduced-motion` and `prefers-color-scheme`.
- Test at 1440px, 1024px and 390px widths. Desktop is the primary target; tablet is
  fully usable; phone is usable for triage (read replies, approve a draft, complete a
  task) but not optimised for heavy table work.
- Tables scroll horizontally inside their own container on small screens, never the
  whole page.

---

## 11. Implementation notes for the AI

- Install shadcn components, then **restyle them with the tokens above**: set radius
  values per element, remove default shadows from cards, and change the base colours.
  Out-of-the-box shadcn styling is recognisable and must not ship as is.
- `next-themes` with the class strategy, `defaultTheme="system"`.
- Tokens live in `globals.css`; Tailwind config reads the variables. No arbitrary hex
  values or arbitrary pixel values in components unless it is a one-off layout
  measurement.
- Use `sonner` for toasts. If a shadcn component listed in `design.md` is deprecated,
  use its replacement.
- Create a small set of shared components once and reuse them: `StageChip`,
  `ScoreLedger`, `FindingRow`, `EvidenceDrawer`, `EmptyState`, `ErrorState`,
  `BlockedReason`, `DataTable`, `ConfirmDialog`. Do not rebuild these per page.
- Formatting helpers (`formatINR`, `formatDate`, `formatPhone`, `formatRelative`,
  `stageLabel`) live in `lib/format.ts` and are the only place formatting happens.
- Stage and enum labels come from one mapping file, never typed inline.

---

## 12. Banned list (the "made by AI" tells)

Do not build any of the following:

- Gradient backgrounds, gradient buttons, gradient text, glow, blur, glass panels.
- A purple-to-blue palette, or a near-black page with a neon accent.
- A cream background with a terracotta accent and decorative serif headings.
- A row of four identical stat cards with a big number, a green arrow, and a sparkline.
- Every section wrapped in the same rounded card with the same soft shadow.
- Emoji used as icons or decoration. Sparkle icons for AI.
- ALL-CAPS tracked-out labels above headings. Numbered "01 / 02 / 03" markers on
  content that is not a real sequence.
- Fade-and-slide-up on every section, hover lift on every card, bouncing or pulsing
  decoration.
- Hero sections, taglines, or marketing copy inside the app.
- Fake charts, fake avatars, fake notification badges, fake progress.
- Generic copy: "Welcome back!", "Oops, something went wrong", "Supercharge your
  outreach", "Get started in seconds".

---

## 13. Definition of done for any UI task

- [ ] Uses only tokens, fonts and components from this file.
- [ ] No sample or fake data (section 2 search has been run).
- [ ] Loading, empty, error, partial and blocked states built and checked.
- [ ] Keyboard works, focus is visible, contrast is AA in light and dark.
- [ ] Checked at 1440, 1024 and 390 px wide, with a Devanagari business name and a
      very long business name.
- [ ] Copy follows section 7 and uses the shared label mappings.
- [ ] Data shown comes from the backend; nothing is hardcoded.
- [ ] No item from the banned list (section 12).

### Review prompt to use after each UI task

```
Read docs/UI-UX.md. Review the UI you just built against it, section by section.
List every violation: fake or hardcoded data, hex colours in components, banned
patterns, missing states, blocked actions without a reason, copy that breaks the
writing rules, accessibility problems. Take screenshots at 1440, 1024 and 390 px if you
can. Then fix every violation and tell me what you changed.
```
