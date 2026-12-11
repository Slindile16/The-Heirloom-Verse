-- Development schema for a new Heirloom Verse database.
-- PostgreSQL's image applies this once when creating a fresh local volume.
BEGIN;
CREATE SCHEMA IF NOT EXISTS app;

CREATE TABLE IF NOT EXISTS app.users (
    id uuid PRIMARY KEY,
    email text NOT NULL UNIQUE,
    first_name text NOT NULL,
    last_name text NOT NULL,
    password_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS app.auth_sessions (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES app.users(id) ON DELETE CASCADE,
    expires_at bigint NOT NULL
);
CREATE INDEX IF NOT EXISTS auth_sessions_user_idx ON app.auth_sessions(user_id);
CREATE INDEX IF NOT EXISTS auth_sessions_expiry_idx ON app.auth_sessions(expires_at);

CREATE TABLE IF NOT EXISTS app.reviews (
    product_id text NOT NULL,
    session text NOT NULL,
    name text NOT NULL,
    rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (product_id, session)
);
CREATE INDEX IF NOT EXISTS reviews_recent_idx ON app.reviews(created_at DESC);

CREATE TABLE IF NOT EXISTS app.checkouts (
    session text NOT NULL,
    request_key text NOT NULL,
    payload_hash text NOT NULL,
    state text NOT NULL CHECK (state IN ('pending', 'accepted', 'unknown')),
    order_id text,
    customer jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    selection_snapshot jsonb,
    user_id uuid NOT NULL REFERENCES app.users(id) ON DELETE CASCADE,
    PRIMARY KEY (session, request_key)
);
CREATE INDEX IF NOT EXISTS checkouts_account_idx ON app.checkouts(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS checkouts_order_idx ON app.checkouts(user_id, order_id);
COMMIT;
