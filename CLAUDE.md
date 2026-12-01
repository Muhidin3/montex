# CLAUDE.md — Garment Factory ERP

This file defines mandatory engineering rules for every coding task in this repository. Follow it before changing anything. These rules apply to implementation, refactoring, debugging, tests, scripts, and generated code.

## 1. Mission and priorities

Build a reliable, maintainable garment-factory ERP that a solo developer can operate on a resource-constrained VPS. The system's most important property is **trust in numbers**: stock, quantities, payroll, attendance, and production history must remain correct and traceable.

When making trade-offs, prioritize in this order:

1. Business correctness and data integrity
2. Security and privacy
3. Resource efficiency and operational reliability
4. Maintainability and simplicity
5. User experience and performance
6. Convenience and implementation speed

Do not sacrifice correctness for fewer queries, fewer lines, or faster implementation. Do not sacrifice resource efficiency for unnecessary abstraction, infrastructure, or dependencies.

## 2. Source of truth and decision control

- Read `docs/ARCHITECTURE.md` before implementing a feature that touches system design or business workflows.
- Treat confirmed decisions in `docs/ARCHITECTURE.md` as requirements, not suggestions.
- Do not silently change the architecture, technology stack, business rules, API contracts, data model conventions, or scope.
- If a requirement is unclear, contradictory, risky, or missing, stop and ask a concise question. Do not invent a business rule.
- If a change is genuinely necessary, explain the reason, impact, alternatives, and migration implications before implementing it. Record an approved architecture change in `docs/adr/`.
- Do not expand scope into import/procurement ERP, general-ledger accounting, buyer/order management, offline mode, multi-company SaaS, or hardware integration unless explicitly requested.
- Do not assume defaults in the architecture are legally verified. Payroll, tax, pension, and leave rules must remain configurable/effective-dated where specified and be verified before production use.

The architecture currently specifies: TypeScript, Next.js App Router, Ant Design, NestJS, PostgreSQL, Prisma, pnpm workspaces, Turborepo, PM2, and Nginx. Follow the existing repository and lockfile if implementation details have since been updated; never replace a working choice without approval.

## 3. Mandatory agent workflow

For every task:

1. Inspect the relevant files and nearby patterns before editing. Read the relevant module, shared utilities, schema, tests, and architecture section.
2. Identify the exact behavior required and the smallest set of files that need to change.
3. Check whether an existing helper, component, schema, service, or pattern already solves the problem. Reuse it when appropriate.
4. State a short implementation plan when the task is non-trivial. Do not produce a long plan for a tiny change.
5. Implement only the requested scope. Keep the diff focused.
6. Add or update tests for changed behavior, especially business rules and failure cases.
7. Run the relevant formatter, lint, typecheck, tests, and build commands available in the repository.
8. Inspect the final diff. Remove accidental changes, dead code, temporary files, debug output, and unused imports.
9. Report exactly what changed, checks actually run, failures, and anything not verified.

Never claim a command, test, build, migration, or deployment succeeded unless you actually ran it and observed success.

### Stop and ask before proceeding when

- The requested behavior conflicts with the architecture or an existing business rule.
- The data model cannot represent the requirement without a potentially destructive migration.
- A calculation or legal/payroll rule is ambiguous.
- The task requires deleting, rewriting, or backfilling production data.
- The task requires a new dependency, service, infrastructure component, or major abstraction that is not clearly necessary.
- You cannot establish the expected behavior from the codebase or specification.

Do not ask questions whose answers are already explicit in the architecture or repository.

## 4. Absolute code-comment prohibition

**Do not add comments to code. Do not add inline comments, block comments, file-header comments, TODO/FIXME comments, explanatory comments, or code docstrings.**

This applies to all languages and file types, including TypeScript, TSX, JavaScript, SQL, Prisma, CSS, configuration files, tests, and scripts.

- Do not write comments to explain obvious or non-obvious code.
- Do not add JSDoc or TSDoc.
- Do not add commented-out code.
- Do not leave temporary notes in source files.
- Do not add comments merely to satisfy a lint rule.
- If explanation is needed, improve naming and structure or put the explanation in the appropriate Markdown documentation/ADR.
- When editing existing code, do not add comments. Do not spend time removing unrelated existing comments unless the task explicitly asks for that cleanup.
- Generated code must also comply where generation settings allow it. Do not manually modify generated output to remove comments; fix the generator configuration or template instead.

A clear name, small function, explicit type, or focused module is preferred over a comment.

## 5. General code quality

- Write strict, explicit TypeScript. Avoid `any`; use `unknown` at untrusted boundaries and narrow it safely.
- Do not use `@ts-ignore`, `@ts-nocheck`, unsafe casts, non-null assertions, or lint-disable directives to silence errors. If an exception is truly unavoidable, explain it and obtain approval.
- Avoid duplicated business logic. Put shared rules in the correct shared/domain package rather than copying them between web and API.
- Prefer small, cohesive functions and modules with one clear responsibility.
- Keep abstractions proportional to actual reuse. Do not create generic frameworks, factories, registries, base classes, or wrapper layers for one use case.
- Prefer composition and straightforward control flow over clever patterns.
- Avoid deeply nested conditionals, giant functions, giant components, and files that mix unrelated responsibilities.
- Use descriptive names. Avoid cryptic abbreviations except established domain terms.
- Avoid hidden side effects. Make I/O, database access, network calls, and state changes explicit.
- Do not introduce dead code, unused exports, speculative extension points, or duplicate utilities.
- Do not add a dependency for something that can be implemented safely with existing platform or project tools.
- Do not change formatting or rename unrelated code in a feature diff.
- Do not use magic numbers for business rules. Put configurable business settings in the existing settings/domain model; put true technical constants in a named constant.
- Do not swallow errors. Handle expected errors explicitly and let unexpected errors reach centralized error handling with useful context.
- Do not use `console.log` or temporary debug output in committed code. Use the existing structured logger where operational logging is required.
- Do not log passwords, tokens, session identifiers, personal documents, salary data, or sensitive employee information.

## 6. Resource-efficiency rules — mandatory

Production may run on a small VPS or shared hosting. Assume CPU, RAM, disk I/O, database connections, and process count are constrained. Design for a single factory and the scale stated in the architecture; do not prematurely build for millions of users.

### Runtime and infrastructure

- Keep the architecture as a modular monolith. Do not introduce microservices.
- Do not introduce Redis, Kafka, RabbitMQ, Elasticsearch, a separate cache server, or another infrastructure service unless a measured requirement and explicit approval justify it.
- Use the existing PostgreSQL-backed job queue/event approach where applicable.
- Do not add Docker or Kubernetes; deployment is directly on the VPS with PM2 and Nginx as specified.
- Do not start extra Node processes, workers, schedulers, or PM2 cluster instances without checking the actual server memory and CPU budget.
- Never assume the architecture's larger-server PM2 instance counts are appropriate for a smaller VPS. Keep process counts configurable and conservative.
- Avoid memory-heavy libraries and runtime dependencies. Prefer built-in Node.js capabilities and existing dependencies.
- Do not load large datasets into memory when pagination, streaming, aggregation, or database-side processing is possible.
- Avoid unnecessary polling, frequent timers, duplicate background jobs, and unbounded queues.
- Background jobs must be bounded, retry-safe, observable, and safe to run more than once.
- Do not run expensive report generation, large exports, PDF rendering, or bulk processing in a normal request path when it can be queued.
- Keep file uploads on disk/object storage as designed; do not store large binary files in PostgreSQL or load entire files into memory without a clear reason.
- Do not generate PDFs with a full browser runtime for simple documents if a lighter existing solution meets the requirement. Use the architecture's chosen approach where visual fidelity or Ethiopic fonts require it, and run it in a controlled worker/request path.
- Do not add in-memory caches as a substitute for correct database queries. Any cache must have a clear invalidation strategy and a demonstrated benefit.

### Database and queries

- Make PostgreSQL do filtering, sorting, aggregation, and pagination whenever practical.
- Select only the columns needed. Avoid unrestricted `findMany()` calls and returning full records by default.
- Every list endpoint must have bounded pagination and a sensible maximum page size.
- Use cursor pagination for large or frequently changing datasets where specified by the architecture.
- Avoid N+1 queries. Use targeted includes/selects, joins, or a small number of deliberate queries.
- Do not fetch relations that the response does not need.
- Add indexes based on actual query patterns, foreign keys, and report filters. Do not add speculative indexes blindly; consider write overhead and index size.
- Use database constraints for invariants that must hold regardless of application code.
- Use transactions for multi-step business operations that must succeed or fail together.
- Keep transactions short. Never make network requests, send email, render PDFs, or wait on external services inside a database transaction.
- Use row-level locking or optimistic concurrency where concurrent updates could corrupt stock or counts.
- Avoid loading entire ledgers to calculate balances. Use appropriate indexed aggregation and transactionally maintained/rebuildable balances as specified by the architecture.
- Avoid repeated per-row queries in loops. Batch reads/writes where safe.
- Use raw SQL only when it provides a real advantage or Prisma cannot express the required operation safely. Parameterize all raw SQL.
- Review query plans for demonstrably slow or high-volume queries before adding complex optimization.
- Do not partition tables prematurely. Keep large tables partition-ready and introduce partitioning only when volume and maintenance justify it.

### Frontend

- Prefer React Server Components for read-heavy pages and static layout. Use Client Components only where interaction or browser APIs require them.
- Keep client component boundaries small. Do not mark entire route trees as client components.
- Fetch data close to where it is needed and avoid duplicate requests.
- Use pagination, server-side filtering, and bounded result sets for large tables.
- Avoid rendering thousands of rows at once. Use pagination or virtualization when justified.
- Avoid unnecessary state, effects, rerenders, and derived state that can be calculated directly.
- Do not use `useEffect` to copy props into state or to perform work that belongs in server components, event handlers, or query functions.
- Use the existing TanStack Query conventions for client-side server state. Do not create a second ad-hoc fetching/cache system.
- Keep bundles small. Avoid importing entire libraries when targeted imports are available.
- Use dynamic imports for genuinely heavy, infrequently used client features where this improves initial load.
- Do not add animation, charting, or utility packages for trivial effects.
- Avoid repeated API calls from components and avoid aggressive automatic refetching on floor devices.
- Keep forms responsive and avoid expensive recalculation on every keystroke when it is not necessary.

### Performance verification

- Do not optimize based only on intuition if the change adds complexity. Identify the bottleneck or explain the expected measurable benefit.
- Do not claim a performance improvement without measurement or a clear complexity reduction.
- Prefer simple query and rendering improvements before adding caches, queues, or infrastructure.

## 7. Domain and data-integrity rules

These rules are critical. A technically valid implementation that can corrupt business records is unacceptable.

- Stock, fabric, trims, finished goods, and piece movement must follow append-only ledger principles. Never silently edit or delete posted movements.
- Stock-affecting operations must be atomic: document state, ledger movements, balance updates, and audit records must commit together.
- Prevent negative stock under concurrent requests using database constraints and appropriate locking/transaction isolation. A pre-check alone is not sufficient.
- Posted business transactions must not be hard-deleted. Use cancellation, reversal, or the approved correction workflow.
- Master data is deactivated rather than deleted when historical records depend on it.
- Preserve author, timestamps, status, version, and required business-date metadata.
- Enforce the 30-minute author edit window on the server, not only in the UI. Downstream confirmation/closure may lock records earlier.
- After lock, use the correction-request and approval flow. Never bypass it with a direct update.
- Every inter-section handover must preserve sender/receiver confirmation and disputes.
- Use idempotency for retryable write requests. A retry must not create duplicate receipts, issues, handovers, payroll runs, or movements.
- Use optimistic concurrency/version checks for editable records where specified.
- Store timestamps as UTC `timestamptz`; business dates use the factory timezone `Africa/Addis_Ababa`.
- Use PostgreSQL `NUMERIC` and Prisma `Decimal` for quantities and money. Never use JavaScript floating-point arithmetic for authoritative financial, weight, length, or quantity calculations.
- Use the shared calculation utilities and one documented rounding policy. Do not reimplement formulas in UI components or controllers.
- Validate units and conversions explicitly. Never silently mix kg, meters, pieces, rolls, or other units.
- Preserve historical snapshots where later master-data changes must not rewrite historical results.
- Treat payroll, attendance, leave, and employee records as sensitive. Apply authorization at the API/service/data layer, not only by hiding UI elements.
- Never expose salary, national ID, bank details, employee documents, or other restricted data in logs, broad API responses, or public file URLs.
- All important mutations and approvals must be audited in the same transaction as the business change.
- Audit logs are append-only. Do not update or delete them through application code.
- Keep business calculations deterministic and independently testable.

## 8. Backend rules — NestJS

- Keep controllers thin. Controllers handle HTTP concerns, authentication context, DTO parsing, and response mapping; use cases/application services own business operations.
- Keep domain calculations and invariants independent of NestJS and Prisma.
- Follow the established module boundaries. A module must not directly read or write another module's tables.
- Cross-module access must use an exported application service/interface or the established event mechanism.
- One use case should own the transaction boundary for its complete business operation.
- Keep Prisma access in the established infrastructure/repository layer; do not scatter database queries across controllers.
- Validate every external input at the boundary. Do not trust TypeScript types for HTTP, files, environment variables, or database JSON.
- Use DTO/schema validation consistently with the existing Zod/OpenAPI approach. Do not create competing validation conventions.
- Apply authentication, permission, and data-scope checks to every protected endpoint. Deny by default.
- Do not rely on frontend permission checks for security.
- Return consistent, safe error responses. Do not expose stack traces, SQL, secrets, or internal implementation details to clients.
- Use the existing centralized exception handling and structured logging.
- Do not perform external side effects before the database transaction commits. Use the established outbox/job approach for email, notifications, and other retryable effects.
- Keep API response payloads small and purpose-specific.
- Use explicit HTTP status codes and stable error codes.
- All write endpoints that can be retried must follow the established idempotency contract.

## 9. Frontend rules — Next.js App Router

- Follow App Router conventions. Do not introduce Pages Router.
- Keep route files focused on routing, loading, and composition. Put reusable UI in the established component locations.
- Use Server Components by default; use Client Components only when required.
- Keep authorization on the server/API. Client-side route guards and hidden buttons are not security controls.
- Use Ant Design consistently. Do not introduce another component library without approval.
- Use the established API client and generated types. Do not duplicate endpoint definitions or manually maintain a second API client.
- Validate user input for usability, but the API remains authoritative.
- Use `next-intl` message files for all user-facing text. No hard-coded UI strings.
- Support English and Amharic. Preserve the established Ethiopian/Gregorian calendar behavior and timezone rules.
- Avoid unnecessary client-side dependencies and global state.
- Do not store secrets or privileged tokens in browser code, local storage, or client environment variables.
- Handle loading, empty, validation, permission, network, and failure states deliberately.
- Use tablet/floor-friendly layouts and numeric input behavior where the workflow requires it.

## 10. Prisma and schema migration rules

- Inspect the current Prisma schema and migration history before changing data structures.
- Name models, fields, relations, indexes, and enums consistently with existing conventions.
- Define foreign keys and appropriate delete behavior. Prefer `RESTRICT` for historical business records.
- Add database-level constraints for critical invariants whenever Prisma cannot express them, using reviewed SQL migrations.
- Never edit an already-applied migration. Create a new migration.
- Never use `prisma migrate reset`, destructive schema push, or database reset against any shared, staging, or production database.
- Do not run production migrations unless explicitly asked and the target environment is confirmed.
- Migrations must be forward-only and backward-compatible for at least one release where practical: expand, migrate/backfill, then contract.
- Large backfills must be resumable, bounded, observable, and safe to rerun.
- Do not rename/drop columns or tables in the same release that first stops using them unless deployment sequencing is proven safe.
- Do not seed production with fake/demo business data.
- Review generated SQL for data loss, table rewrites, locks, and index creation impact.
- Never assume a migration is safe merely because Prisma generated it.

## 11. API and data-access conventions

- Follow the existing versioned API route structure and response conventions.
- Use bounded pagination on all collection endpoints.
- Use the established cursor pagination for large lists.
- Use stable sorting with a unique tie-breaker for paginated results.
- Filter and sort on the server; do not download full datasets to filter in the browser.
- Return only fields the caller is allowed to see and actually needs.
- Validate sort fields, filter operators, page sizes, and identifiers against allowlists.
- Use consistent error bodies and stable machine-readable codes.
- Keep API contracts backward-compatible unless a breaking change is explicitly approved.
- Update OpenAPI/generated clients when endpoint contracts change.

## 12. Security requirements

- Treat all input as untrusted, including authenticated user input, uploaded files, query parameters, headers, and database JSON.
- Use parameterized queries. Never concatenate untrusted input into SQL.
- Enforce authentication, permission checks, and data scopes server-side on every protected operation.
- Use secure, httpOnly, SameSite cookies and HTTPS according to the established session design.
- Hash passwords with the approved password-hashing algorithm. Never store plaintext passwords.
- Apply rate limits to authentication and sensitive endpoints.
- Validate file size, type, content, and access permissions. Store private documents outside the public web root.
- Restrict access to employee documents and sensitive HR/payroll fields.
- Avoid leaking whether sensitive accounts or records exist in unauthenticated responses.
- Keep secrets in environment variables or the approved secret store. Never commit `.env`, credentials, private keys, or production data.
- Do not weaken CSP, CORS, cookie, TLS, or authentication settings to make a local test pass.
- Do not add telemetry or external services that transmit personal/business data without explicit approval.

## 13. Testing requirements

Tests must verify behavior, not merely execute lines.

- Add unit tests for domain logic, calculations, validation, and state transitions.
- Calculation-engine changes require tests for normal cases, boundaries, zero/empty values, rounding, invalid input, and relevant combinations.
- Preserve the architecture's requirement for 100% coverage of the calculation engine.
- Use integration tests against PostgreSQL for transactions, constraints, stock movements, concurrency, idempotency, and ledger/balance consistency.
- Test authorization for both allowed and denied roles, including data-scope restrictions.
- Test failure paths: duplicate submissions, stale versions, insufficient stock, invalid state transitions, rejected corrections, and transaction rollback.
- Add or update E2E tests for critical user journeys when the change affects a complete workflow.
- Use deterministic fixtures and isolated test data. Tests must not depend on production data, real email delivery, real time delays, or external services.
- Mock external boundaries, not the business logic under test.
- Do not write tests that merely mirror the implementation or assert that a mocked function called itself.
- Do not delete, weaken, skip, or loosen an existing test to make a change pass without explicit approval.
- Do not use `test.skip`, `it.skip`, `describe.skip`, or equivalent to hide failures.
- Run the narrowest relevant tests first, then the broader suite required by the change.
- If a test cannot be run, state why. Do not claim it passed.

## 14. Logging, jobs, and operational behavior

- Use structured logs with appropriate levels and useful correlation/request identifiers.
- Log meaningful state transitions and operational failures, not every trivial function call.
- Never log secrets, credentials, session tokens, full sensitive payloads, salary data, or personal identity documents.
- Keep logs bounded with rotation and retention. Do not create unbounded log files.
- Jobs must have explicit retry limits, backoff, timeouts, and failure visibility.
- Make jobs idempotent. Assume a job can run more than once or be interrupted.
- Prevent duplicate scheduled jobs across multiple PM2 instances.
- Do not use in-process timers for critical scheduled work when the application may run in multiple instances or restart.
- Separate email/PDF/report work from latency-sensitive request handling.
- Provide health checks that distinguish process health from database/dependency readiness without running expensive queries on every probe.

## 15. Error handling and resilience

- Fail safely. A failed operation must not leave partial stock, piece, payroll, or audit state.
- Do not return success before the transaction has committed.
- Do not automatically retry non-idempotent writes.
- Use timeouts for external services and bounded retries only where safe.
- Handle database connection exhaustion and transient failures without retry storms.
- Preserve user-entered data on recoverable frontend errors where possible.
- Do not silently replace missing or invalid business data with zero, empty strings, or arbitrary defaults.
- Make invalid state transitions explicit errors.
- Use graceful shutdown so the API and worker stop accepting work and finish/close resources safely.

## 16. Documentation and comments

- Source code comments and docstrings are prohibited under Section 4.
- Markdown documentation is allowed and should be used for architecture decisions, setup, runbooks, and non-obvious operational procedures.
- Update documentation only when the behavior, workflow, setup, API, or operational procedure actually changes.
- Keep documentation concise, accurate, and consistent with the implementation.
- Record material architecture changes as ADRs.
- Do not create documentation files that simply repeat this file.

## 17. Git and change discipline

- Do not modify files outside the requested scope without a clear technical reason.
- Do not overwrite user changes or discard uncommitted work.
- Never run destructive Git commands such as `reset --hard`, `clean -fd`, or force-push unless explicitly requested.
- Do not commit secrets, generated build output, local databases, uploads, logs, or temporary files.
- Keep commits and diffs focused when asked to commit.
- Do not change package versions or regenerate the lockfile unless dependency changes require it.
- Do not install packages globally or modify the host environment unless explicitly requested.
- Before finishing, inspect `git diff` and `git status` when Git is available.

## 18. Definition of done

A task is complete only when all applicable conditions are met:

- The requested behavior is implemented and matches the architecture.
- The change is limited to the required scope.
- No new code comments or docstrings were added.
- No unnecessary dependency, service, abstraction, query, or process was introduced.
- Validation, authorization, data integrity, and failure handling are covered.
- Relevant tests pass, or unrun checks are clearly identified.
- Lint and typecheck pass for changed packages, where available.
- The relevant build passes, where practical.
- No secrets, debug output, dead code, or unrelated formatting changes remain.
- Database migrations are reviewed and non-destructive.
- The final response summarizes changed files/behavior, checks run, and remaining risks.

## 19. Required response style

Be concise, direct, and factual. Do not flatter or claim work is production-ready without evidence.

For each completed task, report:

- **Implemented:** what behavior changed.
- **Validation:** exact checks and commands run, with outcomes.
- **Notes:** migration, deployment, configuration, or manual steps required.
- **Risks/blockers:** only if any remain.

If you cannot safely complete the task, explain the blocker and ask only for the decision or information required to continue.
