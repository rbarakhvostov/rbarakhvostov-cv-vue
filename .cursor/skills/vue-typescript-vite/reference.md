# Vue + TypeScript + Vite — reference

Read this when implementing stores, routing, data fetching, Vite config, tests, or performance work. Follow [SKILL.md](SKILL.md) first.

## Pinia (setup stores)

Prefer setup syntax. Keep stores thin: state + actions that mutate client state. No HTTP caching.

```ts
export const useUiStore = defineStore('ui', () => {
  const sidebarOpen = ref(false);

  const toggleSidebar = (): void => {
    sidebarOpen.value = !sidebarOpen.value;
  };

  return { sidebarOpen, toggleSidebar };
});
```

The resume theme does not belong in a store. It stays in `useResumeTheme` as `ThemePreference` (`light | dark | system`).

- Store id is a stable string. Do not rename casually (devtools + persistence).
- Return only what consumers need. Do not return private helpers.
- Use `storeToRefs(store)` in components when destructuring state/computed. Destructure actions as plain functions.
- Reset with `store.$reset` only on option stores; for setup stores, provide an explicit `reset()` action.
- Do not call `useXxxStore()` outside `setup`, composables, or other stores (no usage in plain `utils/`).

## Vue Router

- Lazy-load every route component except the app shell.
- Name routes. Navigate by name + params, not concatenated path strings.
- Type params. With `unplugin-vue-router`, do not hand-write `RouteRecordRaw` unions.
- Put auth/permission checks in `beforeEnter` or a global `beforeEach` that reads a typed session composable — not inside random views.
- Prefer `RouterView` + named views only when the layout actually has multiple outlets.
- Sync query/state carefully: query is serializable strings. Parse in a composable, do not sprinkle `route.query.foo as string` everywhere.

```ts
{
  path: '/users/:id',
  name: 'user-detail',
  component: () => import('@/features/users/UserDetailView.vue'),
  props: true,
}
```

## Data fetching

The feedback form is the existing one-shot: `async` `submit` in `useFeedbackForm`, with `ref`s for status and error. It posts `FormData` — name, a required email, and a message — and does not cache a response. `buildWeb3FormsFormData` sends the address as both `email` and `replyto`. Do not wrap it in a query library.

Component-local one-shots (user click, form submit): an `async` arrow function plus `ref`s for pending/error.

Lists, details, shared caches — only if the screen starts loading remote data: TanStack Vue Query (or Pinia Colada).

```ts
export const useUser = (id: MaybeRefOrGetter<string>) => {
  return useQuery({
    queryKey: computed(() => ['users', toValue(id)] as const),
    queryFn: ({ signal }) => fetchUser(toValue(id), { signal }),
  });
};
```

- Pass `AbortSignal` into `fetch` / `ofetch`.
- Type DTOs at the API boundary. Map to domain types in one place (`features/<name>/api.ts`).
- Handle `pending`, `error`, `empty`, `success` in the UI. Do not leave a blank screen.

## provide / inject

Use only for deep, stable dependencies (form context, current tree item). Type with `InjectionKey`. The resume theme is not one of them: it is the `useResumeTheme` singleton.

```ts
export const formKey: InjectionKey<FormContext> = Symbol('form');
```

Do not use provide/inject as a global store. That is Pinia.

## Forms

- Native `<form @submit.prevent>` as the baseline. The feedback form stays that way: `validateFeedback` in `utils/`, field errors and toast status in `useFeedbackForm`. Do not add VeeValidate for it.
- For a form that outgrows that: VeeValidate + Zod (or Valibot). Schema is the source of truth for types and messages.
- `defineModel` for field wrappers. Do not invent `value` + `input` emit pairs.
- Disable submit while pending. Surface field-level and form-level errors. The feedback form clears a field error as soon as that field is valid again, and does not raise new errors until the next submit. An empty email is `required`; a malformed one is `invalid`.

## Styling

- Default: `<style scoped>` + CSS custom properties on `:root` / `html`.
- `:deep()` only to style a child component's root or a documented slot target — not to pierce entire trees.
- `v-bind()` in CSS for values that must stay in sync with script state.
- Do not mix Tailwind utility soup with large scoped CSS files in the same feature unless the project already does.
- Prefer logical properties (`margin-inline`, `inset-block-start`) when touching layout.

## Vite

- Config via `defineConfig` in `vite.config.ts`. Keep plugins explicit and ordered: `vue()`, Vue DevTools, then others.
- Alias `@` must match `tsconfig` paths.
- `import.meta.glob` for generated route maps or icon sets — with eager: false unless the set is tiny.
- Do not `optimizeDeps.include` everything; add packages only when prebundling fails.
- Env files: `.env`, `.env.local` (gitignored), `.env.[mode]`. Never commit secrets.
- Build target: modern browsers (Vite default). Do not add legacy plugin unless a real requirement exists.
- Analyze bundles before adding a heavy dependency (charts, PDF, maps). Load those with `defineAsyncComponent`.

### `env.d.ts`

Current `env.d.ts`. Add new vars here. Keep a var optional when the page must still render without it.

```ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_WEB3FORMS_ACCESS_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

## Testing

- Unit: Vitest, same Vite resolve aliases.
- Component: Vue Test Utils (`mount`). Assert rendered text, attributes, and emitted events. Do not add Testing Library unless the project adopts it.
- Composables: call inside `setup()` via `createApp` helper or a tiny test host component. Test fake timers and cleanup.
- Mock network at the API module boundary, not `window.fetch` in every test unless that is the unit under test.
- E2E: Playwright against `vite preview` or a dedicated preview server. Do not use Cypress unless already in the repo.
- Keep `vue-tsc --build` in `npm run build` / CI. A green Vite build without type-check is not done.

## Performance

- Split routes and heavy widgets. Use `Suspense` around async setup / async components.
- `v-memo` on hot list rows when profiling shows render cost. Do not add it speculatively.
- `keep-alive` on layout `RouterView` only for screens that are expensive to recreate; set `include`.
- Avoid deep `watch` + `JSON.stringify`. Prefer explicit sources.
- Images: width/height, lazy loading, modern formats. Do not import huge assets into SFCs without reason.
- Lists: virtualize when rendering hundreds of rows.

## Accessibility and UX

- Buttons are `<button type="button">` (or `submit` in forms). Not `<div @click>`.
- Icon-only buttons need an accessible name (`aria-label` or visually hidden text).
- Manage focus when opening/closing dialogs. Prefer the native `<dialog>` or a well-tested library.
- Do not ship color-only status. Add text or an icon with a label.
- Respect `prefers-reduced-motion` for animations.
- Check new text and control-border colors for WCAG AA in both themes: 4.5:1 for text, 3:1 for borders and the focus ring. Muted text starts at `color-mix(... 72%, transparent)`.
- A `<ul>` with `list-style: none` needs `role="list"`. Safari/VoiceOver otherwise drops the list.

## Error handling

- App-level: `app.config.errorHandler`.
- Tree-level: `onErrorCaptured` in a layout/error boundary component.
- Async UI: feature-level error state, not only a global toast.
- Do not swallow unexpected errors with an empty `catch`. An empty `catch` is only for a known environmental failure (private-mode `localStorage`), and it needs a comment saying why.

## ESLint / TS hygiene

- What `eslint.config.ts` actually enables: `eslint-plugin-vue` `flat/essential`, `vueTsConfigs.recommended` (not `recommended-type-checked`), and `eslint-plugin-vuejs-accessibility` `flat/recommended`. There is no strongly-recommended Vue preset and no `vue/multi-word-component-names` allowlist.
- `vuejs-accessibility/no-redundant-roles` is off so `role="list"` on a `list-style: none` list stays legal. Types are checked by `vue-tsc --build`, not by type-aware ESLint.
- The same config enforces arrow functions (`func-style`, `prefer-arrow-callback`) and a blank line around `if` / `for` and before every `return`.
- Ban `any`, unused vars (`_` prefix allowed), `v-html` without an override comment that explains sanitization.
- `verbatimModuleSyntax`: type imports are `import type`.

## Deprecated / do not use

| Avoid | Use instead |
|---|---|
| Options API, mixins, filters | `script setup` + composables |
| Vuex | Pinia |
| Vetur | Vue - Official (Volar) |
| `h` render functions for ordinary UI | SFC templates |
| Runtime `props: { foo: String }` | Type-based `defineProps<{ foo: string }>()` |
| `this.$refs` | `useTemplateRef` |
| `process.env` | `import.meta.env` |
| Barrel `index.ts` that re-exports a whole feature | Direct imports (better tree-shaking, fewer cycles) |
