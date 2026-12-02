-- CreateEnum
CREATE TYPE "http_method" AS ENUM ('GET', 'POST', 'PUT', 'PATCH', 'DELETE');

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actor_id" UUID,
    "session_id" UUID,
    "action" VARCHAR(100) NOT NULL,
    "entity_type" VARCHAR(100),
    "entity_id" UUID,
    "before_data" JSONB,
    "after_data" JSONB,
    "metadata" JSONB,
    "http_method" "http_method",
    "url" VARCHAR(2048),
    "request_id" VARCHAR(64),
    "ip_address" INET,
    "user_agent" VARCHAR(512),
    "device_id" VARCHAR(64),

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id","created_at")
);

-- CreateIndex
CREATE INDEX "audit_logs_entity_type_entity_id_created_at_idx" ON "audit_logs"("entity_type", "entity_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "audit_logs"
    ADD CONSTRAINT "audit_logs_action_format_check" CHECK ("action" ~ '^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$'),
    ADD CONSTRAINT "audit_logs_entity_check" CHECK (("entity_type" IS NULL) = ("entity_id" IS NULL)),
    ADD CONSTRAINT "audit_logs_entity_type_format_check" CHECK ("entity_type" ~ '^[a-z][a-z0-9_]*$'),
    ADD CONSTRAINT "audit_logs_request_check" CHECK (("http_method" IS NULL) = ("url" IS NULL)),
    ADD CONSTRAINT "audit_logs_url_format_check" CHECK ("url" LIKE '/%'),
    ADD CONSTRAINT "audit_logs_request_id_format_check" CHECK ("request_id" ~ '^[A-Za-z0-9._:-]{1,64}$'),
    ADD CONSTRAINT "audit_logs_device_id_format_check" CHECK ("device_id" ~ '^[A-Za-z0-9._:-]{1,64}$'),
    ADD CONSTRAINT "audit_logs_before_data_object_check" CHECK (jsonb_typeof("before_data") = 'object'),
    ADD CONSTRAINT "audit_logs_after_data_object_check" CHECK (jsonb_typeof("after_data") = 'object'),
    ADD CONSTRAINT "audit_logs_metadata_object_check" CHECK (jsonb_typeof("metadata") = 'object');

CREATE FUNCTION "audit_logs_prevent_modification"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs_prevent_modification: audit logs are append-only, % is not allowed', TG_OP
        USING ERRCODE = 'restrict_violation';
END;
$$;

CREATE TRIGGER "audit_logs_prevent_update_delete"
BEFORE UPDATE OR DELETE ON "audit_logs"
FOR EACH ROW EXECUTE FUNCTION "audit_logs_prevent_modification"();

CREATE TRIGGER "audit_logs_prevent_truncate"
BEFORE TRUNCATE ON "audit_logs"
FOR EACH STATEMENT EXECUTE FUNCTION "audit_logs_prevent_modification"();
