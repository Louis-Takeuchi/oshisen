-- 候補者へのメッセージ送信機能の保存先（非公開）。
-- 適用：npm run messages:migrate（何度流しても同じ結果になる）。
--
-- 公開APIから見えないよう、専用スキーマに置き、全テーブルで RLS を有効にする
-- （Supabase は public スキーマを匿名キーのAPIに公開するため）。
-- サイトのサーバーは、テーブルの持ち主の接続（接続文字列）でだけ読み書きする。

create schema if not exists oshisen_private;

create table if not exists oshisen_private.messages (
  id text primary key,
  number text,
  candidate_id text not null,
  source text not null check (source in ('results', 'profile')),
  theme text not null default '',
  body text not null,
  delivery_body text,
  nickname text not null default '',
  age_band text not null default 'none',
  area text not null default 'none',
  sender_email_enc text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'delivered', 'rejected', 'held')),
  reject_reason text,
  preserved boolean not null default false,
  personal_info_flag boolean not null default false,
  reviewed_by text,
  reviewed_at timestamptz,
  delivered_at timestamptz,
  reply_forwarded_at timestamptz,
  status_changed_at timestamptz not null,
  client_hash text not null,
  created_at timestamptz not null
);

-- 前の版で作ったテーブルにも、メッセージ番号と返信の転送日時を足す。
alter table oshisen_private.messages add column if not exists number text;
alter table oshisen_private.messages add column if not exists reply_forwarded_at timestamptz;

-- メッセージ番号は重ならない（候補者の返信がどのメッセージ宛てかを番号で確かめるため）。
create unique index if not exists messages_number
  on oshisen_private.messages (number);
create index if not exists messages_status_created
  on oshisen_private.messages (status, created_at);
create index if not exists messages_client_created
  on oshisen_private.messages (client_hash, created_at);

create table if not exists oshisen_private.message_recipients (
  candidate_id text primary key,
  status text not null
    check (status in ('accepting', 'requested', 'preparing', 'paused', 'declined')),
  delivery_email text not null default '',
  consent_at timestamptz,
  consent_by text not null default '',
  continue_after_election boolean,
  note text not null default '',
  updated_at timestamptz not null,
  updated_by text not null default ''
);

create table if not exists oshisen_private.message_counts (
  day date not null,
  kind text not null check (kind in ('click', 'submitted', 'approved')),
  source text not null,
  count integer not null default 0,
  primary key (day, kind, source)
);

create table if not exists oshisen_private.message_delivered_counts (
  candidate_id text not null,
  day date not null,
  count integer not null default 0,
  primary key (candidate_id, day)
);

create table if not exists oshisen_private.message_login_failures (
  admin_id text not null,
  at timestamptz not null
);

create index if not exists message_login_failures_admin_at
  on oshisen_private.message_login_failures (admin_id, at);

create table if not exists oshisen_private.message_audit (
  id bigint generated always as identity primary key,
  at timestamptz not null,
  actor text not null,
  action text not null,
  target text not null default '',
  detail text not null default ''
);

alter table oshisen_private.messages enable row level security;
alter table oshisen_private.message_recipients enable row level security;
alter table oshisen_private.message_counts enable row level security;
alter table oshisen_private.message_delivered_counts enable row level security;
alter table oshisen_private.message_login_failures enable row level security;
alter table oshisen_private.message_audit enable row level security;
