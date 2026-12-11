import { beforeEach, describe, expect, it } from '@jest/globals';
import { eq } from 'drizzle-orm';

import { child, journalEntry, photo } from '#/shared/db/schema.js';
import { seedCatalogs } from '#/shared/db/seed-catalogs.js';
import { insertChild, isoDate, signUpParent, type SignedInParent } from '../support/fixtures.js';
import { useTestApp } from '../support/test-app.js';

const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';

/** A photo as the app sends it: the file name only, the picture stays on the device. */
const PHOTO = { fileName: '3f2b9c4e-souvenir.jpg', mimeType: 'image/jpeg' } as const;

/** Photos the API refuses: a path in any shape instead of a file name, or a type it doesn't take. */
const INVALID_PHOTOS = [
  { case: 'an absolute Android path', photo: { ...PHOTO, fileName: '/data/user/0/app/a.jpg' } },
  { case: 'a file URI', photo: { ...PHOTO, fileName: 'file:///data/user/0/app/a.jpg' } },
  { case: 'a Windows path', photo: { ...PHOTO, fileName: 'C:\\Users\\lou\\a.jpg' } },
  { case: 'an empty file name', photo: { ...PHOTO, fileName: '' } },
  { case: 'a GIF', photo: { ...PHOTO, mimeType: 'image/gif' } },
  { case: 'no type', photo: { fileName: PHOTO.fileName } },
];

interface PhotoBody {
  readonly id: string;
  readonly takenOn: string;
  readonly journalEntryId: string | null;
  readonly emotionCode: string | null;
}

describe('memories routes', () => {
  const { app, db } = useTestApp();

  beforeEach(async () => {
    await seedCatalogs(db());
  });

  function listPhotos(parent: SignedInParent, childId: string) {
    return app().inject({
      method: 'GET',
      url: '/memories/photos',
      query: { childId },
      cookies: parent.cookies,
    });
  }

  function addPhoto(parent: SignedInParent, payload: Record<string, unknown>) {
    return app().inject({
      method: 'POST',
      url: '/memories/photos',
      cookies: parent.cookies,
      payload: { takenOn: isoDate(), ...PHOTO, ...payload },
    });
  }

  function deletePhoto(parent: SignedInParent, id: string) {
    return app().inject({
      method: 'DELETE',
      url: `/memories/photos/${id}`,
      cookies: parent.cookies,
    });
  }

  /** Writes the evening's entry through the journal, with its photo. */
  function createEntryWithPhoto(parent: SignedInParent, childId: string) {
    return app().inject({
      method: 'POST',
      url: '/journal/entries',
      cookies: parent.cookies,
      payload: {
        childId,
        emotionCode: 'proud',
        text: 'J’ai rangé ma chambre.',
        date: isoDate(),
        photo: PHOTO,
      },
    });
  }

  /** A parent with one child, signed in. */
  async function parentWithChild() {
    const parent = await signUpParent(app());
    const child = await insertChild(db(), parent.id);
    return { parent, child };
  }

  describe('authentication', () => {
    it.each([
      { method: 'GET', url: `/memories/photos?childId=${UNKNOWN_ID}` },
      { method: 'POST', url: '/memories/photos' },
      { method: 'DELETE', url: `/memories/photos/${UNKNOWN_ID}` },
    ] as const)('answers 401 UNAUTHORIZED to $method $url without a session', async (route) => {
      const response = await app().inject({ ...route });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual({ code: 'UNAUTHORIZED', message: expect.any(String) });
    });
  });

  describe('POST /memories/photos', () => {
    it('adds a photo on its own, without a journal entry', async () => {
      const { parent, child } = await parentWithChild();

      const response = await addPhoto(parent, { childId: child.id, takenOn: '2025-07-14' });

      expect(response.statusCode).toBe(201);
      // `toEqual`: a `createdAt` leaking past the schema would fail.
      expect(response.json()).toEqual({
        id: expect.any(String),
        childId: child.id,
        ...PHOTO,
        takenOn: '2025-07-14',
        journalEntryId: null,
        emotionCode: null,
      });
      expect(await db().select().from(photo)).toEqual([
        {
          id: response.json<PhotoBody>().id,
          childId: child.id,
          journalEntryId: null,
          takenOn: '2025-07-14',
          ...PHOTO,
          createdAt: expect.any(Date),
        },
      ]);
    });

    it('takes several photos the same day', async () => {
      const { parent, child } = await parentWithChild();

      await addPhoto(parent, { childId: child.id });
      const response = await addPhoto(parent, { childId: child.id, fileName: 'autre.jpg' });

      expect(response.statusCode).toBe(201);
      expect(await db().select().from(photo)).toHaveLength(2);
    });

    it.each(INVALID_PHOTOS)(
      'answers 400 VALIDATION_FAILED to a photo with $case',
      async ({ photo: invalid }) => {
        const { parent, child } = await parentWithChild();

        const response = await app().inject({
          method: 'POST',
          url: '/memories/photos',
          cookies: parent.cookies,
          payload: { childId: child.id, takenOn: isoDate(), ...invalid },
        });

        expect(response.statusCode).toBe(400);
        expect(response.json()).toMatchObject({ code: 'VALIDATION_FAILED' });
        expect(await db().select().from(photo)).toHaveLength(0);
      },
    );

    it.each([
      { case: 'without a day', payload: { takenOn: undefined } },
      { case: 'with a day that is not a date', payload: { takenOn: '2026-02-30' } },
      { case: 'with year 0000', payload: { takenOn: '0000-06-01' } },
      { case: 'without a child', payload: { childId: undefined } },
    ])('answers 400 VALIDATION_FAILED $case', async ({ payload }) => {
      const { parent, child } = await parentWithChild();

      const response = await addPhoto(parent, { childId: child.id, ...payload });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toMatchObject({ code: 'VALIDATION_FAILED' });
    });

    it('answers 404 CHILD_NOT_FOUND for a child of another parent', async () => {
      const { child } = await parentWithChild();
      const stranger = await signUpParent(app());

      const response = await addPhoto(stranger, { childId: child.id });

      expect(response.statusCode).toBe(404);
      expect(response.json()).toMatchObject({ code: 'CHILD_NOT_FOUND' });
      expect(await db().select().from(photo)).toHaveLength(0);
    });
  });

  describe('GET /memories/photos', () => {
    it('returns an empty gallery', async () => {
      const { parent, child } = await parentWithChild();

      const response = await listPhotos(parent, child.id);

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([]);
    });

    it("returns an entry's photo with its entry and emotion code", async () => {
      const { parent, child } = await parentWithChild();
      const entry = await createEntryWithPhoto(parent, child.id);

      const response = await listPhotos(parent, child.id);

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual([
        {
          id: expect.any(String),
          childId: child.id,
          ...PHOTO,
          takenOn: isoDate(),
          journalEntryId: entry.json<{ id: string }>().id,
          emotionCode: 'proud',
        },
      ]);
    });

    it('returns the newest day first, then the newest added first', async () => {
      const { parent, child } = await parentWithChild();
      await createEntryWithPhoto(parent, child.id);
      await addPhoto(parent, { childId: child.id, takenOn: '2025-01-01', fileName: 'vieux.jpg' });
      await addPhoto(parent, { childId: child.id, takenOn: '2026-01-01', fileName: 'premier.jpg' });
      await addPhoto(parent, { childId: child.id, takenOn: '2026-01-01', fileName: 'second.jpg' });
      // `now()` is the transaction's start: give the photos of that day distinct times.
      await db()
        .update(photo)
        .set({ createdAt: new Date('2026-01-01T19:00:00Z') })
        .where(eq(photo.fileName, 'premier.jpg'));
      await db()
        .update(photo)
        .set({ createdAt: new Date('2026-01-01T20:00:00Z') })
        .where(eq(photo.fileName, 'second.jpg'));

      const response = await listPhotos(parent, child.id);

      expect(
        response.json<(PhotoBody & { fileName: string })[]>().map(({ fileName }) => fileName),
      ).toEqual([PHOTO.fileName, 'second.jpg', 'premier.jpg', 'vieux.jpg']);
    });

    it("leaves a sibling's photos out", async () => {
      const { parent, child } = await parentWithChild();
      const sibling = await insertChild(db(), parent.id, { firstName: 'Noé' });
      await addPhoto(parent, { childId: sibling.id });

      const response = await listPhotos(parent, child.id);

      expect(response.json()).toEqual([]);
    });

    it('answers 404 CHILD_NOT_FOUND for a child of another parent', async () => {
      const { parent, child } = await parentWithChild();
      await addPhoto(parent, { childId: child.id });
      const stranger = await signUpParent(app());

      const response = await listPhotos(stranger, child.id);

      expect(response.statusCode).toBe(404);
      expect(response.json()).toMatchObject({ code: 'CHILD_NOT_FOUND' });
    });
  });

  describe('DELETE /memories/photos/:id', () => {
    it('removes a photo of the gallery', async () => {
      const { parent, child } = await parentWithChild();
      const added = await addPhoto(parent, { childId: child.id });

      const response = await deletePhoto(parent, added.json<PhotoBody>().id);

      expect(response.statusCode).toBe(204);
      expect(response.body).toBe('');
      expect(await db().select().from(photo)).toHaveLength(0);
    });

    it("removes an entry's photo and keeps the entry", async () => {
      const { parent, child } = await parentWithChild();
      const entry = await createEntryWithPhoto(parent, child.id);
      const [entryPhoto] = await listPhotos(parent, child.id).then((r) => r.json<PhotoBody[]>());
      if (!entryPhoto) throw new Error("Entry's photo was not written");

      const response = await deletePhoto(parent, entryPhoto.id);

      expect(response.statusCode).toBe(204);
      expect(await db().select().from(photo)).toHaveLength(0);
      const entries = await app().inject({
        method: 'GET',
        url: '/journal/entries',
        query: { childId: child.id },
        cookies: parent.cookies,
      });
      expect(entries.json()).toEqual([
        expect.objectContaining({ id: entry.json<{ id: string }>().id, photo: null }),
      ]);
    });

    it('answers 404 PHOTO_NOT_FOUND for a photo of another parent, and keeps it', async () => {
      const { parent, child } = await parentWithChild();
      const added = await addPhoto(parent, { childId: child.id });
      const stranger = await signUpParent(app());

      const response = await deletePhoto(stranger, added.json<PhotoBody>().id);

      expect(response.statusCode).toBe(404);
      expect(response.json()).toMatchObject({ code: 'PHOTO_NOT_FOUND' });
      expect(await db().select().from(photo)).toHaveLength(1);
    });

    it('answers 404 PHOTO_NOT_FOUND for an unknown photo', async () => {
      const { parent } = await parentWithChild();

      const response = await deletePhoto(parent, UNKNOWN_ID);

      expect(response.statusCode).toBe(404);
      expect(response.json()).toMatchObject({ code: 'PHOTO_NOT_FOUND' });
    });
  });

  describe('deleting the child', () => {
    it('deletes its photos, with or without an entry', async () => {
      const { parent, child: kid } = await parentWithChild();
      await createEntryWithPhoto(parent, kid.id);
      await addPhoto(parent, { childId: kid.id, takenOn: '2025-07-14' });

      await db().delete(child).where(eq(child.id, kid.id));

      expect(await db().select().from(photo)).toHaveLength(0);
      expect(await db().select().from(journalEntry)).toHaveLength(0);
    });
  });
});
