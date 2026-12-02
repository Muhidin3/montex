# ADR 0001: Use Ant Design v6 instead of v5

- Status: Accepted
- Date: 2026-12-01

## Context

`ARCHITECTURE.md` §9.2 specified Ant Design v5. The frontend runs on Next.js 16 and React 19.3. Ant Design v5 needs the `@ant-design/v5-patch-for-react-19` compatibility shim on React 19. Ant Design v6 supports React 19 natively and is the current major version.

The frontend enables `cacheComponents` in `next.config.ts`. The SSR style registry (`@ant-design/nextjs-registry`) creates a `@ant-design/cssinjs` cache, and that cache calls `Math.random()` during render. Cache Components rejects this during prerender unless the component is inside a `<Suspense>` boundary.

## Decision

- Use `antd` v6 together with `@ant-design/nextjs-registry` for server-side style extraction.
- In the root layout (`frontend/app/layout.tsx`), wrap `AntdRegistry` in `<Suspense>` and keep `cacheComponents` enabled.

## Consequences

- No React 19 compatibility shim is needed.
- With the Suspense boundary in place, `next build` succeeds with `cacheComponents` enabled.
- The existing v5 `@ant-design/charts` choice must be checked for v6 compatibility when charts are added.
- If the registry later stops calling `Math.random()` during render, review the root `<Suspense>` boundary again.
