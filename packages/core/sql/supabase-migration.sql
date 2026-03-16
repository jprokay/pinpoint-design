-- ============================================================================
-- Pinpoint — Supabase Migration
--
-- Run this in your Supabase SQL editor or as a migration.
-- Creates two tables: pinpoint_comments and pinpoint_chat
-- with RLS policies for open read/write access.
--
-- Customize the policies to match your auth model.
-- ============================================================================

-- Comments table
create table if not exists pinpoint_comments (
  id uuid primary key default gen_random_uuid(),
  screen text not null,
  x double precision not null,
  y double precision not null,
  selector text not null default '',
  element_text text not null default '',
  text text not null,
  author text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Chat messages table
create table if not exists pinpoint_chat (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  author text not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table pinpoint_comments enable row level security;
alter table pinpoint_chat enable row level security;

-- Open policies (anyone can read and write)
-- Replace these with auth-based policies for production use.
create policy "Anyone can read comments"
  on pinpoint_comments for select using (true);

create policy "Anyone can insert comments"
  on pinpoint_comments for insert with check (true);

create policy "Anyone can update comments"
  on pinpoint_comments for update using (true);

create policy "Anyone can delete comments"
  on pinpoint_comments for delete using (true);

create policy "Anyone can read chat"
  on pinpoint_chat for select using (true);

create policy "Anyone can insert chat"
  on pinpoint_chat for insert with check (true);

-- Enable Realtime for both tables
alter publication supabase_realtime add table pinpoint_comments;
alter publication supabase_realtime add table pinpoint_chat;
