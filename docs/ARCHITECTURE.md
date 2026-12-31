# Architecture Documentation

## 1. System Overview

### 1.1 High-Level Architecture

```
┌─────────────────────┐      ┌──────────────────────┐
│   Frontend (Vercel) │──────▶│   API Gateway (AWS)  │
│   React 19 + TAILWIND│      │   REST + GraphQL     │
└─────────────────────┘      └──────────────────────┘
              │                      │
              ▼                      ▼
┌─────────────────────┐      ┌──────────────────────┐
│   Auth Service      │      │   Business Logic     │
│   Cognito + JWT     │◄────▶│   Node.js/Express    │
│   (OAuth 2.0)       │      │   API Routes         │
└─────────────────────┘      └──────────────────────┘
                              │
                              ▼
┌─────────────────────┐
│   Data Layer        │
│   PostgreSQL + RDS  │
│   Prisma ORM        │
└─────────────────────┘
                              │
                              ▼
┌─────────────────────┐
│   External Services │
│   Stripe, S3,       │
│   CloudFront,       │
│   SendGrid          │
└─────────────────────┘
```

### 1.2 Component Details

#### Frontend (Vercel + React 19)
- **Framework**: React 19 with App Router (if Next.js) or Vite + React 19
- **Styling**: Tailwind CSS v4
- **State Management**: React Query + Context API
- **Routing**: React Router v7 or Wouter (lightweight)
- **Build**: Vite 6+ with SWC processing
- **Deployment**: Vercel with preview branches
- **CDN**: Vercel Edge Network + Cloudflare optional
- **Analytics**: Vercel Analytics or Plausible

#### API Layer (AWS + Node.js)
- **Platform**: AWS EC2/Fargate or Vercel Serverless Functions
- **Runtime**: Node.js 22 (LTS)
- **Framework**: Express.js or Hono.js
- **API Style**: REST endpoints + GraphQL (via Apollo Server or urql)
- **Authentication**: AWS Cognito User Pool tokens validated in middleware
- **Rate Limiting**: 100 requests/min per IP, 1000 per user
- **CORS**: Configured origins only, credentials enabled
- **Documentation**: OpenAPI 3.1 + Swagger UI

#### Data Layer (AWS RDS + PostgreSQL)
- **Database**: PostgreSQL 15+ on AWS RDS
- **ORM**: Prisma 5+
- **Connection Pooling**: PgBouncer or Prisma's connection pooling
- **Backups**: Automated daily, point-in-time recovery
- **Read Replica**: For analytics queries, offload read traffic
- **Extensions**: pgvector for similarity search (future AI/ML)

#### External Services
- **Stripe**: Payment processing, webhooks
- **S3**: File uploads, backups, static assets
- **CloudFront**: CDN for static assets, video streaming
- **SendGrid/Emails**: Transactional emails, notifications
- **Google Maps**: Location services (if needed)
- **Twilio**: SMS, voice (if needed)

## 2. Architecture Patterns

### 2.1 Clean Architecture

```
┌─────────────────────┐
│   DOMAIN LAYER      │  ← Entities, business rules
│   (Pure TypeScript) │
└─────────────────────┘
              ▲
┌─────────────────────┐
│   APPLICATION LAYER │  ← Use cases, orchestrates
│   (Service classes) │
└─────────────────────┘
              ▲
┌─────────────────────┐
│   INFRASTRUCTURE    │  ← DB, API, external services
│   (Prisma, AWS, etc)│
└─────────────────────┘
```

### 2.2 Domain-Driven Design (DDD) Bounded Contexts

#### Creator Context
- Entities: Creator, RateCard, Portfolio
- Value Objects: Niche, FollowerCount, EngagementRate
- Aggregates: Creator (root)
- Repositories: CreatorRepository
- Services: RateCardService, VerificationService

#### Brand Context
- Entities: Brand, Campaign, Deliverable
- Value Objects: Budget, Timeline, Requirements
- Aggregates: Campaign (root)
- Repositories: CampaignRepository
- Services: CampaignMatchingService, DeliverableValidator

#### Analytics Context
- Entities: Metric, Insight, Report
- Value Objects: EngagementRate, Reach, Impressions
- Aggregates: Report (root)
- Repositories: AnalyticsRepository
- Services: TrendAnalyzer, ComparativeAnalyzer

### 2.3 API Design Patterns

#### REST Endpoints (v1)
```
/api/v1/users          GET (list, search) | POST (create)
/api/v1/users/:id      GET (own) | PUT (update) | DELETE
/api/v1/creators       GET (list, filtered) | POST
/api/v1/creators/:id   GET (own) | PUT (update) | campaigns
/api/v1/campaigns      GET (list, filtered) | POST
/api/v1/campaigns/:id  GET (own) | PUT (update) | posts
/api/v1/posts          GET (list) | POST (create)
/api/v1/posts/:id      GET (own) | PUT (update) | DELETE
/api/v1/analytics      GET (aggregated)

#### GraphQL Queries
```graphql
type Query {
  creator(id: ID!): Creator
  creators(
    first: Int = 10
    after: String
    niche: String
    minFollowers: Int
  ): CreatorsConnection
  campaign(id: ID!): Campaign
  campaigns(
    first: Int = 10
    after: String
    brandId: ID
    status: CampaignStatus
  ): CampaignsConnection

  post(id: ID!): Post
  posts(
    first: Int = 10
    after: String
    creatorId: ID
    campaignId: ID
  ): PostsConnection
}
```

#### Mutation Examples
```graphql
type Mutation {
  createCreator(input: CreateCreatorInput!): Creator
  updateRateCard(id: ID!, input: UpdateRateCardInput!): RateCard
  createCampaign(input: CreateCampaignInput!): Campaign
  addPost(id: ID!, input: AddPostInput!): Post
  uploadMedia(file: Upload!): MediaResponse
}
```

### 2.4 Error Handling Pattern

```
HTTP Status Codes:
  200 - OK (successful GET, PUT)
  201 - Created (POST)
  204 - No Content (DELETE)
  400 - Bad Request (validation)
  401 - Unauthorized (missing/auth failed)
  403 - Forbidden (auth OK, wrong role)
  404 - Not Found (resource doesn't exist)
  429 - Too Many Requests (rate limited)
  500 - Internal Server Error
  503 - Service Unavailable (maintenance)

Error Response Format:
{
  "error": {
    "code": "ERR_VALIDATION_4001",
    "message": "Human-readable explanation",
    "path": ["field", "name"], // optional, fields involved
    "timestamp": "2025-12-31T10:30:00Z",
    "requestId": "req-uuid-12345" // for support tracking
  }
}
```

### 2.5 Security Architecture

#### Defense in Depth
1. **Perimeter**: WAF (AWS WAF) with OWASP Top 10 rules
2. **API Layer**: Rate limiting, input validation, authentication middleware
3. **Application**: RLS (Row-Level Security), parameterized queries
4. **Data**: Encryption at rest (KMS), encryption in transit (TLS 1.3)
5. **Client**: CSP, XSS prevention, secure headers

#### Authentication Flow
```
Client Login
    │
    ▼
Cognito Authenticate (email/password or OAuth)
    │
    ▼
Issue JWT (short-lived, 15min) + Refresh Token (long-lived, 30days)
    │
    ▼
Client stores tokens (httpOnly cookie + memory)
    │
    ▼
Every API request: Authorization: Bearer <jwt>
    │
    ▼
API Middleware validates:
  - Token signature (Cognito public key)
  - Token expiration
  - Token scope/claims
  - User exists and active
  - Rate limit check
    │
    ▼
Route handler executes (with RLS policies)
    │
    ▼
Response with data or error
```

#### Data Flow Diagram
```
┌─────────────────────┐
│   Browser/Client    │
│  ── HTTPS Request ──▶ │
└─────────────────────┘
              │
              ▼
┌─────────────────────┐
│  AWS API Gateway    │
│  ── Authorizer ✓ ──▶ │
│  ── Route Handler ──▶ │
└─────────────────────┘
              │
              ▼
┌─────────────────────┐
│   Node.js/Express   │
│  ── Prisma Query ──▶ │
│  ◀──── Prisma ORM   │
└─────────────────────┘
              │
              ▼
┌─────────────────────┐
│   PostgreSQL RDS    │
│  ◀──── Results────── │
└─────────────────────┘
```

## 3. Scalability Considerations

### 3.1 Horizontal Scaling
- **Stateless frontend**: No server-side session storage
- **Stateless API**: All state in database or Redis
- **Load balancer**: ALB with health checks
- **Auto-scaling**: Scale based on CPU, memory, or request count

### 3.2 Caching Strategy

| Cache Type | TTL | Location | Purpose |
|------------|-----|----------|---------|
| HTTP Response | 60s-24h | CloudFront / Vercel | Expensive queries |
| Query Results | 5m-1h | Redis (ElastiCache) | Creator lists, campaigns |
| Auth Tokens | Session | Cognito | Authentication |
| Static Assets | 1y max | S3 + CloudFront | CSS, JS, images |
| API Spec | Never | OpenAPI file | Documentation |

### 3.3 Database Scaling
- **Primary**: RWS (Read-Write Split) with primary instance
- **Replicas**: 2x read replicas for analytics workloads
- **Connection Pooling**: PgBouncer class 3 (transaction pooling)
- **Partitioning**: By created_at range for large tables (posts, analytics)
- **Index Maintenance**: Weekly REINDEX on critical indexes

### 3.4 Performance Targets
| Metric | Target | Measurement |
|--------|--------|-------------|
| API response (p95) | < 200ms | Internal, no cache |
| API response (p95) | < 500ms | With CDN cache |
| Page load (FCP) | < 1.0s | Lighthouse, mobile |
| Page load (LCP) | < 2.5s | Lighthouse, mobile |
| DB query (p95) | < 50ms | Simple primary key lookup |
| DB query (p95) | < 200ms | Complex joined query |
| WebSocket latency | < 50ms | Real-time features |

## 4. Monitoring & Observability

### 4.1 Logging Strategy

```javascript
// Structured logging (winston or pino)
import { createLogger, format, transports } from 'winston';

const logger = createLogger({
  level: 'info',
  format: format.combine(
    format.timestamp(),
    format.json(),
    format.printf(({ timestamp, level, message, ...meta }) => {
      return `${timestamp} ${level}: ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`;
    })
  ),
  defaultMeta: { service: 'creator-rate-studio' },
  transports: [
    new transports.Console(),
    new transports.File({ filename: 'logs/error.log', level: 'error' }),
    new transports.File({ filename: 'logs/combined.log' })
  ]
});

// Example usage
logger.info('User logged in', {
  userId: 'uuid-123',
  ip: '203.0.113.1',
  method: 'POST',
  path: '/api/v1/auth/login',
  userAgent: req.get('User-Agent')
});
```

### 4.2 Metrics (RED Method)

| Resource | Key Metric | Alert Threshold |
|----------|-----------|-----------------|
| Requests | Rate (req/sec) | > 500 unexpected spike |
| Errors | Rate (err/sec) | > 1% of total requests |
| Duration | p95 latency | > 500ms |
| Duration | p99 latency | > 2s |

### 4.3 Tracing

```javascript
// OpenTelemetry instrumentation
import { diag, DiagConsoleLogger, DiagLogLevel } from '@openteelmetry/api';
diag.setLogger(new DiagConsoleLogger(DiagLogLevel.Error));

// Auto-instrumentation
import '@opentelemetry/instrumentation-express';
import '@opentelemetry/instrumentation-postgres';
import '@opentelemetry/instrumentation-redis';

// Manual traces
const tracer = getTracer('creator-rate-studio');

app.get('/api/v1/creators', async (req, res) => {
  const span = tracer.startSpan('getCreators', {
    attributes: {
      'db.query': 'SELECT * FROM creators',
      'http.method': 'GET',
      'http.path': '/api/v1/creators'
    }
  });

  try {
    const creators = await prisma.creator.findMany();
    res.json(creators);
    span.setStatus({ code: 1 }); // OK
  } catch (error) {
    span.recordException(error);
    span.setStatus({ code: 2 }); // Error
    throw error;
  } finally {
    span.end();
  }
});
```

### 4.4 Alerting

```
Alert: High Error Rate
  - Trigger: err/sec > 5 for 5 minutes
  - Severity: critical
  - Channels: PagerDuty, Slack #alerts

Alert: API Latency Degradation
  - Trigger: p95 latency > 500ms for 10 minutes
  - Severity: warning
  - Channels: Slack #performance

Alert: Database Connection Pool Exhaustion
  - Trigger: connections > 90% of pool size
  - Severity: warning
  - Channels: PagerDuty, Slack #ops

Alert: Disk Space Low
  - Trigger: < 20% free on RDS volume
  - Severity: critical
  - Channels: PagerDuty, Slack #ops, email
```

### 4.5 Dashboards

| Dashboard | Audience | Purpose |
|-----------|----------|---------|
| System Health | Ops team | Uptime, error rates, performance |
| Business Metrics | Product team | Signups, activations, revenue |
| API Usage | Engineering | Rate limits, endpoints, errors |
| Security | Security team | Auth failures, suspicious activity |
| Database | DBA | Query performance, connections, locks |

## 5. Deployment Architecture

### 5.1 Environment Strategy

```
Production → Vercel (frontend) + AWS (backend)
     │
     └── Staging → Vercel preview + AWS RDS staging
     │
     └── Development → Local + DynamoDB Local
     │
     └── Local → Docker Compose (all services)
```

### 5.2 CI/CD Pipeline

```
Git Push
    │
    ▼
GitHub Actions Workflow
    │
    ├── lint: npm run lint
    ├── test: npm test + vitest run
    ├── typecheck: tsc --noEmit
    ├── build: vite build
    ├── security: npm audit, snyk test
    │
    ├── (if main branch)
    │   ├── deploy: vercel --prod
    │   ├── db:migrate: prisma migrate deploy
    │   └── notify: Slack #deployments
    │
    └── (if feature branch)
        ├── deploy: vercel --preview
        └── comment: PR with build link
```

### 5.3 Rollback Strategy

1. **Vercel**: Automatic rollback on deploy failure, manual rollback to previous preview
2. **Database**: Prisma migration with `prisma migrate reset` (dev) or point-in-time recovery (prod)
3. **Feature flags**: LaunchDarkly or custom flag system for gradual rollout
4. **API versioning**: Maintain backward compatibility, deprecate old versions

### 5.4 Infrastructure as Code

```hcl
# Terraform example for RDS
resource "aws_rds_cluster" "creator_rate" {
  engine = "postgres"
  engine_version = "15.5"
  database_name = "creator_rate_prod"
  master_username = var.db_username
  master_password = var.db_password
  backup_retention_period = 7
  preferred_backup_window = "02:00-03:00 UTC"
  deletion_protection = true

  # Performance
  instance_class = "db.t3.medium"
  storage_type = "gp3"
  storage_auto_scale = true
  max_storage_storage = 1024

  # Monitoring
  monitoring_interval = 60
  cloudwatch_logs_exports = ["postgresql"]
}
```

## 6. Technology Stack Summary

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Frontend | React | 19.0.1 | Latest features, performance |
| Frontend | Tailwind CSS | v4 | Utility-first, design tokens |
| Frontend | Vite | ^6.0.0 | Fast builds, ESM native |
| Frontend | React Query | ^5.0.0 | Server state management |
| API | Node.js | ^22.0.0 | LTS, performance |
| API | Express / Hono | ^latest | Lightweight, TypeScript-first |
| API | Prisma ORM | ^5.0.0 | Type-safe DB, migrations |
| API | OpenAPI | 3.1.0 | API documentation |
| Database | PostgreSQL | 15+ | ACID, JSONB, ecosystem |
| Database | AWS RDS | Managed | Backups, scaling, HA |
| Auth | AWS Cognito | Managed | OAuth, JWT, user management |
| Storage | AWS S3 | Standard | Scalable, durable files |
| CDN | CloudFront + Vercel | Global | Edge caching, low latency |
| Payments | Stripe | Latest | PCI DSS compliant |
| Monitoring | OpenTelemetry + CloudWatch | Standard | Observability, tracing |
| Logging | Winston + CloudWatch | Structured, searchable |
```

## 7. Diagrams

### 7.1 Component Diagram
```mermaid
graph TD
    A[Browser] -->|HTTPS| B[AWS ALB]
    B -->|JWT Auth| C[API Gateway]
    C -->|Express| D[Node.js Service]
    D -->|Prisma| E[PostgreSQL RDS]
    D -->|Stripe SDK| F[Stripe]
    D -->|AWS SDK| G[S3]
    D -->|SES| H[SendGrid]
    B -->|CloudFront| I[S3 Static Assets]
    B -->|Edge| J[Vercel CDN]
```

### 7.2 Data Flow Diagram
```mermaid
graph LR
    subgraph "User Journey"
        A[Login] --> B[Create Rate Card]
        B --> C[Browse Creators]
        C --> D[Start Campaign]
        D --> E[Track Analytics]
    end

    subgraph "Backend"
        B --> I[POST /api/v1/creators]
        C --> J[GET /api/v1/creators]
        D --> K[POST /api/v1/campaigns]
        E --> L[POST /api/v1/analytics]
    end

    I --> L[Prisma ORM]
    J --> L
    K --> L
    L --> M[PostgreSQL]
    M -->|Results| D
```

### 7.3 C4 Model Context Diagram

```mermaid
c4context
  title "CreatorRateStudio - Context"

  person(user, "Content Creator", "Uses the platform to set rates and collaborate with brands")
  person(brand, "Brand Marketing", "Uses the platform to find and manage creators")
  system(s1, "CreatorRateStudio", "SaaS platform for creator rate-setting and analytics")

  user --> s1
  brand --> s1

  system(s1, "CreatorRateStudio") {
    container(ct1, "Frontend", "React + Tailwind, deployed on Vercel")
    container(ct2, "API Layer", "Node.js + Express, on AWS Fargate")
    container(ct3, "Data Layer", "PostgreSQL on AWS RDS")
    container(ct4, "Auth", "AWS Cognito")
    container(ct5, "Storage", "AWS S3 + CloudFront")
    container(ct6, "Payments", "Stripe")
  }

  ct1 --> ct2
  ct2 --> ct3
  ct1 --> ct4
  ct1 --> ct5
  ct2 --> ct6
```
