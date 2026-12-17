CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS market_ticks (
    id              BIGSERIAL PRIMARY KEY,
    session_date    DATE NOT NULL,
    ts_utc          TIMESTAMPTZ NOT NULL,
    instrument_key  TEXT NOT NULL,
    symbol          TEXT NOT NULL,
    feed_mode       TEXT NOT NULL,
    ltp             NUMERIC(14,4),
    ltq             BIGINT,
    volume          BIGINT,
    open_interest   BIGINT,
    bid_price       NUMERIC(14,4),
    ask_price       NUMERIC(14,4),
    bid_qty         BIGINT,
    ask_qty         BIGINT,
    depth_json      JSONB,
    quality_status  TEXT NOT NULL DEFAULT 'OK',
    UNIQUE (instrument_key, ts_utc)
);
CREATE INDEX IF NOT EXISTS idx_ticks_session_inst_ts ON market_ticks (session_date, instrument_key, ts_utc DESC);

CREATE TABLE IF NOT EXISTS market_candles (
    id              BIGSERIAL PRIMARY KEY,
    session_date    DATE NOT NULL,
    timeframe       TEXT NOT NULL CHECK (timeframe IN ('1m','3m','5m','15m','30m','1d')),
    bucket_start    TIMESTAMPTZ NOT NULL,
    instrument_key  TEXT NOT NULL,
    symbol          TEXT NOT NULL,
    open            NUMERIC(14,4) NOT NULL,
    high            NUMERIC(14,4) NOT NULL,
    low             NUMERIC(14,4) NOT NULL,
    close           NUMERIC(14,4) NOT NULL,
    volume          BIGINT,
    vwap            NUMERIC(14,4),
    open_interest   BIGINT,
    source          TEXT NOT NULL DEFAULT 'LIVE_WS',
    is_final        BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (instrument_key, timeframe, bucket_start)
);
CREATE INDEX IF NOT EXISTS idx_candles_lookup ON market_candles (session_date, symbol, timeframe, bucket_start ASC);

CREATE TABLE IF NOT EXISTS options_snapshots (
    id              BIGSERIAL PRIMARY KEY,
    session_date    DATE NOT NULL,
    snapshot_ts     TIMESTAMPTZ NOT NULL,
    underlying      TEXT NOT NULL,
    expiry_date     DATE NOT NULL,
    strike_price    NUMERIC(12,2) NOT NULL,
    option_type     TEXT NOT NULL CHECK (option_type IN ('CE','PE')),
    instrument_key  TEXT NOT NULL,
    spot_price      NUMERIC(14,4),
    ltp             NUMERIC(14,4),
    volume          BIGINT,
    open_interest   BIGINT,
    oi_change_day   BIGINT,
    iv              NUMERIC(10,4),
    quality_status  TEXT NOT NULL DEFAULT 'OK',
    UNIQUE (instrument_key, snapshot_ts)
);
CREATE INDEX IF NOT EXISTS idx_opt_snap_lookup ON options_snapshots (session_date, underlying, snapshot_ts DESC, strike_price);

CREATE TABLE IF NOT EXISTS oi_history (
    id              BIGSERIAL PRIMARY KEY,
    session_date    DATE NOT NULL,
    ts_utc          TIMESTAMPTZ NOT NULL,
    underlying      TEXT NOT NULL,
    expiry_date     DATE NOT NULL,
    strike_price    NUMERIC(12,2) NOT NULL,
    option_type     TEXT NOT NULL CHECK (option_type IN ('CE','PE')),
    baseline_oi     BIGINT,
    current_oi      BIGINT,
    delta_from_open BIGINT,
    delta_prev_snap BIGINT,
    UNIQUE (session_date, underlying, expiry_date, strike_price, option_type, ts_utc)
);
CREATE INDEX IF NOT EXISTS idx_oi_hist_session ON oi_history (session_date, underlying, ts_utc ASC);

CREATE TABLE IF NOT EXISTS iv_history (
    id              BIGSERIAL PRIMARY KEY,
    session_date    DATE NOT NULL,
    ts_utc          TIMESTAMPTZ NOT NULL,
    underlying      TEXT NOT NULL,
    expiry_date     DATE NOT NULL,
    strike_price    NUMERIC(12,2) NOT NULL,
    option_type     TEXT NOT NULL CHECK (option_type IN ('CE','PE')),
    iv              NUMERIC(10,4),
    iv_change_open  NUMERIC(10,4),
    iv_source       TEXT NOT NULL DEFAULT 'UPSTOX_V3',
    UNIQUE (session_date, underlying, expiry_date, strike_price, option_type, ts_utc)
);

CREATE TABLE IF NOT EXISTS greeks_history (
    id              BIGSERIAL PRIMARY KEY,
    session_date    DATE NOT NULL,
    ts_utc          TIMESTAMPTZ NOT NULL,
    instrument_key  TEXT NOT NULL,
    underlying      TEXT NOT NULL,
    strike_price    NUMERIC(12,2) NOT NULL,
    option_type     TEXT NOT NULL CHECK (option_type IN ('CE','PE')),
    delta           NUMERIC(10,6),
    gamma           NUMERIC(12,8),
    theta           NUMERIC(12,6),
    vega            NUMERIC(12,6),
    gamma_exposure  NUMERIC(18,2),
    source          TEXT NOT NULL DEFAULT 'UPSTOX_V3',
    UNIQUE (instrument_key, ts_utc)
);

CREATE TABLE IF NOT EXISTS session_statistics (
    session_date         DATE NOT NULL,
    underlying           TEXT NOT NULL,
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_finalized         BOOLEAN NOT NULL DEFAULT FALSE,
    open_price           NUMERIC(14,4),
    running_high         NUMERIC(14,4),
    running_low          NUMERIC(14,4),
    close_price          NUMERIC(14,4),
    opening_range_high   NUMERIC(14,4),
    opening_range_low    NUMERIC(14,4),
    cum_volume           BIGINT DEFAULT 0,
    cum_pv               NUMERIC(22,4) DEFAULT 0,
    session_vwap         NUMERIC(14,4),
    vwap_crossovers      INT DEFAULT 0,
    vwap_rejections      INT DEFAULT 0,
    secs_above_vwap      INT DEFAULT 0,
    secs_below_vwap      INT DEFAULT 0,
    trend_state          TEXT,
    breadth_json         JSONB,
    state_checkpoint     JSONB NOT NULL,
    PRIMARY KEY (session_date, underlying)
);

CREATE TABLE IF NOT EXISTS market_events (
    id              BIGSERIAL PRIMARY KEY,
    session_date    DATE NOT NULL,
    ts_utc          TIMESTAMPTZ NOT NULL,
    underlying      TEXT NOT NULL,
    timeframe       TEXT,
    event_type      TEXT NOT NULL,
    severity        TEXT NOT NULL DEFAULT 'MEDIUM',
    price_level     NUMERIC(14,4),
    details_json    JSONB NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_session_ts ON market_events (session_date, underlying, ts_utc ASC);

CREATE TABLE IF NOT EXISTS technical_indicators (
    id              BIGSERIAL PRIMARY KEY,
    session_date    DATE NOT NULL,
    ts_utc          TIMESTAMPTZ NOT NULL,
    instrument_key  TEXT NOT NULL,
    timeframe       TEXT NOT NULL,
    vwap            NUMERIC(14,4),
    vwap_slope      NUMERIC(12,6),
    vwap_dist_pct   NUMERIC(10,4),
    rel_volume      NUMERIC(10,4),
    ema_9           NUMERIC(14,4),
    supertrend_val  NUMERIC(14,4),
    supertrend_dir  SMALLINT,
    india_vix       NUMERIC(10,4),
    extras_json     JSONB,
    UNIQUE (instrument_key, timeframe, ts_utc)
);

CREATE TABLE IF NOT EXISTS ai_analysis_history (
    id                  BIGSERIAL PRIMARY KEY,
    session_date        DATE NOT NULL,
    ts_utc              TIMESTAMPTZ NOT NULL,
    underlying          TEXT NOT NULL,
    analysis_window_end TIMESTAMPTZ NOT NULL,
    data_completeness   NUMERIC(5,2) NOT NULL,
    missing_intervals   JSONB,
    context_payload     JSONB NOT NULL,
    analysis_json       JSONB NOT NULL,
    confidence_level    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_hist_session ON ai_analysis_history (session_date, underlying, ts_utc DESC);

CREATE TABLE IF NOT EXISTS commentary_history (
    id                  BIGSERIAL PRIMARY KEY,
    session_date        DATE NOT NULL,
    ts_utc              TIMESTAMPTZ NOT NULL,
    underlying          TEXT NOT NULL,
    prev_commentary_id  BIGINT REFERENCES commentary_history(id),
    commentary_text     TEXT NOT NULL,
    delta_from_prev     TEXT
);

CREATE TABLE IF NOT EXISTS data_quality_logs (
    id              BIGSERIAL PRIMARY KEY,
    session_date    DATE NOT NULL,
    ts_utc          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    component       TEXT NOT NULL,
    severity        TEXT NOT NULL,
    gap_start       TIMESTAMPTZ,
    gap_end         TIMESTAMPTZ,
    message         TEXT NOT NULL,
    metadata_json   JSONB
);
