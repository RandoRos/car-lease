---
inclusion: always
---
# Car Lease Configurator: agent rules

Full project reference: #[[file:CLAUDE.md]]

## Hard rules
- Stack: Vite 6, React 19, strict TypeScript, Tailwind v4, Vitest. npm only.
- React Compiler is on. Never hand-write `useMemo`, `useCallback` or `React.memo`.
- Logic belongs in `src/domain/` (pure, no React, unit-tested). Components stay thin and read state through `useStore()` / `useDispatch()`.
- Insurance: `mtpl` is ANNUAL €, `kasko` is MONTHLY €. Always combine through `insuranceFor()`. Never sum them inline.
- Registration tax is already inside `totalPrice()`. Never add it again to `totalOverTerm`.
- Option ids are `<carId>#<key>` from the model file's option keys. Never rename or delete a released key (#3 links encode them); reordering or inserting options is safe. Another engine is one more `variants[]` entry, not a new file.
- Reuse `components/ui/` primitives (`Button`, `Badge`, `Field`, `cn`). No new runtime dependencies without asking.
- UI copy keeps the Estonian/English mix. Format money with `formatEUR` / `formatDelta`.
- `fuels.ts` SVG strings are the only `dangerouslySetInnerHTML` sink. Don't route data-derived strings into it.
- Comments explain WHY, not WHAT.

## Definition of done
Run `npm run typecheck && npm test`. Any change to tax, pricing, insurance or rate math needs a test in the matching `*.test.ts`. Don't change pinned values in `tax.test.ts` to make a test pass. The X3 30e annual-tax discrepancy is a known open issue.
