**Title:** [🐞] Any Qwik error (`Code(Qn)`) during dev SSR stops the Vite dev server, even when `<Catch>` catches it

### Which component is affected?

Qwik Runtime

### Describe the bug

In dev mode (`vite --mode ssr`), when a component hits a Qwik error during SSR, the dev server sends the error page and then the whole Vite process exits. Every later request gets "connection refused" until the server is restarted. A `<Catch>` around the component does not help: the fallback starts streaming, then the process exits and the response is cut off, so the browser tab stays blank and keeps loading.

The simplest trigger is `useContext()` with no provider (`Code(Q8)`). #9329 (`Code(Q34)`, a serialization error) had the same cause; it was closed by 062ca130c, which only changes the serializer's path, so `Code(Q8)` and other `qError()` calls still stop the dev server on `main` (from reading the source at a4576f97d, 2026-11-30; not run).

A plain `throw new Error()` in a component does not stop the server, and a production build logs the Qwik error and keeps running.

```tsx
// src/components/missing-context.tsx
import { component$, createContextId, useContext } from "@qwik.dev/core";

export const ThemeContext = createContextId<{ name: string }>("theme");

export const ThemeName = component$(() => {
  const theme = useContext(ThemeContext); // no provider anywhere: Code(Q8)
  return <p>Theme: {theme.name}</p>;
});
```

```tsx
// src/routes/missing-context/index.tsx
import { component$ } from "@qwik.dev/core";
import { ThemeName } from "../../components/missing-context";

export default component$(() => <ThemeName />);
```

```tsx
// src/routes/missing-context-catch/index.tsx  (vite.config.ts: qwikVite({ experimental: ["catchBoundary"] }))
import { $, Catch, component$ } from "@qwik.dev/core";
import { ThemeName } from "../../components/missing-context";

export default component$(() => (
  <Catch fallback$={$((error) => <p id="fallback">Caught: {error.message}</p>)}>
    <ThemeName />
  </Catch>
));
```

**Expected:** the dev server shows the error (overlay for `/missing-context/`, the `<Catch>` fallback for `/missing-context-catch/`) and keeps running.

**Actual:** the terminal shows the error, then the process exits:

```
4:46:18 PM [vite] Internal server error: Code(Q8): Actual value for useContext(theme) can not be found, make sure some ancestor component has set a value using useContextProvider(). ...
/home/user/qwik-repro-ssr-qerror-dev-crash/node_modules/@qwik.dev/core/dist/core.mjs:300
		throw err;
		^

Error: Code(Q8): Actual value for useContext(theme) can not be found, ...
    at createAndLogError (.../@qwik.dev/core/dist/core.mjs:291:51)
    at logErrorAndStop (.../@qwik.dev/core/dist/core.mjs:270:14)
    at qError (.../@qwik.dev/core/dist/core.mjs:387:9)
    at useContext (.../@qwik.dev/core/dist/core.mjs:13338:8)
    ...
Node.js v22.23.4
```

### Reproduction

https://github.com/gabrielgrant/qwik-repro-ssr-qerror-dev-crash (StackBlitz: https://stackblitz.com/github/gabrielgrant/qwik-repro-ssr-qerror-dev-crash)

### Steps to reproduce

1. `npm install`, then `npm run dev`.
2. Open `/missing-context/`: a 500 error page, then the dev server process exits. Reload: connection refused.
3. Restart `npm run dev` and open `/missing-context-catch/`: the response is cut off (`ERR_INCOMPLETE_CHUNKED_ENCODING`), the tab stays blank, and the process exits.
4. Controls: `/throw/` and `/catch/` throw a plain `Error` the same way. They show the error overlay and the `<Catch>` fallback, and the server keeps running.

### System Info

```shell
  System:
    OS: Linux 6.18 Ubuntu 24.04.5 LTS 24.04.5 LTS (Noble Numbat)
    CPU: (4) x64 Intel(R) Xeon(R) Processor @ 2.10GHz
  Binaries:
    Node: 22.23.4
    npm: 10.9.9
  npmPackages:
    @qwik.dev/core: 2.0.0-rc.5 => 2.0.0-rc.5
    @qwik.dev/router: 2.0.0-rc.5 => 2.0.0-rc.5
    typescript: 5.9.3 => 5.9.3
    vite: 8.2.4 => 8.2.4
```

### Additional Information

**Versions tested** (dev is `vite --mode ssr`, prod is `vite build` + `vite build --ssr src/entry.preview.tsx` + `vite preview`; each dev request on a freshly started server, 30 s timeout):

| core + router | dev `/missing-context/` | dev `/missing-context-catch/` | dev `/throw/` | prod `/missing-context/` |
| --- | --- | --- | --- | --- |
| 2.0.0-beta.32 | 500, server keeps running | (no `<Catch>`) | 500 | not tested |
| 2.0.0-beta.34 | no response (30 s), server keeps running | (no `<Catch>`) | no response (30 s) | not tested |
| 2.0.0-beta.35 | empty reply, **process exits** | (no `<Catch>`) | no response (30 s) | not tested |
| 2.0.0-beta.36 | empty reply, **process exits** | (no `<Catch>`) | no response (30 s) | not tested |
| 2.0.0-rc.4 | empty reply, **process exits** | fallback cut off, **process exits** | no response (30 s) | status 200, the 500 page appended after the start of the document, keeps running |
| 2.0.0-rc.5 | 500, then **process exits** | fallback cut off, **process exits** | 500 | 500, error logged, keeps running |

The "no response" column is the separate router hang fixed by #9341 (#9191) in rc.5. The process exit is still there in rc.5.

**Cause.** In dev, `qError()` goes through `logErrorAndStop()`, which calls `createAndLogError(qDev, ...)`. With `asyncThrow` true, that re-throws the error on a fresh macrotask so it reaches `window.onerror` / Sentry in the browser (`packages/qwik/src/core/shared/utils/log.ts`):

```ts
  asyncThrow &&
    !qTest &&
    setTimeout(() => {
      // throwing error asynchronously to avoid breaking the current call stack.
      ...
      throw err;
    }, 0);
```

On the server there is no global handler, so this is an uncaught exception and Node exits. Catching the error in a `<Catch>` or in the router does not help, because the throw happens later on its own task.

This used to be masked by `qTest`. The Vite plugin sets `(globalThis as any).qTest = true` in the dev server process (`packages/qwik-vite/src/plugins/vite.ts`), but it also defines `globalThis.qTest` as `JSON.stringify(process.env.NODE_ENV === 'test')`, i.e. `false`, and core is in `ssr.noExternal`, so Vite applies that define to core in dev SSR. Until beta.34, `qdev.ts` read the flag through an alias (`const g = globalThis as any; export const qTest = g.qTest === true;`), which the define does not match, so dev SSR saw `true` and skipped the re-throw. bd908aa5e ("use qTest instead of import.meta.env?.TEST for better tree-shaking", first in core 2.0.0-beta.35) changed it to `(globalThis as any).qTest === true`, which the define rewrites to `false`. Logging both values from core in the rc.5 dev server prints `Reflect.get(globalThis, "qTest")` as `true` and `globalThis.qTest` as `false`.

`@qwik.dev/core/dist/serializer.mjs` (a separate subpath since rc.5) has its own copy of `createAndLogError`, which is where #9329's `Code(Q34)` re-throw comes from.

Checked by patching `node_modules` in the rc.5 dev server: adding `typeof window !== 'undefined' &&` before the `setTimeout` in both `core.mjs` and `serializer.mjs` keeps the server running for `Code(Q8)` (with and without `<Catch>`) and for the `Code(Q34)` case from #9329, and the error is still logged and shown. A fix probably belongs in `createAndLogError` (never re-throw on the server, or only in the browser) rather than in `qTest`. 05702ff6a did exactly that in `logErrorAndStop` ("Fixes #9329"), but 062ca130c reverted it two days later in favour of a serializer-only `qError` variant. That leaves every other `qError()` on the server, including `Code(Q8)` here, re-throwing on a timer.

**Workaround:** keep the dev server alive by handling the stray exception in `vite.config.ts`:

```ts
if (process.env.NODE_ENV !== "production") {
  process.on("uncaughtException", (err) => console.error("uncaughtException:", err.message));
}
```

**Related:** #9329 (same cause, `Code(Q34)` from the serializer), closed on `main` by 05702ff6a + 062ca130c with a fix scoped to the serializer, not yet released (npm `latest` is still rc.5). #9191, fixed by #9341: the router check order that made any SSR throw hang the dev server from router beta.34 to rc.4.
