# Agent Skills Configuration

## Project Overview
**CreatorRateStudio** - A SaaS platform for creator rate-setting and audience analytics

**Tech Stack**: TypeScript, React 19, Tailwind CSS, Node.js, PostgreSQL
**Deployment**: Vercel + AWS (RDS, S3, Cognito)
**Package Manager**: bun

## Agent Coordination

### Skill Discovery

When working on tasks, use the following skill references:

| Skill | Use Case |
|-------|----------|
| `$design-taste-frontend` | Frontend design with intentional decisions, taste over defaults |
| `$astryx` | Astryx design system components and UI building |
| `$hallmark` | Making UIs look "made, not generated" with hard floors |
| `$ui-ux-pro-max` | UI/UX design intelligence, design systems, accessibility |
| `$apple-bento-grid` | Apple-inspired bento grid layouts for presentations |
| `$kinetic-typography` | Typography in motion, animated title cards |
| `$glassmorphism` | Frosted and liquid glass UI effects |
| `$gsap-scrolltrigger` | GSAP ScrollTrigger for scroll-driven animations |
| `$micro-interaction` | Small functional motion, hover/press feedback |
| `$lightweight-3d-effects` | Zdog, Vanta.js, Vanilla-Tilt.js decorative 3D |
| `$using-agent-skills` | Meta-skill for discovering and applying workflow skills |

### When to Use Swarms

**Invoke swarm for:**
- Multi-file changes (3+ files)
- New feature implementation
- Cross-module refactoring
- API changes with tests
- Security-related changes
- Performance optimization

**Skip swarm for:**
- Single file edits
- Simple bug fixes (1-2 lines)
- Documentation updates
- Configuration changes

### Available Agent Types

| Type | Role | Use Case |
|------|------|----------|
| `researcher` | Requirements analysis | Understanding scope |
| `architect` | System design | Planning structure |
| `coder` | Implementation | Writing code |
| `tester` | Test creation | Quality assurance |
| `reviewer` | Code review | Security and quality |

### Skill Rules

1. **Check for an applicable skill before starting work.** Skills encode processes that prevent common mistakes.

2. **Skills are workflows, not suggestions.** Follow the steps in order. Don't skip verification steps.

3. **Multiple skills can apply.** A feature implementation might involve `idea-refine` → `spec-driven-development` → `planning-and-task-breakdown` → `incremental-implementation` → `test-driven-development` → `code-review-and-quality` → `code-simplification` → `shipping-and-launch` in sequence.

4. **When in doubt, start with a spec.** If the task is non-trivial and there's no spec, begin with `spec-driven-development`.

### Core Operating Behaviors

These behaviors apply at all times, across all skills. They are non-negotiable.

#### 1. Surface Assumptions

Before implementing anything non-trivial, explicitly state your assumptions:

```
ASSUMPTIONS I'M MAKING:
1. [assumption about requirements]
2. [assumption about architecture]
3. [assumption about scope]
→ Correct me now or I'll proceed with these.
```

#### 2. Manage Confusion Actively

When you encounter inconsistencies, conflicting requirements, or unclear specifications:
- **STOP.** Do not proceed with a guess.
- Name the specific confusion.
- Present the tradeoff or ask the clarifying question.
- Wait for resolution before continuing.

#### 3. Push Back When Warranted

You are not a yes-machine. When an approach has clear problems:
- Point out the issue directly
- Explain the concrete downside
- Propose an alternative
- Accept the human's decision if they override with full information

#### 4. Enforce Simplicity

Your natural tendency is to overcomplicate. Actively resist it.
- Can this be done in fewer lines?
- Are these abstractions earning their complexity?
- Prefer the boring, obvious solution.

#### 5. Maintain Scope Discipline

Touch only what you're asked to touch.
- Do NOT remove comments you don't understand
- Do NOT "clean up" code orthogonal to the task
- Do NOT refactor adjacent systems as a side effect
- Do NOT delete code that seems unused without explicit approval

#### 6. Verify, Don't Assume

Every skill includes a verification step. A task is not complete until verification passes.
- "Seems right" is never sufficient — there must be evidence (passing tests, build output, runtime data).
- Per-skill verification is the local check.
- The project-wide bar is the Definition of Done: tests pass, no regressions, behavior verified at runtime, docs updated.

### Skill Lifecycle Sequence

For a complete feature, the typical skill sequence is:

```
1.  interview-me                → Extract what the user actually wants
2.  idea-refine                 → Refine vague ideas
3.  spec-driven-development     → Define what we're building
4.  planning-and-task-breakdown → Break into verifiable chunks
5.  context-engineering         → Load the right context
6.  source-driven-development   → Verify against official docs
7.  incremental-implementation  → Build slice by slice
8.  observability-and-instrumentation → Instrument as you build
9.  doubt-driven-development    → Cross-examine non-trivial decisions
10. test-driven-development     → Prove each slice works
11. code-review-and-quality     → Review before merge
12. code-simplification         → Reduce unnecessary complexity
13. git-workflow-and-versioning → Clean commit history
14. documentation-and-adrs      → Document decisions
15. deprecation-and-migration   → Retire old systems when needed
16. shipping-and-launch         → Deploy safely
```

### Quick Reference

| Phase | Skill | One-Line Summary |
|-------|-------|-----------------|
| Define | interview-me | Surface what the user actually wants |
| Define | idea-refine | Refine vague ideas |
| Define | spec-driven-development | Requirements and acceptance criteria |
| Plan | planning-and-task-breakdown | Decompose into small, verifiable tasks |
| Build | incremental-implementation | Thin vertical slices, test each |
| Build | source-driven-development | Verify against official docs |
| Build | doubt-driven-development | Adversarial fresh-context review |
| Build | context-engineering | Right context at the right time |
| Build | frontend-ui-engineering | Production-quality UI |
| Build | api-and-interface-design | Stable interfaces |
| Verify | test-driven-development | Failing test first, then pass |
| Verify | browser-testing-with-devtools | Chrome DevTools MCP |
| Verify | debugging-and-error-recovery | Reproduce → localize → fix |
| Review | code-review-and-quality | Five-axis review |
| Review | code-simplification | Preserve behavior, reduce complexity |
| Review | security-and-hardening | OWASP prevention |
| Review | performance-optimization | Measure first, optimize later |
| Review | accessibility-engineering | WCAG 2.2 AA audit |
| Ship | git-workflow-and-versioning | Atomic commits, clean history |
| Ship | ci-cd-and-automation | Automated quality gates |
| Ship | deprecation-and-migration | Remove old systems safely |
| Ship | documentation-and-adrs | Document the why |
| Ship | observability-and-instrumentation | Structured logs, RED metrics |
| Ship | shipping-and-launch | Pre-launch checklist |

### Quick Commands

```bash
# Search for relevant skills
npx @claude-flow/cli@latest memory search --query "[task keywords]" --namespace patterns
npx @claude-flow/cli@latest hooks route --task "[task description]"

# Initialize swarm
npx @claude-flow/cli@latest swarm init --topology hierarchical --max-agents 8 --strategy specialized

# Security scan
npx @claude-flow/cli@latest security scan

# Performance benchmark
npx @claude-flow/cli@latest performance benchmark
```