# Security Documentation

## 1. Threat Model

### Attack Vectors

| Vector | Likelihood | Impact | Mitigation |
|--------|-----------|--------|------------|
| SQL Injection | Low | Critical | Parameterized queries, Prisma schema validation, input sanitization |
| XSS (Cross-Site Scripting) | Medium | High | Content Security Policy, output encoding, `sanitizeHtml` for user-generated content |
| CSRF (Cross-Site Request Forgery) | Low | Medium | SameSite cookies, CSRF tokens on state-changing requests |
| Account Takeover | Medium | Critical | Rate-limited login, MFA optional, suspicious activity detection |
| Session Hijacking | Low | High | HttpOnly cookies, Secure flag, SameSite=Strict, short session timeouts |
| Data Exposure | Medium | High | Role-based access control, encryption at rest/in transit |
| API Abuse | Medium | Medium | Rate limiting, API key rotation, request validation |

### Security Headers (Helmet.js)

```javascript
// vite.config.ts or express middleware
import helmet from 'helmet'

app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    scriptSrc: ["'self'"],
    imgSrc: ["'self'", 'data:', 'https:'],
    connectSrc: ["'self'"],
    fontSrc: ["'self'", 'https://fonts.gstatic.com'],
    objectSrc: ["'none'"],
    frameSrc: ["'none'"],
    baseUri: ["'self'"],
  }
}))
```

## 2. Authentication Security

### Password Requirements
- Minimum 8 characters, maximum 128
- At least 1 uppercase, 1 lowercase, 1 number
- Optional: special character support
- Password strength meter with zxcvbn-like feedback
- Password history: prevent reuse of last 3 passwords
- Secure storage: bcrypt with cost factor 12

### Session Management
- Session timeout: 24 hours of inactivity
- Remember me: 30-day persistent cookie (httpOnly, Secure, SameSite=Strict)
- Concurrent sessions: Max 3 active sessions per user
- Session invalidation on password change
- Session fixation prevention: regenerate ID on login

### OAuth Integration
- Google OAuth 2.0 with scoped permissions
- GitHub OAuth with repo scope limited to public
- State parameter validation
- PKCE for native/SPA applications
- Token refresh with rotation

## 3. Data Security

### Encryption at Rest
- Database: AWS RDS encryption (KMS)
- S3 buckets: SSE-S3 or SSE-KMS
- Environment variables: encrypted with KMS
- API keys: stored in AWS Secrets Manager

### Encryption in Transit
- All connections: TLS 1.3 minimum
- Internal service communication: mTLS where possible
- WebSocket: wss:// with certificate validation
- Third-party integrations: verify certificate chains

### Data Classification
- **Public**: Marketing copy, blog content, UI text
- **Internal**: Creator profiles, rate information (non-sensitive)
- **Confidential**: Payment data, personal identifiers, analytics
- **Restricted**: Passwords, tokens, PII, legal contracts

### Handling by Type
| Data Type | Storage | Retention | Access |
|-----------|---------|-----------|--------|
| Password hashes | DB, bcrypt | Never expire | Never readable |
| Email addresses | DB | Until account deletion | Authenticated users only |
| Payment info | Stripe, DB reference | PCI DSS compliance | Never stored full |
| Analytics events | DB | 24 months | Aggregated only |
| Session tokens | DB, cookies | Until revocation | Authenticated requests only |

## 4. Authorization (RBAC)

### Role Definitions
| Role | Permissions |
|------|------------|
| `admin` | Full access, user management, settings, billing |
| `creator` | Own profile, rate cards, analytics, messaging |
| `brand` | Campaign management, creator search, messaging |
| `viewer` | Read-only access, no editing capabilities |

### Permission Matrix
```
              | admin | creator | brand | viewer
-----------------------------------------------
Profile       | ✓     | ✓ own   | ✗     | ✗
Rate cards    | ✓     | ✓ own   | ✗     | ✗
Campaigns     | ✓     | ✗       | ✓     | ✗
Creator search| ✓     | ✗       | ✓     | ✗
Messaging     | ✓     | ✓ own   | ✓     | ✗
Analytics     | ✓     | ✓ own   | ✓     | ✗
Settings      | ✓     | ✗       | ✗     | ✗
Billing       | ✓     | ✗       | ✗     | ✗
```

### ACL Implementation
- Middleware checks role before allowing route access
- Frontend guards + backend validation (never trust client)
- Resource-level permissions (own vs. others' content)
- Audit log for all admin actions

## 5. Vulnerability Management

### Dependencies
- `npm audit` on every PR
- Dependabot automated updates (weekly)
- `npm audit fix` for low-risk findings
- Manual review for high/critical findings

### Security Scanning
- Snyk or npm audit in CI pipeline
- GitHub Dependabot alerts
- Regular pentest (quarterly)
- Bug bounty program consideration

### Incident Response
- Security contact: security@creatorrate.studio
- Report handling: 48-hour acknowledgment, 7-day triage
- Incident classification: low/medium/high/critical
- Communication plan for affected users
- Post-mortem documentation

## 6. Compliance

### GDPR (General Data Protection Regulation)
- Lawful basis for processing: legitimate interest + consent
- Data subject rights: access, rectification, erasure, portability
- Data minimization: only collect what's needed
- Right to be forgotten: complete deletion on request
- DPO (Data Protection Officer) assigned

### CCPA/CPRA (California)
- Right to know what data is collected
- Right to delete personal information
- Right to opt-out of sale
- Non-discrimination for exercising rights
- Annual threshold monitoring ($25M+ revenue, 50K+ users, etc.)

### PCI DSS
- Never store full card numbers
- Use Stripe Elements for payment collection
- Validate PCI compliance annually
- SAQ A-EP if any direct card data handling

### Accessibility (WCAG 2.2 AA)
- Color contrast: ≥ 4.5:1 normal, ≥ 3:1 large text
- Keyboard navigability: all functionality via keyboard
- Screen reader support: semantic HTML, ARIA labels
- Focus visible: clear indication of focused element
- Reduced motion: honor `prefers-reduced-motion`

## 7. Secure Development Lifecycle

### Code Review Checklist
- [ ] No hardcoded secrets or API keys
- [ ] Input validation at all boundaries
- [ ] Output encoding for HTML/JS/CSS contexts
- [ ] Error messages don't leak internal details
- [ ] Authentication and authorization verified
- [ ] SQL queries use parameterized statements
- [ ] Dependencies updated and audited
- [ ] Security headers present
- [ ] Sensitive data not logged
- [ ] CSP properly configured

### Pre-Commit Hooks
- `husky` with `pretty-quick` for linting
- `npm run lint` must pass
- `npm test` must pass (unit tests)
- `secret` scan with `detect-secrets` or `gitleaks`

### Environment Separation
- `.env.example` (committed, no secrets)
- `.env.local` (gitignored, local dev)
- `.env.production` (via Vercel/Netlify env vars)
- Never commit `.env` files

## 8. Security Headers Reference

| Header | Value | Purpose |
|--------|-------|---------|
| `Content-Security-Policy` | See config above | XSS prevention |
| `X-Content-Type-Options` | `nosniff` | MIME type sniffing |
| `X-Frame-Options` | `DENY` | Clickjacking prevention |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Referrer leakage |
| `Permissions-Policy` | camera=(), microphone=() | Feature policy |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | HSTS |
| `X-XSS-Protection` | `1; mode=block` | Legacy XSS filter |

## 9. Data Breach Response

### Immediate Actions (0-24 hours)
1. Identify scope and affected data
2. Contain the breach (rotate keys, revoke tokens)
3. Assess impact (what data, how many users)
4. Preserve evidence (logs, snapshots)
5. Notify internal stakeholders

### Short-term (24-72 hours)
1. Fix the vulnerability that caused the breach
2. Engage legal counsel for regulatory requirements
3. Prepare external communication
4. Update incident timeline

### Notification (72 hours+)
1. Affected users: email with clear explanation and action steps
2. Regulatory bodies: if required by law (GDPR 72h, CCPA etc.)
3. Public statement: if breach is significant
4. Credit monitoring offer: if financial data exposed

### Post-Incident (30 days+)
1. Root cause analysis documented
2. Preventive measures implemented
3. Security posture assessment
4. Process improvements documented
5. Team debrief and training