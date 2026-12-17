Project: Smart QR Restaurant. Stack: Next.js 15 App Router, TypeScript strict, Tailwind,
shadcn/ui, Sanity v3, Zod, Zustand.

Rules:
- Server Components by default; "use client" only when needed.
- All Sanity writes happen in /api routes or Server Actions, never in client code.
- The write token never starts with NEXT_PUBLIC_.
- Validate every input with Zod. Never trust client prices; recompute from Sanity.
- Money is an integer in minor units. Use formatMoney() to display.
- Always resolve the table with getTableByToken(). Tokens are unguessable.
- Order status changes only through canTransition().
- Mobile-first for /t/*; tablet-first for /staff and /kitchen.
- Keep it simple and fast: default shadcn look, small files, no new dependencies without asking.
- After each task: list files changed and how to test it.
