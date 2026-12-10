create extension if not exists pgcrypto;

do $$ begin
  create type word_status as enum ('new', 'learning', 'known');
exception
  when duplicate_object then null;
end $$;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email varchar(320) not null,
  password_hash text not null,
  display_name varchar(100) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists users_email_unique on users (email);

create table if not exists words (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  term varchar(180) not null,
  normalized_term varchar(180) not null,
  source_language varchar(12) not null default 'en',
  target_language varchar(12) not null default 'uk',
  phonetic varchar(180) not null default '',
  audio_url text not null default '',
  note text not null default '',
  status word_status not null default 'new',
  favorite boolean not null default false,
  encounter_count integer not null default 1 check (encounter_count > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists words_owner_term_languages_unique
  on words (user_id, normalized_term, source_language, target_language);
create index if not exists words_owner_status_idx on words (user_id, status);
create index if not exists words_owner_favorite_idx on words (user_id, favorite);
create index if not exists words_owner_term_idx on words (user_id, normalized_term);

create table if not exists translations (
  id uuid primary key default gen_random_uuid(),
  word_id uuid not null references words(id) on delete cascade,
  text varchar(500) not null,
  is_primary boolean not null default false,
  position integer not null default 0
);
create index if not exists translations_word_idx on translations (word_id);

create table if not exists contexts (
  id uuid primary key default gen_random_uuid(),
  word_id uuid not null references words(id) on delete cascade,
  source_text text not null,
  translated_text text not null default '',
  source_url text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists contexts_word_idx on contexts (word_id);

create table if not exists tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name varchar(80) not null,
  color varchar(16) not null default '#7c6df2'
);
create unique index if not exists tags_owner_name_unique on tags (user_id, name);

create table if not exists word_tags (
  word_id uuid not null references words(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  primary key (word_id, tag_id)
);
