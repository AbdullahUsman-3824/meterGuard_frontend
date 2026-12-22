# Design System

## Design Philosophy

Utility-first mobile UI designed for:
- Readability
- Fast data entry
- Information clarity
- Low cognitive load

The interface should feel:
- Lightweight
- Practical
- Structured
- Calm

Avoid flashy startup aesthetics.

---

# Visual Style

## DO
- Use clean spacing
- Use rounded corners carefully
- Prioritize readable numbers
- Use subtle contrast
- Keep screens compact but breathable

## DO NOT
- Glassmorphism on cards, forms or content (see Floating Bars for the one exception)
- Heavy gradients
- Neon colors
- Excessive shadows
- Oversized cards
- Dribbble-style fake UI

---

# Color Palette

```ts
// Primary
primary = "#36C852"
primaryMuted = "#1E7A32"

// Background
background = "#0D1117"
surface = "#161B22"
surfaceSecondary = "#21262D"

// Text
textPrimary = "#F0F6FC"
textSecondary = "#8B949E"

// Status
success = "#36C852"   // same as primary — consistent
warning = "#D29922"
danger = "#F85149"
```
---

# Typography

## Font Style
Use system font.

## Hierarchy

| Role          | Size | Weight   |
|---------------|------|----------|
| Large Stat    | 32   | SemiBold |
| Section Heading | 20 | SemiBold |
| Card Title    | 16   | Medium   |
| Body          | 14   | Regular  |
| Caption       | 12   | Regular  |

---

# Spacing Scale
```ts
xs  = 4
sm  = 8
md  = 12
lg  = 16
xl  = 24
xxl = 32
```

# Radius Scale
```ts
sm = 8
md = 12
lg = 16
xl = 24
```

---

# Component Rules

## Cards
- Compact
- Minimal shadow
- Strong information hierarchy

## Buttons
- Solid primary actions
- Large tap targets
- Minimal decoration

## Floating Bars
- The bottom tab bar and tab screen headers use frosted glass: `GlassBackground` (expo-blur, theme surface at 70% opacity over the blur)
- Glass is only for bars that float over scrolling content. Cards, stats, charts and forms stay solid so numbers stay readable
- Tab screens pad their scroll content with `useFloatingBars()` so nothing sits behind a bar
- Android shows the tint without blur (expo-blur's Android blur needs each screen wrapped in a BlurTargetView)

## Inputs
- Clear labels
- Numeric keypad for readings
- Large readable values

---

# Dashboard Rules

Dashboard should prioritize:
1. Current consumption
2. Remaining safe units
3. Daily average
4. Threshold progress

Charts should remain secondary.

## Chart Rules
- Simple line charts
- Minimal axis clutter
- No rainbow colors
- Focus on trends

---

# Animation Rules

Animations should:
- Feel fast
- Feel subtle
- Never delay interaction

Avoid:
- Bounce animations
- Dramatic transitions