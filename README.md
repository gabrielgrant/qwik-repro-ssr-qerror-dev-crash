# Repro: a Qwik error during SSR stops the Qwik 2 dev server

In dev mode (`vite --mode ssr`), when a component hits a Qwik error during SSR
(for example `useContext()` with no provider, `Code(Q8)`), the dev server sends
the error page and then the whole Vite process exits. This also happens when a
`<Catch>` boundary catches the error. Every later request gets "connection
refused" until the server is restarted. A production build logs the same error
and keeps running.

A plain `throw new Error()` in a component does not stop the server.

## Steps

```shell
npm install
npm run dev
```

Then open, one at a time (restart `npm run dev` after each):

| Page | What it does | Expected | Actual (2.0.0-rc.5, dev) |
| --- | --- | --- | --- |
| `/missing-context/` | `useContext()` with no provider | 500 error overlay, server keeps running | 500 error page, then the process exits (`throw err;` from `core.mjs`) |
| `/missing-context-catch/` | the same, inside `<Catch>` | the `<Catch>` fallback, server keeps running | the response is cut off mid-stream, then the process exits. The browser tab stays blank and keeps loading |
| `/throw/` | `throw new Error()` (control) | 500 error overlay | as expected |
| `/catch/` | `throw new Error()` inside `<Catch>` (control) | the `<Catch>` fallback | as expected |

`vite.config.ts` enables the `catchBoundary` experimental feature, which
`<Catch>` requires.

## Versions

- `@qwik.dev/core` and `@qwik.dev/router` 2.0.0-rc.5 (npm `latest`), vite 8.2.4, Node 22.
- The process exit starts with `@qwik.dev/core` 2.0.0-beta.35. 2.0.0-beta.32 and
  beta.34 keep running.
- With 2.0.0-beta.34 up to 2.0.0-rc.4, `/throw/` (and any other SSR throw) never
  gets a response in dev instead. That hang was fixed in 2.0.0-rc.5 by
  QwikDev/qwik#9341. To see it, set the three `2.0.0-rc.5` versions in
  `package.json` to `2.0.0-rc.4` and run `npm install`.

See `UPSTREAM_ISSUE.md` for the cause.

---

# Qwik App ⚡️

- [Qwik Docs](https://qwik.dev/)
- [Discord](https://qwik.dev/chat)
- [Qwik GitHub](https://github.com/QwikDev/qwik)
- [@QwikDev](https://twitter.com/QwikDev)
- [Vite](https://vitejs.dev/)

---

## Project Structure

This project is using Qwik with [QwikRouter](https://qwik.dev/docs/). QwikRouter is just an extra set of tools on top of Qwik to make it easier to build a full site, including directory-based routing, layouts, and more.

Inside your project, you'll see the following directory structure:

```
├── public/
│   └── ...
└── src/
    ├── components/
    │   └── ...
    └── routes/
        └── ...
```

- `src/routes`: Provides the directory-based routing, which can include a hierarchy of `layout.tsx` layout files, and an `index.tsx` file as the page. Additionally, `index.ts` files are endpoints. Please see the [routing docs](https://qwik.dev/docs/routing/) for more info.

- `src/components`: Recommended directory for components.

- `public`: Any static assets, like images, can be placed in the public directory. Please see the [Vite public directory](https://vitejs.dev/guide/assets.html#the-public-directory) for more info.

## Add Integrations and deployment

Use the `npm run qwik add` command to add additional integrations. Some examples of integrations includes: Cloudflare, Netlify or Express Server, and the [Static Site Generator (SSG)](https://qwik.dev/docs/guides/static-site-generation/).

```shell
npm run qwik add # or `yarn qwik add`
```

## Development

Development mode uses [Vite's development server](https://vitejs.dev/). The `dev` command will server-side render (SSR) the output during development.

```shell
npm start # or `yarn start`
```

> Note: during dev mode, Vite may request a significant number of `.js` files. This does not represent a Qwik production build.

## Preview

The preview command will create a production build of the client modules, a production build of `src/entry.preview.tsx`, and run a local server. The preview server is only for convenience to preview a production build locally and should not be used as a production server.

```shell
npm run preview # or `yarn preview`
```

## Production

The production build will generate client and server modules by running both client and server build commands. The build command will use Typescript to run a type check on the source code.

```shell
npm run build # or `yarn build`
```
