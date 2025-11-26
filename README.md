# vue-project

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev:full
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

### Lint with [ESLint](https://eslint.org/)

````sh
npm run lint

## Pointing the frontend to a shared backend (Option B)

If you deploy the backend (e.g., Render/Railway/Fly/Heroku) and want everyone to use it immediately:

1. Copy `.env.development.example` to `.env.development` in the repo root.
2. Set `VITE_BACKEND_URL` to your deployed backend base URL (include `/api`). Example:

	```env
	VITE_BACKEND_URL=https://your-backend-host.example.com/api
	```

3. Start the frontend as usual:

	```sh
	npm run dev:full
	```

The app will call the deployed backend. If `VITE_BACKEND_URL` is not set, it defaults to `http://localhost:5000/api` for local development.

````
