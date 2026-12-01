CREATE FUNCTION "users_prevent_delete"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'users_prevent_delete: users cannot be deleted, deactivate them instead'
        USING ERRCODE = 'restrict_violation';
END;
$$;

CREATE TRIGGER "users_prevent_delete"
BEFORE DELETE ON "users"
FOR EACH ROW EXECUTE FUNCTION "users_prevent_delete"();

CREATE TRIGGER "users_prevent_truncate"
BEFORE TRUNCATE ON "users"
FOR EACH STATEMENT EXECUTE FUNCTION "users_prevent_delete"();
