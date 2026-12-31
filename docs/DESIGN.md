# Design System Documentation

## 1. Design Principles
- **User-Centered**: Every design decision serves the creator/brand workflow
- **Clear Hierarchy**: Information architecture guides the user naturally
- **Trust & Professionalism**: Design conveys credibility for creator transactions
- **Efficiency**: Reduce friction in rate-setting and collaboration
- **Accessibility**: WCAG 2.2 AA compliance as baseline

## 2. Color System

### Primary Palette
| Color | Hex | Usage |
|-------|-----|-------|
| Deep Purple | #6366F1 | Primary actions, links |
| Emerald | #10B981 | Success states, positive numbers |
| Sky Blue | #06B6D4 | Secondary actions, highlights |
| Rose | #EC4899 | Alerts, error states |
| Slate Gray | #F3F4F6 | Backgrounds, dividers |

### Semantic Tokens
- `color-primary`: Deep Purple #6366F1
- `color-primary-hover`: #4F46E5
- `color-success`: Emerald #10B981
- `color-warning`: Amber (#F59E0B)
- `color-error`: Rose #EC4899
- `color-background`: Slate Gray #F3F4F6
- `color-surface`: White #FFFFFF
- `color-text-primary`: #111827
- `color-text-secondary`: #6B7280

## 3. Typography

### Type Scale
| Scale | Size | Line Height | Usage |
|-------|------|-------------|-------|
| `text-xs` | 0.75rem (12px) | 1rem | Meta text, captions |
| `text-sm` | 0.875rem (14px) | 1.5rem | Body text, secondary |
| `text-base` | 1rem (16px) | 1.75rem | Default body |
| `text-lg` | 1.125rem (18px) | 1.875rem | Feature headers |
| `text-xl` | 1.25rem (20px) | 2rem | Section headers |
| `text-2xl` | 1.5rem (24px) | 2.5rem | Section titles |
| `text-3xl` | 2rem (32px) | 3.5rem | Hero headline |
| `text-4xl` | 2.5rem (40px) | 4rem | Hero main title |

### Font Family
- **Primary**: "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif
- **Monospace**: ui-monospace, SFMono-Regular, Menlo, Monaco, "Helvetica Neue", monospace

### Typographic Rules
- Max 3 typefaces per page
- Body: 16px minimum, 1.4-1.6 line height
- Headings: scale by 1.25x per level
- All caps only for micro-interactions (badges, tags)
- Code blocks: monospace only, never for body text

## 4. Layout & Spacing

### Grid System
- 12-column grid, 16px gutter
- Max width: 1280px, center-aligned
- Mobile-first: 100% width < 640px, 2-col 640px+, 3-col 1024px+

### Spacing Scale
- `space-1`: 0.25rem (4px)
- `space-2`: 0.5rem (8px)
- `space-3`: 0.75rem (12px)
- `space-4`: 1rem (16px) - standard unit
- `space-6`: 1.5rem (24px)
- `space-8`: 2rem (32px)
- `space-12`: 3rem (48px)
- `space-16`: 4rem (64px)

### Container Types
- `max-w-screen-sm`: 640px
- `max-w-screen-md`: 768px
- `max-w-screen-lg`: 1024px
- `max-w-screen-xl`: 1280px

## 5. Components

### Button Styles
| Variant | Background | Color | Border | Hover |
|---------|-----------|-------|--------|-------|
| Primary | Deep Purple | White | None | #4F46E5 |
| Secondary | White | Deep Purple | 1px solid | Deep Purple |
| Ghost | Transparent | Deep Purple | None | Background tint |
| Danger | Rose | White | 1px solid Rose | Darker Rose |

### Form Elements
- **Input**: 1rem height, 16px font, border 1px solid #D1D5DB, focus: 2px solid Deep Purple
- **Select**: Same as input, arrow icon right
- **Textarea**: Minimum 3 rows, resizable-y
- **Checkbox**: 1.2rem square, accent color check
- **Radio**: Grouped, accent color dot

### Navigation
- **Header**: Fixed on scroll after hero, dark bg with scrim
- **Footer**: Bottom-aligned, links, copyright, social
- **Breadcrumbs**: Separator with chevron, space-2 between items

## 6. Imagery & Icons

### Image Guidelines
- Max width: 100% of parent container
- `object-cover` for hero images, `object-contain` for thumbnails
- Always include `alt` text descriptive of content
- Lazy loading: `loading="lazy"` on all below-the-fold images
- No decorative images without purpose

### Icon System
- **Primary**: Lucide React (consistent stroke width, 20px grid)
- **Secondary**: Feather icons for specific actions
- **State-aware**: Different icons for hover/active/disabled
- Accessible: `aria-hidden="true"` + visible label

## 7. Motion & Interaction

### Micro-interactions (100-250ms)
- Button hover: scale 1.02, background transition
- Input focus: border color change, shadow appearance
- Card lift: transform translateY(-4px), shadow deepen
- Toast appear: slide-up from bottom, fade-in

### Reduced Motion
- Honor `prefers-reduced-motion` media query
- All non-essential motion drops to instant state
- Spinners: 1s infinite rotation becomes static
- Transitions: 0.01ms duration fallback

## 8. Dark Mode
- **Toggle**: Manual switch in user settings
- **Automatic**: Respects OS preference initially
- **Color palette inversion**: Core colors maintain hue, adjust brightness
- **Background**: Dark charcoal #0F172A vs light slate #F3F4F6
- **Text**: Light on dark, dark on light (never inverted)

## 9. Accessibility Foundations
- Color contrast: ≥ 4.5:1 normal text, ≥ 3:1 large text
- Focus visible: 2px outline, Deep Purple, offset-shadow
- Keyboard navigation: Tab order logical, Skip links primary
- Form labels: Always associated with input via `for`/`id`
- Error announcement: Live region with ARIA role="alert"
- Touch targets: Minimum 44×44px

## 10. Design-to-Development Handoff
- All measurements in rem/pixels documented in Figma
- Tokens exported as CSS custom properties
- Component spec includes: states, interactions, assets, code snippets
- Naming convention: `ui-[component]-[state]-[variant]`
- Versioning: v1.0, v1.1 (patch), v2.0 (major)