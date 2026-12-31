# Architecture Decision Records (ADRs)

## ADR-001: Technology Stack Selection
- **Status**: Accepted
- **Date**: 2025-12-31
- **Context**: Need to select a tech stack for the SaaS platform that balances developer experience, performance, and ecosystem maturity.
- **Decision**: TypeScript + React 19 + Node.js + PostgreSQL + Vercel + AWS
- **Consequences**:
  - Positive: Strong typing across frontend and backend, excellent tooling, large talent pool, scalable architecture
  - Negative: Larger bundle sizes compared to pure CSS/HTML, TypeScript compilation step

## ADR-002: Authentication Strategy
- **Status**: Accepted
- **Date**: 2025-12-31
- **Context**: Need secure authentication for creator and brand accounts with OAuth support.
- **Decision**: AWS Cognito for OAuth 2.0 + JWT, with email/password and Google/GitHub fallback.
- **Consequences**:
  - Positive: Secure by default, social login support, user management built-in
  - Negative: Vendor lock-in, additional AWS costs

## ADR-003: Database Choice
- **Status**: Accepted
- **Date**: 2025-12-31
- **Context**: Need a relational database for creator data, rate cards, analytics, and relationships.
- **Decision**: PostgreSQL on AWS RDS with read replica for analytics workloads.
- **Consequences**:
  - Positive: ACID compliance, JSONB for flexible schemas, excellent ecosystem, familiar SQL
  - Negative: Requires careful migration planning, vertical scaling limitations

## ADR-004: API Strategy
- **Status**: Accepted
- **Date**: 2025-12-31
- **Context**: Need an API that serves both web and potential mobile clients.
- **Decision**: REST endpoints with GraphQL layer for complex fetches. OpenAPI 3.1 specification generated from code.
- **Consequences**:
  - Positive: Flexible queries via GraphQL, strong typing via OpenAPI, backward-compatible REST
  - Negative: Additional tooling complexity, potential for over-fetching if GraphQL not used carefully

## ADR-005: Dark Mode Strategy
- **Status**: Accepted
- **Date**: 2025-12-31
- **Context**: Need to support both light and dark modes for user comfort and accessibility.
- **Decision**: OS-prefers-color-scheme respecting with manual override in user settings. CSS variables for theming.
- **Consequences**:
  - Positive: Good accessibility, reduced eye strain, modern feel
  - Negative: Additional CSS complexity, need to test both color schemes

## ADR-006: State Management
- **Status**: Accepted
- **Date**: 2025-12-31
- **Context**: Need consistent state management across the React application.
- **Decision**: React Query for server state + React Context for global UI state (theme, modals).
- **Consequences**:
  - Positive: Type-safe data fetching, automatic caching, simple UI state management
  - Negative: Additional learning curve, two state sources to coordinate

## ADR-007: Error Handling Strategy
- **Status**: Accepted
- **Date**: 2025-12-31
- **Context**: Need consistent error handling across frontend and backend.
- **Decision**: Global error boundaries on frontend, structured error responses on backend (error code, message, path, timestamp).
- **Consequences**:
  - Positive: Predictable error surfaces, better debugging, consistent UX
  - Negative: Requires discipline to follow the pattern, may mask edge cases

## ADR-008: Testing Strategy
- **Status**: Accepted
- **Date**: 2025-12-31
- **Context**: Need comprehensive test coverage without slowing development.
- **Decision**: Vitest for unit tests + Playwright for E2E. 80% coverage target for critical paths.
- **Consequences**:
  - Positive: Fast feedback loop, end-to-end confidence, catches regressions
  - Negative: Test maintenance overhead, some edge cases hard to test

## ADR-009: Deployment Strategy
- **Status**: Accepted
- **Date**: 2025-12-31
- **Context**: Need reliable deployment pipeline with rollback capability.
- **Decision**: Vercel for frontend (preview branches), GitHub Actions for backend deployment to AWS, automatic rollbacks on failure.
- **Consequences**:
  - Positive: Zero-downtime deploys, preview environments for testing, automatic rollbacks
  - Negative: Vercel pricing at scale, cold starts for serverless functions

---

# ADR Template

```markdown
# ADR-<NNN>: <Title>

**Status**: Proposed | Accepted | Superseded | Deprecated
**Date**: YYYY-MM-DD
**Author**: @username

## Context

What is the context that decision addresses?

## Decision

What we decided to do.

## Consequences

### Positive

- Benefit 1
- Benefit 2

### Negative

- Trade-off 1
- Trade-off 2

## Alternatives Considered

- Alternative 1 and why it was rejected
- Alternative 2 and why it was rejected
```