ALTER TABLE "photo" DROP CONSTRAINT "photo_journal_entry_id_journal_entry_id_fkey";--> statement-breakpoint
ALTER TABLE "photo" ADD COLUMN "child_id" uuid;--> statement-breakpoint
ALTER TABLE "photo" ADD COLUMN "taken_on" date;--> statement-breakpoint
-- Existing photos all belong to an entry: they take its child and its day.
UPDATE "photo" SET "child_id" = "journal_entry"."child_id", "taken_on" = "journal_entry"."date" FROM "journal_entry" WHERE "journal_entry"."id" = "photo"."journal_entry_id";--> statement-breakpoint
ALTER TABLE "photo" ALTER COLUMN "child_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "photo" ALTER COLUMN "taken_on" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "photo" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "photo" ALTER COLUMN "journal_entry_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "journal_entry" ADD CONSTRAINT "journal_entry_id_child_id_unique" UNIQUE("id","child_id");--> statement-breakpoint
CREATE INDEX "photo_child_id_taken_on_idx" ON "photo" ("child_id","taken_on");--> statement-breakpoint
ALTER TABLE "photo" ADD CONSTRAINT "photo_child_id_child_id_fkey" FOREIGN KEY ("child_id") REFERENCES "child"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "photo" ADD CONSTRAINT "photo_journal_entry_child_fk" FOREIGN KEY ("journal_entry_id","child_id") REFERENCES "journal_entry"("id","child_id") ON DELETE CASCADE;