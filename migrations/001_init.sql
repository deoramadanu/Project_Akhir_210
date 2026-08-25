create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name varchar(100) not null,
  email varchar(255) unique not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name varchar(100) not null,
  key_hash text not null,
  key_prefix varchar(32) not null,
  is_active boolean not null default true,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists api_keys_key_hash_idx on api_keys(key_hash);
create index if not exists api_keys_user_id_idx on api_keys(user_id);

create table if not exists weather_data (
  id bigserial primary key,
  city varchar(100) not null,
  country varchar(100) not null,
  latitude numeric(8,5) not null,
  longitude numeric(8,5) not null,
  temperature_c numeric(5,2) not null,
  feels_like_c numeric(5,2) not null,
  humidity_percent integer not null check (humidity_percent between 0 and 100),
  wind_kph numeric(6,2) not null,
  condition varchar(80) not null,
  pressure_hpa numeric(7,2) not null,
  visibility_km numeric(6,2) not null,
  recorded_at timestamptz not null default now(),
  unique(city, country)
);

create table if not exists api_usage (
  id bigserial primary key,
  api_key_id uuid not null references api_keys(id) on delete cascade,
  endpoint varchar(255) not null,
  method varchar(10) not null,
  status_code integer not null,
  response_ms integer not null default 0,
  requested_at timestamptz not null default now()
);

create index if not exists weather_city_idx on weather_data(lower(city));
create index if not exists usage_key_time_idx on api_usage(api_key_id, requested_at desc);
