import { CompleteEveningRitual } from '@/modules/journal/application/use-cases/complete-evening-ritual';
import { ChooseChallenge } from '@/modules/challenges/application/use-cases/choose-challenge';
import { CompleteChallenge } from '@/modules/challenges/application/use-cases/complete-challenge';
import { CreateChildProfile } from '@/modules/auth/application/use-cases/create-child-profile';
import { DeleteChildProfile } from '@/modules/auth/application/use-cases/delete-child-profile';
import { ExportChildData } from '@/modules/auth/application/use-cases/export-child-data';
import { ForgetActiveChild } from '@/modules/auth/application/use-cases/forget-active-child';
import { GetChild } from '@/modules/auth/application/use-cases/get-child';
import { GetEveningStreak } from '@/modules/journal/application/use-cases/get-evening-streak';
import { GetJournalWeek } from '@/modules/journal/application/use-cases/get-journal-week';
import { GetPhotoMemories } from '@/modules/memories/application/use-cases/get-photo-memories';
import { GetBadges } from '@/modules/challenges/application/use-cases/get-badges';
import { GetWeekChallenges } from '@/modules/challenges/application/use-cases/get-week-challenges';
import { ListChildren } from '@/modules/auth/application/use-cases/list-children';
import { ListEmotions } from '@/modules/journal/application/use-cases/list-emotions';
import { PickRitualPhoto } from '@/modules/journal/application/use-cases/pick-ritual-photo';
import { RegisterParent } from '@/modules/auth/application/use-cases/register-parent';
import { RememberActiveChild } from '@/modules/auth/application/use-cases/remember-active-child';
import { RestoreActiveChild } from '@/modules/auth/application/use-cases/restore-active-child';
import { RestoreSession } from '@/modules/auth/application/use-cases/restore-session';
import { SetEveningReminder } from '@/modules/auth/application/use-cases/set-evening-reminder';
import { SignInParent } from '@/modules/auth/application/use-cases/sign-in-parent';
import { SignOutParent } from '@/modules/auth/application/use-cases/sign-out-parent';
import { UpdateChildProfile } from '@/modules/auth/application/use-cases/update-child-profile';
import { UpdateParentName } from '@/modules/auth/application/use-cases/update-parent-name';
import { BetterAuthGateway } from '@/modules/auth/infrastructure/http/better-auth-gateway';
import { createAuthClientSetup } from '@/modules/auth/infrastructure/http/auth-client-setup';
import { DeviceActiveChildPreference } from '@/modules/auth/infrastructure/device/device-active-child-preference';
import { DeviceExportFileSaver } from '@/modules/auth/infrastructure/device/device-export-file-saver';
import { PlaceholderChildPhotoFiles } from '@/modules/auth/infrastructure/device/placeholder-child-photo-files';
import { HttpChildDataExportSource } from '@/modules/auth/infrastructure/http/http-child-data-export-source';
import { HttpChildRepository } from '@/modules/auth/infrastructure/http/http-child-repository';
import { HttpConsentRepository } from '@/modules/auth/infrastructure/http/http-consent-repository';
import type { ParentAuthClient } from '@/modules/auth/infrastructure/http/parent-auth-client';
import type { ChildDataExportSource } from '@/modules/auth/domain/ports/child-data-export-source';
import type { ChildRepository } from '@/modules/auth/domain/ports/child-repository';
import type { ConsentRepository } from '@/modules/auth/domain/ports/consent-repository';
import { API_BASE_URL } from '@/shared/infrastructure/http/api-base-url';
import { FetchHttpClient } from '@/shared/infrastructure/http/fetch-http-client';
import type { HttpClient } from '@/shared/infrastructure/http/http-client';
import { SequentialIdGenerator } from '@/shared/infrastructure/ids/sequential-id-generator';
import type { AuthGateway } from '@/modules/auth/domain/ports/auth-gateway';
import type { EmotionCatalog } from '@/modules/journal/domain/ports/emotion-catalog';
import type { JournalEntryRepository } from '@/modules/journal/domain/ports/journal-entry-repository';
import { HttpEmotionCatalog } from '@/modules/journal/infrastructure/http/http-emotion-catalog';
import { HttpJournalEntryRepository } from '@/modules/journal/infrastructure/http/http-journal-entry-repository';
import { InMemoryAuthGateway } from '@/modules/auth/infrastructure/persistence/in-memory/in-memory-auth-gateway';
import {
  InMemoryChildDataExportSource,
  type ChildDataRows,
} from '@/modules/auth/infrastructure/persistence/in-memory/in-memory-child-data-export-source';
import { InMemoryChildRepository } from '@/modules/auth/infrastructure/persistence/in-memory/in-memory-child-repository';
import { InMemoryConsentRepository } from '@/modules/auth/infrastructure/persistence/in-memory/in-memory-consent-repository';
import { InMemoryEmotionCatalog } from '@/modules/journal/infrastructure/persistence/in-memory/in-memory-emotion-catalog';
import { InMemoryJournalEntryRepository } from '@/modules/journal/infrastructure/persistence/in-memory/in-memory-journal-entry-repository';
import { PlaceholderPhotoPicker } from '@/modules/journal/infrastructure/device/placeholder-photo-picker';
import { InMemoryParentAccountRepository } from '@/modules/auth/infrastructure/persistence/in-memory/in-memory-parent-account-repository';
import type { PhotoMemoryRepository } from '@/modules/memories/domain/ports/photo-memory-repository';
import { HttpPhotoMemoryRepository } from '@/modules/memories/infrastructure/http/http-photo-memory-repository';
import { InMemoryPhotoMemoryRepository } from '@/modules/memories/infrastructure/persistence/in-memory/in-memory-photo-memory-repository';
import { seedPhotoMemories } from '@/modules/memories/infrastructure/persistence/in-memory/seed';
import type { BadgeRepository } from '@/modules/challenges/domain/ports/badge-repository';
import type { ChildChallengeRepository } from '@/modules/challenges/domain/ports/child-challenge-repository';
import { HttpBadgeRepository } from '@/modules/challenges/infrastructure/http/http-badge-repository';
import { HttpChildChallengeRepository } from '@/modules/challenges/infrastructure/http/http-child-challenge-repository';
import { InMemoryBadgeRepository } from '@/modules/challenges/infrastructure/persistence/in-memory/in-memory-badge-repository';
import { InMemoryChildChallengeRepository } from '@/modules/challenges/infrastructure/persistence/in-memory/in-memory-child-challenge-repository';
import {
  seedChildren,
  seedConsents,
  seedParentAccounts,
} from '@/modules/auth/infrastructure/persistence/in-memory/seed';
import {
  seedBadgeAwards,
  seedBadgeCatalog,
  seedChallengeCatalog,
  seedChildChallenges,
} from '@/modules/challenges/infrastructure/persistence/in-memory/seed';
import {
  seedEmotions,
  seedJournalEntries,
} from '@/modules/journal/infrastructure/persistence/in-memory/seed';
import { SystemClock } from '@/shared/infrastructure/time/system-clock';

export interface AppServices {
  /** True while auth runs on the fake backend, whose demo accounts the login screen lists. */
  readonly hasDemoAccounts: boolean;
  readonly restoreSession: RestoreSession;
  readonly signInParent: SignInParent;
  readonly registerParent: RegisterParent;
  readonly signOutParent: SignOutParent;
  readonly updateParentName: UpdateParentName;
  readonly createChildProfile: CreateChildProfile;
  readonly listChildren: ListChildren;
  readonly getChild: GetChild;
  readonly restoreActiveChild: RestoreActiveChild;
  readonly rememberActiveChild: RememberActiveChild;
  readonly forgetActiveChild: ForgetActiveChild;
  readonly updateChildProfile: UpdateChildProfile;
  readonly deleteChildProfile: DeleteChildProfile;
  readonly exportChildData: ExportChildData;
  readonly completeEveningRitual: CompleteEveningRitual;
  readonly getJournalWeek: GetJournalWeek;
  readonly getPhotoMemories: GetPhotoMemories;
  readonly getEveningStreak: GetEveningStreak;
  readonly listEmotions: ListEmotions;
  readonly pickRitualPhoto: PickRitualPhoto;
  readonly getWeekChallenges: GetWeekChallenges;
  readonly chooseChallenge: ChooseChallenge;
  readonly completeChallenge: CompleteChallenge;
  readonly getBadges: GetBadges;
  readonly setEveningReminder: SetEveningReminder;
}

/**
 * The API's public URL (e.g. `https://…/api`), inlined at bundle time.
 * Required by a native build; the web app falls back to `/api` on its own
 * origin, forwarded to the API by the Worker (ADR-0011). The API answers no
 * CORS: on the web, only a URL on the page's own origin works.
 */
const API_URL = process.env.EXPO_PUBLIC_API_URL;

/**
 * The app talks to the API, except under `expo start` without an API URL:
 * the dev preview has no Worker to forward `/api`, so it keeps the whole fake
 * backend (in-memory adapters and their demo accounts). Never a mix: the fake
 * backend's ids mean nothing to the API.
 */
const USES_FAKE_BACKEND = __DEV__ && !API_URL;

/** What every HTTP adapter shares: the BetterAuth client and the one HTTP client. */
interface ApiConnection {
  readonly authClient: ParentAuthClient;
  readonly http: HttpClient;
}

/**
 * Built once. Business requests carry the session cookie the auth client
 * keeps: on native, `sessionCookie()` reads it from secure storage; on the
 * web it returns `null` and the browser sends its `HttpOnly` cookie.
 */
function connectToApi(): ApiConnection {
  const setup = createAuthClientSetup(API_URL);
  return {
    authClient: setup.client,
    http: new FetchHttpClient({ baseUrl: API_BASE_URL, sessionCookie: setup.sessionCookie }),
  };
}

interface ChildAdapters {
  readonly children: ChildRepository;
  readonly consents: ConsentRepository;
}

function createChildAdapters(
  api: ApiConnection | null,
  idGenerator: SequentialIdGenerator,
  clock: SystemClock,
): ChildAdapters {
  if (api) {
    return {
      children: new HttpChildRepository(api.http),
      consents: new HttpConsentRepository(api.http),
    };
  }
  const consents = new InMemoryConsentRepository(seedConsents, clock);
  return {
    children: new InMemoryChildRepository(seedChildren, consents, idGenerator, clock),
    consents,
  };
}

interface JournalAndChallengeAdapters {
  readonly journal: JournalEntryRepository;
  readonly emotions: EmotionCatalog;
  readonly photos: PhotoMemoryRepository;
  readonly badges: BadgeRepository;
  readonly challenges: ChildChallengeRepository;
  /** On the fake backend, put together from these modules' stores, as the API does. */
  readonly childDataExport: ChildDataExportSource;
}

/**
 * The API awards badges on its own after an entry or a completed challenge,
 * and keeps an entry's photo in the gallery. The fake backend shares one
 * badge repository between the journal and the challenges, and hands the
 * journal's photos to the gallery, to do the same.
 */
function createJournalAndChallengeAdapters(
  api: ApiConnection | null,
  { children, consents }: ChildAdapters,
  idGenerator: SequentialIdGenerator,
  clock: SystemClock,
): JournalAndChallengeAdapters {
  if (api) {
    return {
      journal: new HttpJournalEntryRepository(api.http),
      emotions: new HttpEmotionCatalog(api.http),
      photos: new HttpPhotoMemoryRepository(api.http),
      badges: new HttpBadgeRepository(api.http),
      challenges: new HttpChildChallengeRepository(api.http),
      childDataExport: new HttpChildDataExportSource(api.http),
    };
  }
  const childExists = async (childId: string) => (await children.findById(childId)) !== null;
  const badges = new InMemoryBadgeRepository(seedBadgeCatalog, seedBadgeAwards, childExists, clock);
  const photos = new InMemoryPhotoMemoryRepository(seedPhotoMemories, childExists, idGenerator);
  const journal = new InMemoryJournalEntryRepository(
    seedJournalEntries,
    seedEmotions,
    childExists,
    (childId, streak) => badges.awardForEvening(childId, { streak }),
    (entry, photo) =>
      photos.saveForEntry({
        childId: entry.childId,
        fileName: photo.fileName,
        mimeType: photo.mimeType,
        takenOn: entry.date,
        journalEntryId: entry.id,
        emotionCode: entry.emotionCode,
      }),
    idGenerator,
    clock,
  );
  const challenges = new InMemoryChildChallengeRepository(
    seedChallengeCatalog,
    seedChildChallenges,
    async (childId) => (await children.findById(childId))?.ageRange ?? null,
    badges,
    idGenerator,
    clock,
  );
  return {
    journal,
    emotions: new InMemoryEmotionCatalog(seedEmotions),
    photos,
    badges,
    challenges,
    childDataExport: new InMemoryChildDataExportSource(
      children,
      consents,
      async (childId): Promise<ChildDataRows> => ({
        journalEntries: journal.listByChild(childId),
        photos: await photos.findByChildId(childId),
        challenges: challenges.listByChild(childId),
        badges: await badges.findByChildId(childId),
      }),
      clock,
    ),
  };
}

/**
 * Composition root: wires use cases to their adapters. Every port goes to
 * the API (`connectToApi`) unless the fake backend is on; then the in-memory
 * adapters act as the backend: like the API, they generate ids and
 * timestamps and award badges. Switching to the API only changes the
 * adapters.
 */
export function createAppServices(): AppServices {
  const idGenerator = new SequentialIdGenerator('pousse');
  const clock = new SystemClock();
  const api = USES_FAKE_BACKEND ? null : connectToApi();

  const authGateway: AuthGateway = api
    ? new BetterAuthGateway(api.authClient)
    : new InMemoryAuthGateway(new InMemoryParentAccountRepository(seedParentAccounts), idGenerator);
  const childAdapters = createChildAdapters(api, idGenerator, clock);
  const childRepository = childAdapters.children;
  const {
    journal: journalRepository,
    emotions: emotionCatalog,
    photos: photoRepository,
    badges: badgeRepository,
    challenges: challengeRepository,
    childDataExport: childDataExportSource,
  } = createJournalAndChallengeAdapters(api, childAdapters, idGenerator, clock);
  // Device state, not backend data: the same adapter on the fake backend and the API.
  const activeChildPreference = new DeviceActiveChildPreference();

  return {
    hasDemoAccounts: USES_FAKE_BACKEND,
    restoreSession: new RestoreSession(authGateway),
    signInParent: new SignInParent(authGateway),
    registerParent: new RegisterParent(authGateway),
    signOutParent: new SignOutParent(authGateway),
    updateParentName: new UpdateParentName(authGateway),
    createChildProfile: new CreateChildProfile(childRepository),
    listChildren: new ListChildren(childRepository),
    getChild: new GetChild(childRepository),
    restoreActiveChild: new RestoreActiveChild(childRepository, activeChildPreference),
    rememberActiveChild: new RememberActiveChild(activeChildPreference),
    forgetActiveChild: new ForgetActiveChild(activeChildPreference),
    updateChildProfile: new UpdateChildProfile(childRepository),
    deleteChildProfile: new DeleteChildProfile(childRepository, new PlaceholderChildPhotoFiles()),
    exportChildData: new ExportChildData(childDataExportSource, new DeviceExportFileSaver()),
    completeEveningRitual: new CompleteEveningRitual(journalRepository),
    getJournalWeek: new GetJournalWeek(journalRepository),
    getPhotoMemories: new GetPhotoMemories(photoRepository),
    getEveningStreak: new GetEveningStreak(journalRepository),
    listEmotions: new ListEmotions(emotionCatalog),
    pickRitualPhoto: new PickRitualPhoto(new PlaceholderPhotoPicker()),
    getWeekChallenges: new GetWeekChallenges(challengeRepository),
    chooseChallenge: new ChooseChallenge(challengeRepository),
    completeChallenge: new CompleteChallenge(challengeRepository),
    getBadges: new GetBadges(badgeRepository),
    setEveningReminder: new SetEveningReminder(childRepository),
  };
}
