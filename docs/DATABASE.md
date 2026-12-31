# Database Documentation

## 1. Schema Overview

### Entity Relationship Diagram

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   users     │      │   creators  │      │   campaigns │
├─────────────┤      ├─────────────┤      ├─────────────┤
│ id          │◄──────▶│ id          │      │ id          │
│ name        │      │ user_id     │◄──────│ brand_id    │
│ email       │      │ name        │      │ name        │
│ password    │      │ bio         │      │ description │
│ created_at  │      │ rate_card   │      │ status      │
│ updated_at  │      │ audience    │      │ started_at  │
│             │      │ portfolio   │      │ ended_at    │
└─────────────┘      └─────────────┘      └─────────────┘
                                   │
                                   ▼
                            ┌─────────────┐
                            │   posts     │
                            ├─────────────┤
                            │ id          │
                            │ creator_id  │◄──────┐
                            │ content     │       │
                            │ media_url   │       │
                            │ published_at│       │
                            └─────────────┘       │
                                      │           │
                                      ▼           │
                            ┌─────────────┐      │
                            │   analytics │◄──────┘
                            ├─────────────┤
                            │ id          │
                            │ creator_id  │
                            │ metric_type │
                            │ metric_value│
                            │ recorded_at │
                            └─────────────┘
```

### 1.1 Users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'creator', -- creator, brand, admin
  status VARCHAR(50) NOT NULL DEFAULT 'active', -- active, suspended, deleted
  oauth_provider VARCHAR(50), -- google, github, cognito
  oauth_id VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  last_login_at TIMESTAMP WITH TIME ZONE,
  settings JSONB DEFAULT '{}'::jsonb
);

-- Indexes
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);
```

### 1.2 Creators Table
```sql
CREATE TABLE creators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  display_name VARCHAR(255),
  niche VARCHAR(100), -- fashion, tech, lifestyle, etc.
  follower_count INTEGER DEFAULT 0,
  average_engagement_rate DECIMAL(5,4) DEFAULT 0.0,
  monthly_earnings DECIMAL(12,2) DEFAULT 0.0,
  rate_card JSONB, -- flexible rate structure
  verification_status VARCHAR(50) DEFAULT 'unverified', -- verified, pending, rejected
  profile_image_url TEXT,
  social_links JSONB DEFAULT '{}'::jsonb, -- instagram, twitter, youtube links
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX idx_creators_user_id ON creators(user_id);
CREATE INDEX idx_creators_niche ON creators(niche);
CREATE INDEX idx_creators_follower_count ON creators(follower_count DESC);
CREATE INDEX idx_creators_verification ON creators(verification_status);
```

### 1.3 Campaigns Table
```sql
CREATE TABLE campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) NOT NULL DEFAULT 'draft', -- draft, active, paused, completed
  budget DECIMAL(12,2),
  start_date DATE,
  end_date DATE,
  deliverables JSONB DEFAULT '[]'::jsonb, -- expected deliverables
  target_audience JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX idx_campaigns_brand_id ON campaigns(brand_id);
CREATE INDEX idx_campaigns_status ON campaigns(status);
CREATE INDEX idx_campaigns_dates ON campaigns(start_date, end_date);
```

### 1.4 Posts Table
```sql
CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID REFERENCES creators(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES campaigns(id) ON DELETE SET NULL,
  content TEXT,
  media_type VARCHAR(50) NOT NULL IMAGE/VIDEO/TEXT/POST,
  media_url TEXT NOT NULL,
  caption TEXT,
  published_at TIMESTAMP WITH TIME ZONE,
  rate_charged DECIMAL(12,2),
  status VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending, delivered, approved, rejected
  metrics JSONB DEFAULT '{}'::jsonb, -- engagement, reach, impressions
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Indexes
CREATE INDEX idx_posts_creator_id ON posts(creator_id);
CREATE INDEX idx_posts_campaign_id ON posts(campaign_id);
CREATE INDEX idx_posts_published_at ON posts(published_at DESC);
CREATE INDEX idx_posts_status ON posts(status);
```

### 1.5 Analytics Table
```sql
CREATE TABLE analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id UUID REFERENCES creators(id) ON DELETE CASCADE,
  metric_type VARCHAR(50) NOT NULL, -- followers, engagement, reach, impressions
  metric_value DECIMAL(15,4) NOT NULL,
  recorded_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  source VARCHAR(50) NOT NULL, -- platform, manual, calculated
  notes TEXT
);

-- Indexes
CREATE INDEX idx_analytics_creator_id ON analytics(creator_id);
CREATE INDEX idx_analytics_metric ON analytics(metric_type, recorded_at);
```

## 2. PostgreSQL Configuration

### Connection Pool
```env
-- .env.production
DATABASE_URL="postgresql://creator_rate_user:password@db.producerate.studio:5432/creator_rate_prod?sslmode=require"
POOL_SIZE=20
MAX_CONNECTIONS=100
```

### Connection Settings
```sql
-- Set in connection pool initialization
SET timezone = 'UTC';
SET timezone_style = 'iso_8601';

-- For read replicas
SET default_transaction_read_only = on;

-- JSON handling
SET json_accept_on_raw_input = on;
SET json_standard_conforming = on;
```

### Backup Strategy
- **Daily full backup**: 7-day retention
- **Incremental backups**: Every 2 hours, 24-hour retention
- **Point-in-time recovery**: Enabled
- **Backup window**: 02:00-03:00 UTC
- **Test restore**: Monthly

```bash
# Daily backup
pg_dump -Fc creator_rate_prod > backups/daily/$(date +%Y%m%d).dump

# Verify backup
pg_dump -Fc backups/daily/20251231.dump | pg_restore -L -d creator_rate_prod_test

# Clean old backups (retain 7 days)
find backups/daily/ -mtime +7 -delete
```

### Migration Strategy
- **Tool**: Prisma Migrations + custom SQL for complex changes
- **Branch**: Feature branch, squash merge to main
- **Testing**: Run migrations on staging first, verify data integrity
- **Rollback**: Always write reversible migrations, test rollback path
- **Zero-downtime**: Use `ADD COLUMN ... IF NOT EXISTS`, `ALTER TYPE` with enum migration

```prisma
// schema.prisma
model Creator {
  id        String   @id @default(uuid())
  user      User    @relation(fields: [user_id], references: [id])
  user_id   String
  niche     String?
  followerCount Int      @default(0)
  averageEngagementRate Decimal(5,4) @default(0.0)
  monthlyEarnings Decimal(12,2) @default(0.0)
  rateCard    Json?
  verificationStatus String   @default("unverified")
  profileImageUrl String?
  socialLinks   Json?   @default({})
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}

// Migration: Add index on follower count
-- Up
CREATE INDEX IF NOT EXISTS idx_creators_follower_count ON creators(follower_count DESC);

// Down
DROP INDEX IF EXISTS idx_creators_follower_count;
```

## 3. Data Modeling Decisions

### 3.1 JSONB vs Separate Tables
**Use JSONB when:**
- Schema is dynamic or evolving
- Query patterns are simple (fetch by key)
- Read-heavy, write-light
- Example: `rate_card`, `social_links`, `settings`

**Use separate tables when:**
- Need complex queries on nested data
- High write frequency on same data
- Strict referential integrity required
- Example: post metrics, campaign deliverables

### 3.2 UUID Primary Keys
- Consistent across all tables
- Safe for distributed systems
- Slightly larger storage (16 bytes vs 4 bytes)
- Use `gen_random_uuid()` for generation
- Index prefix optimization: `CREATE INDEX ... ON table (id varchar_pattern_ops)`

### 3.3 Soft Deletes
- All tables have `deleted_at` column optional
- Queries filter by `deleted_at IS NULL` by default
- Admin can restore deleted records
- Audit trail for data changes

```sql
-- Example pattern
ALTER TABLE users ADD COLUMN deleted_at TIMESTAMP WITH TIME ZONE;

-- Soft delete
UPDATE users SET deleted_at = now() WHERE id = 'user-uuid';

-- Query active users
SELECT * FROM users WHERE deleted_at IS NULL;
```

## 4. Row-Level Security (RLS)

### Enabling RLS
```sql
-- Enable on tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE creators ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own profile" ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Creators can view own profile" ON creators
  FOR SELECT USING (creator_id = auth.uid());

CREATE POLICY "Brands can view campaigns they own" ON campaigns
  FOR SELECT USING (brand_id = auth.uid());

CREATE POLICY "Admins have full access" ON users
  FOR ALL USING (auth.role() = 'admin');
```

### RLS Policy Priority
1. Owner (creator/brand) views their own data
2. Admins view all data
3. Public/anonymous access denied (except read-only views)
4. All other requests denied

## 5. Performance Optimization

### Indexing Strategy

| Table | Column | Type | Index |
|-------|--------|------|-------|
| users | email | VARCHAR | BTREE, UNIQUE |
| users | role | VARCHAR | BTREE |
| creators | follower_count | INTEGER | BTREE (DESC) |
| creators | niche | VARCHAR | BTREE |
| posts | creator_id | UUID | BTREE |
| posts | published_at | TIMESTAMPTZ | BTREE |
| analytics | creator_id | UUID | BTREE |
| analytics | metric_type + recorded_at | composite | BTREE |

### Query Optimization Tips

```sql
-- Good: Specific index usage
SELECT * FROM creators
WHERE niche = 'fashion'
  AND follower_count > 10000
ORDER BY follower_count DESC
LIMIT 20;

-- Bad: Function on indexed column
SELECT * FROM creators
WHERE LOWER(niche) = 'fashion'  -- avoids index
ORDER BY follower_count;

-- Good: Covering index
SELECT follower_count FROM creators
WHERE niche = 'fashion'  -- only needs index
```

### Connection Pool Guidelines
- Max connections: 20-50 per application server
- Idle timeout: 30 seconds
- Connection retry: exponential backoff, max 3 attempts
- Health check: ping every 60 seconds
- Prepared statement cache: 100 per connection

### Monitoring
- `pg_stat_activity` for long-running queries
- `pg_stat_database` for overall health
- `pg_stat_bgwriter` for buffer cache hit rate
- Set up alerts for:
  - Query runtime > 1s
  - Deadlocks
  - Connection pool exhaustion
  - Disk usage > 80%

## 6. Data Migration Checklist

### Before Migration
- [ ] Backup current database
- [ ] Test migration on staging environment
- [ ] Document current data volumes
- [ ] Identify data transformations needed
- [ ] Plan rollback procedure

### Migration Execution
- [ ] Run in maintenance window
- [ ] Monitor database performance
- [ ] Verify data integrity after each step
- [ ] Keep old schema available until new schema validated
- [ ] Update application code to use new schema

### After Migration
- [ ] Run integration tests
- [ ] Performance benchmark against baselines
- [ ] Update documentation
- [ ] Team training on new schema
- [ ] Decommission old schema after 2-week validation period
