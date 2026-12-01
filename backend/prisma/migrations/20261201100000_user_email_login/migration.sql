ALTER TABLE "users" DROP CONSTRAINT "users_username_format_check";

ALTER INDEX "users_username_key" RENAME TO "users_email_key";

ALTER TABLE "users" RENAME COLUMN "username" TO "email";

ALTER TABLE "users"
    ALTER COLUMN "email" TYPE VARCHAR(254),
    ALTER COLUMN "email" DROP NOT NULL;

UPDATE "users"
SET "email" = NULL,
    "version" = "version" + 1,
    "updated_at" = CURRENT_TIMESTAMP
WHERE "is_system";

ALTER TABLE "users"
    ADD CONSTRAINT "users_email_format_check" CHECK ("email" ~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$'),
    ADD CONSTRAINT "users_email_required_check" CHECK ("is_system" = ("email" IS NULL));
