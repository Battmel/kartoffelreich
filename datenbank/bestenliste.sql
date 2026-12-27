-- Rangliste und Bewertungen für das Kartoffelreich (Supabase).
-- Alles markieren, kopieren, in Supabase unter "SQL Editor" einfügen und auf "Run" klicken.
-- Darf mehrmals ausgeführt werden; vorhandene Punkte bleiben erhalten.

create table if not exists kor_regeln (
  spiel text primary key,
  sockel numeric not null,          -- so viele Punkte sind immer möglich
  je_sekunde numeric not null,      -- dazu höchstens so viele je gespielter Sekunde
  hoechstens numeric not null,      -- absolute Obergrenze
  mindestdauer int not null,        -- kürzere Runden gelten nicht
  mehrfach boolean not null default false  -- Klickerspiel: eine Startmarke für viele Einträge
);
insert into kor_regeln values
  ('ernte',  300, 300,   18000,  50, false),
  ('hau',    100, 120,  200000,   3, false),
  ('ofen',   200, 100,  200000,   2, false),
  ('runner',  60,  30,  500000,   2, false),
  ('pommes', 200, 200,  500000,   2, false),
  ('koenig', 5000,  0,    1e15,   0, true),
  ('turm',   200,  90,   70000,   5, false)
on conflict (spiel) do update set sockel = excluded.sockel, je_sekunde = excluded.je_sekunde,
  hoechstens = excluded.hoechstens, mindestdauer = excluded.mindestdauer, mehrfach = excluded.mehrfach;

create table if not exists kor_laeufe (
  id uuid primary key default gen_random_uuid(),
  spiel text not null references kor_regeln,
  beginn timestamptz not null default now(),
  benutzt boolean not null default false
);
create table if not exists kor_punkte (
  id bigint generated always as identity primary key,
  spiel text not null references kor_regeln,
  name text not null,
  punkte bigint not null check (punkte > 0),
  zeit timestamptz not null default now()
);
create index if not exists kor_punkte_liste on kor_punkte (spiel, zeit desc, punkte desc);
create index if not exists kor_laeufe_beginn on kor_laeufe (beginn);

-- Zählt Anfragen je Anschluss. Gespeichert wird nur ein Prüfwert der Adresse, höchstens einen Tag lang.
create table if not exists kor_bremse (wer text not null, was text not null, zeit timestamptz not null default now());
create index if not exists kor_bremse_wer on kor_bremse (wer, was, zeit);
create table if not exists kor_salz (id int primary key default 1 check (id = 1), wert text not null default gen_random_uuid()::text);
insert into kor_salz default values on conflict do nothing;

create table if not exists kor_bewertungen (
  id bigint generated always as identity primary key,
  name text not null,
  sterne int not null check (sterne between 1 and 5),
  text text not null default '',
  zeit timestamptz not null default now()
);

-- Niemand darf direkt an die Tabellen, nur über die Funktionen unten.
alter table kor_regeln enable row level security;
alter table kor_laeufe enable row level security;
alter table kor_punkte enable row level security;
alter table kor_bremse enable row level security;
alter table kor_salz   enable row level security;
alter table kor_bewertungen enable row level security;
revoke all on kor_bewertungen, kor_regeln, kor_laeufe, kor_punkte, kor_bremse, kor_salz from anon, authenticated;

create or replace function kor_gebremst(p_was text, p_anzahl int, p_zeitraum interval) returns boolean
language plpgsql security definer set search_path = public as $$
declare
  adresse text;
  kennung text;
begin
  adresse := coalesce(
    nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip',
    split_part(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1),
    'unbekannt');
  select encode(sha256(convert_to(adresse || wert, 'UTF8')), 'hex') into kennung from kor_salz;
  delete from kor_bremse where zeit < now() - interval '1 day';
  if (select count(*) from kor_bremse where wer = kennung and was = p_was and zeit > now() - p_zeitraum) >= p_anzahl then
    return true;
  end if;
  insert into kor_bremse (wer, was) values (kennung, p_was);
  return false;
end $$;

-- Macht aus "4r$chl0ch" wieder den Klartext, damit Tricks nicht helfen.
create or replace function kor_name_boese(p_name text) returns boolean
language plpgsql immutable set search_path = public as $$
declare
  glatt text;    -- alles zusammengezogen, doppelte Buchstaben einfach
  einzeln text;  -- dasselbe mit Leerzeichen zwischen den Wörtern
  wort text;
begin
  glatt := translate(lower(p_name), '013457@$!|äöüéèáà', 'oieastasiiaoueeaa');
  glatt := replace(glatt, 'ß', 'ss');
  einzeln := ' ' || regexp_replace(regexp_replace(glatt, '[^a-z]+', ' ', 'g'), '([a-z])\1+', '\1', 'g') || ' ';
  glatt := regexp_replace(glatt, '[^a-z]', '', 'g');
  glatt := regexp_replace(glatt, '(.)\1+', '\1', 'g');
  foreach wort in array array[
    'arschloch','arschgeige','wichser','wixer','hurensohn','hurenso','hure','fotze','schlampe','misgeburt','spast',
    'mongo','bastard','penis','schwanz','vagina','muschi','titen','fick','fuck','bitch','cunt','whore','slut','porn','dildo',
    'niger','niga','neger','kanake','zigeuner','judensau','schwuchtel','fagot','retard','behindert','hitler','himler','nazi',
    'siegheil','heilh','vergas','holocaust','vergewaltig','pedo','paedo','kinderfick','scheis','kacke','pise','drecksau',
    'idiot','volidiot','bringdichum','umbringen','selbstmord'
  ] loop
    if position(wort in glatt) > 0 then return true; end if;
  end loop;
  -- Kurze Wörter nur, wenn sie allein stehen, sonst träfe es auch harmlose Namen.
  foreach wort in array array['arsch','sau','nute','nuten','rape','kys','ficker','dep','trotel','as','dick','cock','puta','sex','admin','moderator'] loop
    if glatt = wort or position(' ' || wort || ' ' in einzeln) > 0 then return true; end if;
  end loop;
  return lower(p_name) ~ '(^|[^a-z])(kkk|ss)([^a-z]|$)';
end $$;

-- So viele Kartoffeln schafft man im Klickerspiel höchstens (großzügig, nach gespielter Zeit).
create or replace function kor_grenze(p_spiel text, p_sekunden numeric) returns numeric
language sql stable security definer set search_path = public as $$
  select least(r.hoechstens, case when r.spiel = 'koenig'
    then r.sockel + 60 * p_sekunden + 4 * power(p_sekunden, 2)
    else r.sockel + r.je_sekunde * p_sekunden end)
  from kor_regeln r where r.spiel = p_spiel;
$$;

create or replace function kor_beginn(p_zeitraum text) returns timestamptz
language sql stable set search_path = public as $$
  select case p_zeitraum
    when 'tag' then date_trunc('day', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin'
    when 'woche' then date_trunc('week', now() at time zone 'Europe/Berlin') at time zone 'Europe/Berlin'
    else '-infinity'::timestamptz end;
$$;

-- 1. Runde beginnt: Der Server merkt sich die Uhrzeit.
create or replace function kor_start(p_spiel text) returns uuid
language plpgsql security definer set search_path = public as $$
declare neu uuid;
begin
  if not exists (select 1 from kor_regeln where spiel = p_spiel) then return null; end if;
  if kor_gebremst('start', 240, interval '1 hour') then return null; end if;
  delete from kor_laeufe l using kor_regeln r where r.spiel = l.spiel and not r.mehrfach and l.beginn < now() - interval '1 day';
  insert into kor_laeufe (spiel) values (p_spiel) returning id into neu;
  return neu;
end $$;

-- 2. Runde vorbei: prüfen und eintragen.
create or replace function kor_eintragen(p_lauf uuid, p_name text, p_punkte bigint) returns json
language plpgsql security definer set search_path = public as $$
declare
  l kor_laeufe;
  r kor_regeln;
  sauber text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  sekunden numeric;
  rang bigint;
begin
  if kor_gebremst('eintrag', 12, interval '10 minutes') then
    return json_build_object('ok', false, 'grund', 'Langsam! Der Hofschreiber braucht zehn Minuten Pause.');
  end if;
  if sauber !~ '^[A-Za-zÄÖÜäöüß0-9 _.-]{2,16}$' or sauber !~ '[A-Za-zÄÖÜäöüß]' then
    return json_build_object('ok', false, 'grund', 'Bitte 2 bis 16 Buchstaben oder Zahlen.');
  end if;
  if kor_name_boese(sauber) then
    return json_build_object('ok', false, 'grund', 'So heißt hier niemand. Nimm einen netten Namen.');
  end if;

  select * into l from kor_laeufe where id = p_lauf for update;
  if not found or l.benutzt then
    return json_build_object('ok', false, 'grund', 'Diese Runde ist schon eingetragen oder zu alt.');
  end if;
  select * into r from kor_regeln where spiel = l.spiel;
  sekunden := extract(epoch from now() - l.beginn);
  if p_punkte is null or p_punkte <= 0 or sekunden < r.mindestdauer or p_punkte > kor_grenze(l.spiel, sekunden) then
    return json_build_object('ok', false, 'grund', 'So viele Punkte sind nicht möglich, sagt der Hofmathematiker.');
  end if;

  if not r.mehrfach then update kor_laeufe set benutzt = true where id = l.id; end if;
  insert into kor_punkte (spiel, name, punkte) values (l.spiel, sauber, p_punkte);
  select count(*) + 1 into rang from (
    select lower(name) from kor_punkte where spiel = l.spiel and zeit >= kor_beginn('woche') and lower(name) <> lower(sauber)
    group by lower(name) having max(punkte) > greatest(p_punkte, (
      select max(punkte) from kor_punkte where spiel = l.spiel and zeit >= kor_beginn('woche') and lower(name) = lower(sauber)))
  ) besser;
  return json_build_object('ok', true, 'platz', rang);
end $$;

-- 3. Listen: jeder Name einmal, mit seinem besten Ergebnis. Zeitraum: tag, woche oder gesamt.
create or replace function kor_liste(p_spiel text, p_zeitraum text) returns table (platz bigint, name text, punkte bigint)
language sql stable security definer set search_path = public as $$
  select row_number() over (order by b.punkte desc, b.zeit), b.name, b.punkte from (
    select distinct on (lower(p.name)) p.name, p.punkte, p.zeit from kor_punkte p
    where p.spiel = p_spiel and p.zeit >= kor_beginn(p_zeitraum)
    order by lower(p.name), p.punkte desc, p.zeit
  ) b order by b.punkte desc, b.zeit limit 10;
$$;

-- 4. Kartoffelkönig der Woche: Platz 1 bringt je Spiel 10 Kronpunkte, Platz 2 bringt 9 und so weiter.
create or replace function kor_koenig() returns table (name text, kronpunkte bigint, siege bigint)
language sql stable security definer set search_path = public as $$
  select min(x.name), sum(11 - x.platz)::bigint, count(*) filter (where x.platz = 1)
  from kor_regeln r cross join lateral kor_liste(r.spiel, 'woche') x
  group by lower(x.name) order by 2 desc, 3 desc, 1 limit 1;
$$;

-- 5. Bewertung der Webseite: höchstens zwei am Tag je Anschluss.
create or replace function kor_bewerten(p_name text, p_sterne int, p_text text) returns json
language plpgsql security definer set search_path = public as $$
declare
  sauber text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
  inhalt text := regexp_replace(trim(coalesce(p_text, '')), '\s+', ' ', 'g');
begin
  if sauber !~ '^[A-Za-zÄÖÜäöüß0-9 _.-]{2,16}$' or sauber !~ '[A-Za-zÄÖÜäöüß]' then
    return json_build_object('ok', false, 'grund', 'Der Name braucht 2 bis 16 Buchstaben oder Zahlen.');
  end if;
  if p_sterne is null or p_sterne not between 1 and 5 then
    return json_build_object('ok', false, 'grund', 'Bitte 1 bis 5 Sterne wählen.');
  end if;
  if length(inhalt) > 300 then
    return json_build_object('ok', false, 'grund', 'Bitte höchstens 300 Zeichen.');
  end if;
  if inhalt ~* '(https?:|www\.|[a-z0-9-]\.(de|com|net|org|gg|io|tv|ru|xyz|me|link)([^a-z]|$))' then
    return json_build_object('ok', false, 'grund', 'Bitte ohne Links.');
  end if;
  if kor_name_boese(sauber) or exists (
    select 1 from regexp_split_to_table(inhalt, '[\s,.;:!?()"/-]+') w
    where w <> '' and kor_name_boese(w) and lower(w) not in ('dick', 'admin', 'moderator', 'as', 'sau')
  ) then
    return json_build_object('ok', false, 'grund', 'Bitte ohne Schimpfwörter.');
  end if;
  if kor_gebremst('bewertung', 2, interval '1 day') then
    return json_build_object('ok', false, 'grund', 'Du hast heute schon bewertet. Danke dafür!');
  end if;
  insert into kor_bewertungen (name, sterne, text) values (sauber, p_sterne, inhalt);
  return json_build_object('ok', true);
end $$;

create or replace function kor_bewertungen() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'anzahl', (select count(*) from kor_bewertungen),
    'schnitt', (select round(avg(sterne), 1) from kor_bewertungen),
    'verteilung', (select coalesce(json_object_agg(sterne, n), '{}'::json) from (select sterne, count(*) n from kor_bewertungen group by sterne) v),
    'liste', (select coalesce(json_agg(l), '[]'::json) from (select name, sterne, text, zeit from kor_bewertungen order by zeit desc, id desc limit 50) l));
$$;

revoke all on function kor_bewerten(text, int, text), kor_bewertungen(), kor_gebremst(text, int, interval), kor_name_boese(text), kor_grenze(text, numeric), kor_beginn(text),
  kor_start(text), kor_eintragen(uuid, text, bigint), kor_liste(text, text), kor_koenig() from public, anon, authenticated;
grant execute on function kor_bewerten(text, int, text), kor_bewertungen(), kor_start(text), kor_eintragen(uuid, text, bigint), kor_liste(text, text), kor_koenig() to anon, authenticated;

-- Einen Eintrag löschen (bei Bedarf einzeln ausführen):
--   delete from kor_punkte where lower(name) = lower('Spitzname');
-- Eine Bewertung löschen:
--   delete from kor_bewertungen where lower(name) = lower('Spitzname');
