# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v57.0.0/ before writing any code.

# Pousse — Rules for agents

Pousse is a parent/child evening-ritual app (React Native + Expo SDK 57, expo-router,
TypeScript strict). Every module talks to the API: auth (sign-up, sign-in, session) goes
to BetterAuth, children and their consent to `/children`, the journal, its streak and the
emotion catalog to `/journal`, the gallery's photos to `/memories`, the weekly challenges
and the badges to `/challenges`. The
in-memory repositories remain as a fake backend for the dev preview and the demo
(`USES_FAKE_BACKEND`, §1). These rules are mandatory for any change.

## 1. Modules by business domain, hexagonal inside each (non-negotiable)

The frontend mirrors the backend's module split (`apps/api`, ADR-0006):
`auth`, `journal`, `challenges`, `memories`, plus one UI-only module that
composes the others (`settings`). Each module with real business logic carries its
own hexagonal layers:

```
src/app  →  src/modules/<name>/ui  →  src/modules/<name>/application  →  src/modules/<name>/domain
                              ↘          src/di  →  src/modules/<name>/infrastructure  →  src/modules/<name>/domain
```

```
src/modules/
  auth/       parent accounts, children, session (the household is the
              parent and their children, named after the parent's last name)
  journal/    evening ritual, journal entries
  challenges/ weekly challenges, badges (badges live here — they're
              consumed only by this module, mirroring ADR-0006's rule for
              transverse elements; the journal only carries the
              `awardedBadges` its API response returns)
  memories/   gallery: the child's photos, from its journal entries or added
              on their own (the fake journal hands its entries' photos to
              the fake gallery, as the API's journal calls its photo service)
  settings/   preferences — ui/ only, composes auth's public use-case
src/shared/   generic code with zero business logic (theme, generic
              components, the Clock/IdGenerator the in-memory adapters use,
              generic formatters, hooks)
```

- `modules/<name>/domain` — entities + ports. **Zero imports from outside
  `domain`.** No React, no Expo, no infrastructure. Entities are immutable
  (`readonly` fields); state changes go through pure helper functions
  (`withReminderEnabled`…).
- `modules/<name>/application/use-cases` — one class per use case,
  constructor-injected ports, a single `execute()` method. Business rules
  live here or in domain helpers — never in screens.
- `modules/<name>/infrastructure` — adapters implementing domain ports
  (`persistence/in-memory/`). May import that module's domain only.
- `modules/<name>/ui` — screens, module-specific components, state, and
  formatters for that module's entities. Talks to the core **only** via
  `useServices()` (never instantiates a repository or use case directly).
- `modules/<name>/index.ts` — the module's **public barrel**: the only thing
  another module's `domain`/`application`/`infrastructure` is allowed to
  import from it (types + use-cases meant for reuse). A `ui` file may import
  another module's `ui/**` directly (screens/state/formatters composing
  across modules is normal — e.g. `settings` reading `auth`'s active-child
  state) — the barrel rule applies to `domain`/`application`/`infrastructure`
  only.
- **A module never imports another module's domain port/entity or
  infrastructure adapter directly, and never touches another module's
  repository.** A service may call another module's use-case (via its
  barrel) exactly like Fastify services do on the backend.
  Follow the same pattern for any new cross-module need. Before adding one,
  check whether the backend already does the work on its own: a new child's
  first weekly challenge is drawn by the API, so the in-memory challenge
  adapter provides it and `auth`'s `CreateChildProfile` calls nothing in
  `challenges`.
- **Documented exception**: `shared/ui/components/app-shell.tsx` is the
  global navigation shell and needs app-wide state to render nav
  guards/badges, so it imports `auth`'s active-child state and `journal`'s
  ritual-draft state directly. This is the one place `shared` is allowed to
  depend on a module — don't extend the exception to other shared files.
- `src/di` — the only place that knows every module (`container.ts`
  composition root, `services-provider.tsx` React context). To connect the
  API later: write HTTP adapters in each module's `infrastructure/` and swap
  them in `container.ts`. Nothing else may change.
- `src/app` — expo-router routes. Route files stay thin: import a screen from
  `src/modules/<name>/ui/screens/**` and default-export it. No logic, no
  styles in route files.

Red flags that must never appear: a screen importing from a module's
`infrastructure`; a module's `domain` importing anything; business logic
(streak math, validation, seeding) inside a component; a use case importing
React; a module's `application`/`infrastructure` reaching into another
module's `domain`/`application`/`infrastructure` by deep path instead of its
barrel.

Ids and timestamps come from the backend, never from a use case. A use case
creates an entity by calling `create(input without id)` on its repository
port and gets the full entity back, exactly as the API returns it (`uuid`
and `defaultNow` columns). The in-memory adapters are the fake backend: they
generate ids with `IdGenerator` and timestamps with `Clock`
(`src/shared/infrastructure/`), injected in `container.ts`. `save` stays on a
port only to update an existing entity. Never call `new Date()` or build ids
inside a use case.

Sign-up, sign-in, sign-out and renaming the signed-in parent
(`updateUser`, i.e. `POST /auth/update-user`) go through the `AuthGateway`
port (`modules/auth/domain/ports/auth-gateway.ts`), shaped after BetterAuth's
email/password client; `getSession` restores the session at launch. Its API adapter is
`BetterAuthGateway` (`modules/auth/infrastructure/http/`), over a BetterAuth client built
per platform: on the web, the `HttpOnly` session cookie is the browser's, same origin
through the Worker (`/api`); natively, the Expo plugin keeps it in `expo-secure-store`
and `sessionCookie()` hands it to business requests. `container.ts` makes one choice for
the whole app, `USES_FAKE_BACKEND`: under `expo start` without `EXPO_PUBLIC_API_URL` every
port keeps its in-memory adapter (the auth one holds the open session in memory), since the
dev preview has no Worker to forward `/api`; otherwise every port that has an HTTP adapter
uses it. Never a mix: the fake backend's ids mean nothing to the API. An exported build
always uses the API; a native build requires `EXPO_PUBLIC_API_URL`. Validation
(email format, password length) and email uniqueness belong to the server: both adapters
throw `AuthError` with the API's codes. Auth use cases hold no validation rule; screens
keep only ergonomic checks (the two passwords match).

## 2. Clean code conventions

- Screens end in `-screen.tsx` under `src/modules/<name>/ui/screens/<feature>/`.
- Imports use the `@/` alias (maps to `src/`), grouped externals-first, alphabetical.
- No `any`, `import type` for type-only imports.
- **Language: code in English, UI copy in French** (root `AGENTS.md`). Identifiers, file and
  folder names, module names, route paths and query params (`?from=household`),
  stored/code values (`EmotionCode`, badge codes), comments, doc comments and every
  thrown `Error` message are in **English**. Only what the user reads is in
  **French**: labels, buttons, headings, `accessibilityLabel`/`accessibilityHint`,
  formatter output, and demo content in seeds. French copy lives in `ui/`
  (screens, components, `ui/format/`) — never in a `throw` in `domain`/`application`.
- Errors the user can see: the use case throws a typed error with an English
  `code` and an English message (e.g. `AuthError` in
  `modules/auth/domain/errors/auth-error.ts`, codes aligned with the API's
  BetterAuth codes); the screen turns it into French copy through a formatter
  (`modules/auth/ui/format/auth-error.ts`). Never display `error.message`.
- Keep user-facing copy in the tone of the mockup: warm, simple, child-friendly
  (« Notre moment du soir », « On l'a fait ensemble »).
- Comments only for constraints the code can't express; prefer expressive names.
- Derive display strings through the formatters in `src/shared/ui/format/` (generic, e.g.
  dates) or `src/modules/<name>/ui/format/` (entity-specific, e.g. `auth/ui/format/child.ts`
  for age ranges and streaks) instead of inlining string logic in screens.
- Icons: `lucide-react-native`; custom SVGs only when the mockup shape has no lucide equivalent (see
  `emotion-icon.tsx`).

## 3. Design system ("Cocon" mockup)

All values come from `src/shared/ui/theme/` — **never hardcode a color or font family in a screen**.
`coral` is for CTAs only, never a text color.

**Layout philosophy — "evening notebook" (flat & editorial). No boxes-in-boxes:**

- Screens are open pages on the cream background. Avoid bordered cards and nested
  containers; content sits directly on the page, structured by typography and whitespace.
- Sections and list rows are separated by the `Divider` component (`hairline` rule,
  `stitched` "seam" dotted line, `sprout` ornament with the little plant), never by
  wrapping each item in its own bordered box.
- At most **one** filled accent surface per screen (a coral CTA pill or a peach block) —
  if a screen already has one, everything else stays flat.
- Icons are drawn bare (no circle/pastille behind them). A peach circle appears only to
  mark a **selected** state (e.g. emotion choice) or an avatar/earned badge.
- Inputs are underlined (2px `border` bottom), not boxed. Selectable chips are underlined
  with a 3px coral bar when selected (`ChoiceChip`).
- Quotes/prompts use a 3px coral left bar (see pride step), not a tinted box.
- Dashed `dashedBorder` + `moss` text remain the language for "locked/add" affordances.
- Ritual steps use `RitualStepLayout`: open cream page, `ProgressDots`, large Caveat title.
- Lean on Caveat for personality: headings, first names, emotion words in the journal.

Reuse the existing components before creating new ones: `AppButton`, `ScreenHeader`,
`ScreenContainer`, `Avatar`, `ChoiceChip`, `SettingsRow`, `OverlineLabel`, `Divider`,
`ProgressDots` in `src/shared/ui/components/`; `StreakBadge`, `EmotionIcon` in
`src/modules/journal/ui/components/` (they render journal/ritual concepts, not generic
UI). A new generic piece goes in `src/shared/ui/components/`; a piece specific to one
module's entities goes in that module's `ui/components/`. Style with `StyleSheet.create`
(no inline style objects except tiny dynamic values).

## 4. Accessibility (required on every interactive element)

- Every `Pressable` gets `accessibilityRole="button"` + a French `accessibilityLabel`
  describing the action (« Ouvrir le journal de Léa »), plus `accessibilityHint` when the
  outcome isn't obvious. Exception: an inline text link that only opens a page uses
  `TextLink` (`accessibilityRole="link"`).
- Selections: container `accessibilityRole="radiogroup"`, items `radio` with
  `accessibilityState={{ selected }}`. Disabled buttons expose
  `accessibilityState={{ disabled }}`.
- Titles are `accessibilityRole="header"`; progress indicators `progressbar` with a label
  like « Étape 2 sur 4 »; informative non-text blocks get `accessible` + a label; purely
  decorative icons are hidden from the tree.
- `TextInput` always has an `accessibilityLabel`.

## 5. Screen patterns & pitfalls

- Session (the signed-in parent, `account`) lives in `useSession()`; the active child in
  `useActiveChild()`. `SessionProvider` restores the session before rendering any screen:
  against the API it survives a reload; with the fake backend (dev preview) a full reload
  logs the user out — expected.
  There is no household entity: the household is the parent and their children, and its
  display name comes from `account.lastName` through `householdTitle()` /
  `householdLabel()` (`modules/auth/ui/format/household.ts`), which fall back when the
  name is empty. Screens behind login guard with `if (!account) return <Redirect href="/" />`
  (or `!activeChild` for child-scoped screens). Children always belong to a parent:
  list them via `listChildren.execute(account.id)`. A `Child` carries no `parentId`, as
  the API returns none (it scopes `/children` to the session); only `NewChild` has one,
  for the fake backend.
- A child profile is created with its parental consent (`ConsentGrant`: the
  `PRIVACY_POLICY_VERSION` accepted and `guardianAttested: true`), sent in the same
  `ChildRepository.create` call as `POST /children` does; the fake backend refuses it
  otherwise. A consent is never updated: `ConsentRepository` is read-only.
  The policy text lives in `modules/auth/ui/format/privacy-policy.ts` (route
  `/privacy`, readable signed out) and mirrors `docs/gdpr/record-of-processing.md`:
  changing what it says means updating both, and a change of substance (what is
  kept, why, where, for how long) also means raising `PRIVACY_POLICY_VERSION`
  (the record's « Changing the policy »).
- Passwords are stored in plain text in the in-memory adapter on purpose (front-only
  demo); hashing (scrypt, ADR-0003) is done by the API. Don't add crypto client-side.
- Screens needing the active child use `useActiveChild()` and must handle **both** states:
  `isLoading` (true while `selectChild` fetches the child) → render an empty
  `ScreenContainer` (never redirect while loading — this broke deep links once), then
  `!activeChild` → `<Redirect href="/" />`. `selectChild` rejects when the child can't be
  loaded: the caller shows the error; only the latest selection lands.
  The device remembers the active child's id, and nothing else, through the
  `ActiveChildPreference` port (`localStorage` on the web, `expo-secure-store` natively,
  picked by the `.native.ts` suffix). Once the session is known, the provider restores it
  (`RestoreActiveChild`: that child if still in the household, else the first one) and
  `isLoading` stays true until then; sign-out forgets it.
- A screen loads its data with `useAsyncData(key, load)` (`shared/ui/hooks/`), keyed by
  what the data depends on (`activeChild?.id ?? null`, `account?.id ?? null`), and shows
  `LoadStatus` (`shared/ui/components/`) until it is `ready`: a labelled `progressbar`
  while loading, a French `alert` and « Réessayer » on failure. The hook reloads on focus,
  drops answers for an older key or an unmounted screen, and `update()` applies what a
  mutation returned. Never a bare `useEffect` with `.then()` and no cancellation: with
  the network, a late answer shows another child's data.
- Multi-step flows keep their draft in a context (`useRitualDraft()`), reset it when the
  flow starts, and persist through a use case only at the final step.
- After a use case mutates the active child, refresh the context (`adoptChild(result)`).
- A profile is corrected with `UpdateChildProfile` (`/children/<id>/edit`, reached from the
  preferences and the household list): it sends only the fields that changed through
  `ChildRepository.update` (`PATCH /children/:id`) and returns the child as the backend
  reads it back, age range recomputed. Avatars are built-in codes (`CHILD_AVATARS`) drawn
  by `ChildAvatar`; a code the app doesn't know shows the initial.
- A profile is deleted with `DeleteChildProfile` (`/children/<id>/delete`, reached from the
  preferences), after two confirmations drawn in the app — never `Alert.alert`, which does
  nothing on the web: the « irréversible » warning, then the child's first name typed
  (`confirmsFirstName`). The backend deletes the child and its cascade
  (`DELETE /children/:id`), then the `ChildPhotoFiles` port erases the device's
  `photos/<childId>/` (a no-op adapter while photos are placeholders). The use case returns
  the household's first remaining child; `replaceActiveChild` makes it active, or leaves none
  and the screen opens the household.
- A child's data is exported with `ExportChildData` (`/children/<id>/export`, reached from
  the preferences): the screen says what the file holds, then the backend's document
  (`GET /children/:id/export`, port `ChildDataExportSource`) is saved by the
  `ExportFileSaver` port as `pousse-<first name>-<day>.json` (`exportFileName`). The web
  adapter downloads it; the `.native.ts` one rejects with `EXPORT_UNSUPPORTED` until
  `expo-sharing` is added. The fake backend builds the same document from its stores.
- In-memory data resets on full reload — expected until the API lands; don't "fix" it with
  ad-hoc persistence.

## 6. Verify before finishing

1. `npx tsc --noEmit` (run from `apps/mobile`) — must be clean.
2. Launch the web preview (config in `.claude/launch.json` at the repo root, runs
   `expo start --web` inside the `apps/mobile` workspace) and exercise the changed flow
   end-to-end, checking the accessibility tree, not just pixels.

## 7. Connecting to the API

- Every HTTP adapter goes through the one shared client in
  `src/shared/infrastructure/http/`: it depends on the `HttpClient`
  interface (`get`/`post`/`put`/`patch`/`delete`, JSON in and out), and
  `container.ts` builds the one `FetchHttpClient` (native `fetch`) the
  adapters receive, in `connectToApi()` along with the BetterAuth client
  (`ApiConnection`, `null` on the fake backend). A module's HTTP adapter is
  picked with `api ? new HttpXxx(api.http) : new InMemoryXxx(…)`. No adapter
  calls `fetch` itself, and no HTTP library is added.
- Base URL: `API_BASE_URL` (`api-base-url.ts`) reads `EXPO_PUBLIC_API_URL`,
  inlined by Expo at build time, and defaults to `/api` — on the PWA the
  Worker relays `/api/*` to the API on the same origin (ADR-0011). A native
  build has no origin: it must set an absolute URL, e.g.
  `https://<worker>/api`.
- Session cookie: every call goes out with `credentials: 'include'`. On the
  web the browser sends its `HttpOnly` cookie on its own (ADR-0010); the
  token never lands in JS storage. On native, `container.ts` passes the
  `sessionCookie` option, which reads the cookie the BetterAuth client keeps
  in `expo-secure-store`, and the client sends it as the `Cookie` header
  (ADR-0003). The client never calls `Platform`: the choice is made at
  composition (the web setup's `sessionCookie()` returns `null`).
- Errors: a failed call rejects with `ApiError` (`api-error.ts`), carrying
  the HTTP `status` and the API's English `code` from its `{ code, message }`
  body, or a client-side code: `NETWORK_UNAVAILABLE` (no response),
  `TIMEOUT` (15 s by default), `UNEXPECTED_RESPONSE` (a body that isn't the
  API's JSON). The module's adapter catches the codes it knows and rethrows
  them as its domain error (`AuthError`, `JournalError`, whose codes already
  match the API's), so screens keep using their formatters; anything else
  reaches the formatter's fallback copy. The API answers a schema failure
  with one generic `VALIDATION_FAILED` whose message names the field first
  (`body/birthDate …`): the adapter may read that field to pick the domain
  code (`auth/infrastructure/http/child-api-error.ts`). Where the port
  announces `null` (`findById`), the adapter returns it on the API's
  not-found code (`CHILD_NOT_FOUND`), not on any `404`. `ApiError.message`
  is English text for logs, never shown.
- Response bodies are typed by the caller (`get<ChildDto>(…)`), not
  validated: the adapter maps the API's shape onto the domain entity, in
  its own file next to the adapter.
- Local development: `expo start --web` serves no `/api`, and the API sends
  no CORS headers, so Metro can't call `http://localhost:3000`. To run the
  app against the local API (`docker compose up`), build the web export
  (`npx expo export -p web`) and serve it with `npx wrangler dev` from
  `apps/mobile`: the local Worker relays `/api/*` to `localhost:3000`.
  BetterAuth only trusts the `Origin` of its `BETTER_AUTH_URL` and refuses
  the other POSTs (403): set it in `.env` to the Worker's origin
  (`http://localhost:8787`), the public origin the browser sees.
