# SignalForge AI — UI/UX Design System

## Design Philosophy

SignalForge AI should feel like a premium, modern SaaS dashboard. Clean, data-rich, professional. Not flashy — functional beauty. Think Linear, Vercel Dashboard, or Notion meets a CRM.

---

## Color System

### Brand Colors
```css
/* Primary — Deep Blue/Indigo (trust, professionalism) */
--primary: hsl(234, 89%, 64%);          /* #5B6CF0 */
--primary-hover: hsl(234, 89%, 56%);
--primary-foreground: hsl(0, 0%, 100%);

/* Accent — Teal/Cyan (growth, AI, technology) */
--accent: hsl(172, 66%, 50%);           /* #2BC4A8 */
--accent-hover: hsl(172, 66%, 42%);

/* Success */
--success: hsl(142, 71%, 45%);          /* #22C55E */
/* Warning */
--warning: hsl(38, 92%, 50%);           /* #F59E0B */
/* Error */
--error: hsl(0, 84%, 60%);             /* #EF4444 */
```

### Dark Mode (Default)
```css
--background: hsl(224, 28%, 8%);        /* #0F1117 */
--card: hsl(224, 24%, 12%);             /* #181B26 */
--card-hover: hsl(224, 24%, 15%);
--border: hsl(224, 20%, 18%);           /* #252A36 */
--text-primary: hsl(0, 0%, 95%);        /* #F2F2F2 */
--text-secondary: hsl(224, 10%, 55%);   /* #858B9A */
--text-muted: hsl(224, 10%, 40%);
--sidebar: hsl(224, 28%, 6%);           /* #0B0D13 */
```

### Light Mode
```css
--background: hsl(0, 0%, 98%);          /* #FAFAFA */
--card: hsl(0, 0%, 100%);              /* #FFFFFF */
--card-hover: hsl(0, 0%, 97%);
--border: hsl(0, 0%, 90%);             /* #E5E5E5 */
--text-primary: hsl(224, 28%, 12%);     /* #181B26 */
--text-secondary: hsl(224, 10%, 45%);
--text-muted: hsl(224, 10%, 65%);
--sidebar: hsl(0, 0%, 96%);
```

---

## Typography

### Font Family
```css
/* Primary: Inter — clean, modern, excellent readability */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

/* Monospace: JetBrains Mono — for scores, code, data */
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&display=swap');

body {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
}

code, .mono {
  font-family: 'JetBrains Mono', monospace;
}
```

### Font Scale
```
h1: 30px / 700 / -0.02em    — Page titles
h2: 24px / 600 / -0.01em    — Section headers
h3: 20px / 600               — Card titles
h4: 16px / 600               — Sub-section titles
body: 14px / 400              — Default text
small: 12px / 400             — Captions, timestamps
label: 12px / 500 / uppercase — Form labels
score: 32px / 700 / mono     — Lead scores, big numbers
```

---

## Layout Structure

### Overall Layout
```
┌──────────────────────────────────────────────────────────┐
│ ┌──────────┐ ┌──────────────────────────────────────────┐│
│ │          │ │ Header                                    ││
│ │          │ │ [Page Title]              🔔 [User Menu]  ││
│ │ Sidebar  │ ├──────────────────────────────────────────┤│
│ │          │ │                                           ││
│ │ Logo     │ │                                           ││
│ │ ────     │ │           Main Content Area               ││
│ │ 🏠 Home  │ │                                           ││
│ │ 📋 Camp. │ │        (page-specific content)            ││
│ │ 📊 Pipe. │ │                                           ││
│ │ ✅ Tasks │ │                                           ││
│ │ 📈 Analy │ │                                           ││
│ │          │ │                                           ││
│ │ ────     │ │                                           ││
│ │ ⚙️ Sett. │ │                                           ││
│ └──────────┘ └──────────────────────────────────────────┘│
└──────────────────────────────────────────────────────────┘
```

### Sidebar
- Width: 240px (desktop), collapsible to 64px (icons only)
- Background: `--sidebar` color
- Logo at top
- Navigation items with icons and labels
- Active item highlighted with `--primary` left border
- Settings at bottom
- User avatar + name at very bottom

### Header
- Height: 64px
- Page title (h1 or breadcrumbs)
- Right side: search bar, notification bell with badge, user dropdown menu

### Content Area
- Max width: 1400px
- Padding: 24px (desktop), 16px (tablet)
- Background: `--background`

---

## Component Specifications

### Stat Cards (Dashboard)
```
┌────────────────────┐
│ 📊  Total Leads    │  ← icon + label (text-secondary)
│                     │
│     125             │  ← big number (h2, font-mono)
│  ↑ +12 this week   │  ← trend indicator (success/error color)
└────────────────────┘

Specs:
- Card background: --card
- Border: 1px solid --border
- Border radius: 12px
- Padding: 20px
- Hover: slight elevation (shadow), border glow
- Grid: 4 cards in a row on desktop, 2 on tablet, 1 on mobile
```

### Lead Table
```
┌────────────────────────────────────────────────────────────────────┐
│ [Search 🔍] [Industry ▼] [Stage ▼] [Score ▼] [Actions ▼]         │
├────────────────────────────────────────────────────────────────────┤
│  ⭐4.2 │ Sharma Coaching   │ Nagpur │ 85 │ Qualified │ 📅 Oct 26 │
│  ⭐3.8 │ Mathur Academy    │ Nagpur │ 72 │ Contacted │ 📅 Oct 25 │
│  ⭐4.5 │ Elite IIT Coaching│ Nagpur │ 91 │ Interested│ 📅 Oct 24 │
├────────────────────────────────────────────────────────────────────┤
│ Showing 1-20 of 42 leads                    [< 1 2 3 >]          │
└────────────────────────────────────────────────────────────────────┘

Specs:
- Use shadcn Table component
- Alternating row subtle highlight
- Clickable rows → navigate to lead detail
- Score column: color-coded badge (green ≥80, yellow ≥60, red <60)
- Stage column: colored badge per stage
- Sortable columns (click header)
- Filters: dropdown filters above table
- Pagination: bottom of table
```

### Score Badge
```
Score ≥ 80: Green badge, "Excellent"    → bg-success/10, text-success
Score ≥ 60: Yellow badge, "Good"        → bg-warning/10, text-warning
Score ≥ 40: Orange badge, "Fair"        → bg-orange/10, text-orange
Score < 40: Red badge, "Low"            → bg-error/10, text-error
```

### Pipeline Stage Badges
```
discovered:        Gray        ○
research_pending:  Gray        ◔
researched:        Blue        ◑
qualified:         Indigo      ◕
contacted:         Cyan        ●
followup_due:      Yellow      ⟳
replied:           Teal        ↩
interested:        Green       ★
meeting_scheduled: Purple      📅
proposal_sent:     Violet      📄
negotiation:       Orange      🤝
won:               Green fill  🎉
closed_lost:       Red         ✕
not_interested:    Gray        ✕
no_response:       Gray dim    —
opted_out:         Red dim     🚫
```

### Lead Detail Page Layout
```
┌──────────────────────────────────────────────────────────────┐
│ ← Back to Campaign                                           │
│                                                               │
│ ┌─────────────────────────────────────────────────────────┐  │
│ │ BUSINESS HEADER                                         │  │
│ │ [Business Name]               [Score: 85] [Stage: ▼]   │  │
│ │ ⭐4.2 (87) │ 📍 Location │ 📞 Phone │ 🌐 Website     │  │
│ └─────────────────────────────────────────────────────────┘  │
│                                                               │
│ ┌─ Tabs ─────────────────────────────────────────────────┐   │
│ │ [Analysis] [Audit] [WhatsApp] [Tasks] [Activity]       │   │
│ └─────────────────────────────────────────────────────────┘   │
│                                                               │
│ ┌─ TAB: Analysis ─────────────────────────────────────────┐  │
│ │ 📝 Business Summary                                     │  │
│ │ "Sharma Coaching is a coaching institute..."             │  │
│ │                                                          │  │
│ │ ✅ Strengths                                             │  │
│ │ • Good Google rating (4.2 stars)                        │  │
│ │ • Website exists with valid SSL                         │  │
│ │                                                          │  │
│ │ ⚠️ Opportunities                                        │  │
│ │ ┌─────────────────────────────────────────────────────┐ │  │
│ │ │ Mobile layout overflow          [VERIFIED ✅]       │ │  │
│ │ │ Evidence: 240px overflow detected in mobile test    │ │  │
│ │ │ Impact: Mobile visitors may find page hard to view  │ │  │
│ │ │ Recommendation: Fix responsive CSS                  │ │  │
│ │ └─────────────────────────────────────────────────────┘ │  │
│ │ ┌─────────────────────────────────────────────────────┐ │  │
│ │ │ No inquiry form                 [VERIFIED ✅]       │ │  │
│ │ │ Evidence: No <form> elements found                  │ │  │
│ │ │ Impact: Students can't register online              │ │  │
│ │ │ Recommendation: Add student inquiry form            │ │  │
│ │ └─────────────────────────────────────────────────────┘ │  │
│ │                                                          │  │
│ │ 💡 Recommended Service: Website Redesign                │  │
│ │ 🎯 Pitch Angle: "Fix mobile issues + add inquiry form" │  │
│ │ 📊 Confidence: High                                     │  │
│ └──────────────────────────────────────────────────────────┘  │
│                                                               │
│ ┌─ TAB: Audit ────────────────────────────────────────────┐  │
│ │ ┌──────────────┐ ┌──────────────┐                       │  │
│ │ │  Desktop     │ │   Mobile     │  ← Screenshot tabs    │  │
│ │ │  [Image]     │ │   [Image]    │                       │  │
│ │ └──────────────┘ └──────────────┘                       │  │
│ │                                                          │  │
│ │ Lighthouse Scores:                                       │  │
│ │ [🟢 71 Perf] [🟡 62 SEO] [🟢 80 A11y] [🟡 67 BP]     │  │
│ │                                                          │  │
│ │ Findings:                                                │  │
│ │ 🔴 Critical: 0  🟠 High: 1  🟡 Medium: 2  🔵 Low: 1  │  │
│ │ • Mobile overflow (High)                                 │  │
│ │ • No contact form (Medium)                               │  │
│ │ • 2 broken links (Medium)                                │  │
│ │ • Missing meta description (Low)                         │  │
│ └──────────────────────────────────────────────────────────┘  │
│                                                               │
│ ┌─ TAB: WhatsApp ─────────────────────────────────────────┐  │
│ │ ┌─ Conversation ──────────────────────────────────────┐ │  │
│ │ │                                                      │ │  │
│ │ │ [Right-aligned: Sent message]           10:30 AM ✓✓ │ │  │
│ │ │                                                      │ │  │
│ │ │ [Left-aligned: Reply from lead]         11:45 AM    │ │  │
│ │ │                                                      │ │  │
│ │ └──────────────────────────────────────────────────────┘ │  │
│ │                                                          │  │
│ │ ┌─ Draft Message ─────────────────────────────────────┐ │  │
│ │ │ [Editable text area with AI-generated message]      │ │  │
│ │ │                                                      │ │  │
│ │ │ [ ✏️ Regenerate ]  [ ✅ Approve & Send ]  [ Skip ]  │ │  │
│ │ └──────────────────────────────────────────────────────┘ │  │
│ └──────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

### Kanban Board
```
┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
│QUALIFIED │ │CONTACTED │ │ REPLIED  │ │INTERESTED│ │   WON    │
│ (12)     │ │ (8)      │ │ (3)      │ │ (2)      │ │ (1)      │
│          │ │          │ │          │ │          │ │          │
│┌────────┐│ │┌────────┐│ │┌────────┐│ │┌────────┐│ │┌────────┐│
││Sharma  ││ ││Elite   ││ ││Gupta   ││ ││Mehta   ││ ││Patel   ││
││⭐4.2   ││ ││⭐4.5   ││ ││⭐3.9   ││ ││⭐4.1   ││ ││⭐4.3   ││
││85 pts  ││ ││91 pts  ││ ││78 pts  ││ ││82 pts  ││ ││88 pts  ││
││Oct 26  ││ ││Oct 25  ││ ││Oct 24  ││ ││Oct 23  ││ ││Oct 22  ││
│└────────┘│ │└────────┘│ │└────────┘│ │└────────┘│ │└────────┘│
│┌────────┐│ │┌────────┐│ │          │ │          │ │          │
││Mathur  ││ ││...     ││ │          │ │          │ │          │
││⭐3.8   ││ │└────────┘│ │          │ │          │ │          │
││72 pts  ││ │          │ │          │ │          │ │          │
│└────────┘│ │          │ │          │ │          │ │          │
└──────────┘ └──────────┘ └──────────┘ └──────────┘ └──────────┘

Specs:
- Horizontal scroll if many columns
- Drag & drop cards between columns (use @dnd-kit or similar)
- Column header: stage name + count badge
- Card: business name, rating, score, last activity date
- Click card → navigate to lead detail
- Column colors match stage badge colors
```

### WhatsApp Chat Bubble
```
Outbound (right-aligned):
┌──────────────────────────────────┐
│ Hi, I noticed Sharma Coaching's  │ ← message text
│ website has mobile issues...     │
│                                  │
│                   10:30 AM ✓✓ 🟢│ ← time + status
└──────────────────────────────────┘

Inbound (left-aligned):
┌──────────────────────────────────┐
│ Yes, interested. What's the     │
│ cost?                            │
│                                  │
│ 11:45 AM                        │
│ [🟢 Interested]                 │ ← AI classification badge
└──────────────────────────────────┘

Status icons:
✓   = Sent (single gray tick)
✓✓  = Delivered (double gray tick)
✓✓ 🟢 = Read (double blue tick)
❌  = Failed (red X)
```

### Lighthouse Score Display
```
┌────┐ ┌────┐ ┌────┐ ┌────┐
│ 45 │ │ 62 │ │ 71 │ │ 67 │
│    │ │    │ │    │ │    │
│Perf│ │SEO │ │A11y│ │ BP │
└────┘ └────┘ └────┘ └────┘

Score colors:
0-49:   Red circle    (#EF4444)
50-89:  Orange circle (#F59E0B)
90-100: Green circle  (#22C55E)

Use circular progress indicator (ring)
Number in center, label below
```

### Campaign Form
```
Specs:
- Multi-step form OR single long form with sections
- Sections: Target Business, Your Service, Opportunity Signals, WhatsApp Settings
- Industry selector: searchable dropdown with icons
- Location: text input with city suggestions
- Signals: checkbox group with descriptions
- WhatsApp settings: toggles and number inputs
- Save Draft button (always visible)
- Start Discovery button (primary action, bottom)
- Form validation: inline errors, real-time
```

---

## Animations & Interactions

### Micro-animations
```css
/* Card hover */
.card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  border-color: var(--primary);
  transition: all 0.2s ease;
}

/* Button press */
.button:active {
  transform: scale(0.98);
  transition: transform 0.1s ease;
}

/* Score counter (count up animation) */
@keyframes countUp {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Page transitions */
.page-enter {
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Progress bar */
.progress-bar {
  transition: width 0.5s ease;
  background: linear-gradient(90deg, var(--primary), var(--accent));
}

/* Pipeline card drag */
.card-dragging {
  opacity: 0.8;
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.2);
  transform: rotate(2deg);
}

/* Notification bell shake */
@keyframes bellShake {
  0%, 100% { transform: rotate(0); }
  25% { transform: rotate(15deg); }
  75% { transform: rotate(-15deg); }
}
```

### Loading States
- Use shadcn Skeleton component for all loading states
- Show skeleton matching the layout of actual content
- Discovery progress: animated progress bar with percentage
- Audit progress: spinning icon with "Auditing website..." text
- AI analysis: typing indicator dots "Analyzing..."

### Empty States
- Friendly illustration or icon
- Descriptive message
- Clear CTA button
- Example: "No campaigns yet" + "Create your first campaign" button

### Toast Notifications
- Use shadcn Toast for transient notifications
- Position: bottom-right
- Auto-dismiss after 5 seconds
- Types: success (green), error (red), warning (yellow), info (blue)

---

## Responsive Breakpoints

```css
/* Mobile first approach */
/* sm: 640px   — small tablets */
/* md: 768px   — tablets */
/* lg: 1024px  — small desktops */
/* xl: 1280px  — desktops */
/* 2xl: 1536px — large desktops */

/* Sidebar: hidden on mobile, icon-only on tablet, full on desktop */
/* Tables: horizontal scroll on mobile */
/* Kanban: horizontal scroll always */
/* Stats cards: 1 col mobile, 2 col tablet, 4 col desktop */
/* Lead detail tabs: stacked on mobile, horizontal on desktop */
```

---

## shadcn/ui Components to Install

```bash
npx shadcn@latest add button
npx shadcn@latest add card
npx shadcn@latest add table
npx shadcn@latest add tabs
npx shadcn@latest add badge
npx shadcn@latest add input
npx shadcn@latest add textarea
npx shadcn@latest add select
npx shadcn@latest add dialog
npx shadcn@latest add dropdown-menu
npx shadcn@latest add progress
npx shadcn@latest add skeleton
npx shadcn@latest add toast
npx shadcn@latest add form
npx shadcn@latest add label
npx shadcn@latest add checkbox
npx shadcn@latest add switch
npx shadcn@latest add separator
npx shadcn@latest add avatar
npx shadcn@latest add tooltip
npx shadcn@latest add sheet          # mobile sidebar
npx shadcn@latest add command        # search
npx shadcn@latest add popover
npx shadcn@latest add scroll-area
```

### Additional Libraries
```bash
npm install @dnd-kit/core @dnd-kit/sortable  # Kanban drag-and-drop
npm install recharts                          # Charts for analytics
npm install lucide-react                      # Icons
npm install date-fns                          # Date formatting
npm install next-themes                       # Dark/light mode
```
