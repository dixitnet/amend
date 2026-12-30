// Le schéma SQL du dépôt des comptes et du partage (schéma `amend`, dans la
// base de y/hub), rejoué à chaque ouverture : tout y est idempotent.
// Découpé de `comptes.js` sans changement du texte SQL.
export const SCHEMA = `
create schema if not exists amend;
create table if not exists amend.personnes (
  id uuid primary key default gen_random_uuid(),
  courriel text not null unique,
  nom text,
  cree_le timestamptz not null default now(),
  sessions_valides_depuis timestamptz not null default to_timestamp(0)
);
create table if not exists amend.documents (
  id text primary key,
  titre text,
  cree_par uuid references amend.personnes (id) on delete set null,
  cree_le timestamptz not null default now(),
  role_lien text
);
create table if not exists amend.acces (
  id bigserial primary key,
  document text not null references amend.documents (id) on delete cascade,
  personne uuid references amend.personnes (id) on delete cascade,
  equipe text not null default '',
  role text not null,
  cree_le timestamptz not null default now(),
  constraint acces_personne_ou_equipe check ((personne is not null and equipe = '') or (personne is null and equipe <> ''))
);
create unique index if not exists acces_document_personne on amend.acces (document, personne) where personne is not null;
create unique index if not exists acces_document_equipe on amend.acces (document, equipe) where equipe <> '';
create table if not exists amend.invitations (
  document text not null references amend.documents (id) on delete cascade,
  courriel text not null,
  role text not null,
  auteur uuid references amend.personnes (id) on delete set null,
  cree_le timestamptz not null default now(),
  primary key (document, courriel)
);
create table if not exists amend.passages_par_lien (
  document text not null references amend.documents (id) on delete cascade,
  personne uuid not null references amend.personnes (id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (document, personne)
);
create table if not exists amend.dossiers (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  parent uuid references amend.dossiers (id) on delete cascade,
  personne uuid not null references amend.personnes (id) on delete cascade,
  cree_le timestamptz not null default now()
);
create index if not exists dossiers_personne on amend.dossiers (personne);
do $$ begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'amend' and table_name = 'documents' and column_name = 'emplacement') then
    alter table amend.documents
      add column emplacement uuid references amend.personnes (id) on delete set null,
      add column dossier uuid references amend.dossiers (id) on delete set null;
    update amend.documents set emplacement = cree_par;
  end if;
end $$;
create index if not exists documents_emplacement on amend.documents (emplacement);
alter table amend.acces add column if not exists auteur uuid references amend.personnes (id) on delete set null;
create table if not exists amend.equipes (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  cree_le timestamptz not null default now()
);
create table if not exists amend.membres (
  equipe uuid not null references amend.equipes (id) on delete cascade,
  personne uuid not null references amend.personnes (id) on delete cascade,
  role text not null,
  auteur uuid references amend.personnes (id) on delete set null,
  cree_le timestamptz not null default now(),
  primary key (equipe, personne)
);
create index if not exists membres_personne on amend.membres (personne);
create table if not exists amend.invitations_equipe (
  equipe uuid not null references amend.equipes (id) on delete cascade,
  courriel text not null,
  role text not null,
  auteur uuid references amend.personnes (id) on delete set null,
  cree_le timestamptz not null default now(),
  primary key (equipe, courriel)
);
do $$ begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'amend' and table_name = 'documents' and column_name = 'equipe') then
    alter table amend.documents add column equipe uuid references amend.equipes (id) on delete restrict;
    alter table amend.dossiers add column equipe uuid references amend.equipes (id) on delete cascade;
    alter table amend.dossiers alter column personne drop not null;
    alter table amend.dossiers add constraint dossiers_personne_ou_equipe
      check ((personne is not null) <> (equipe is not null));
  end if;
end $$;
create index if not exists documents_equipe on amend.documents (equipe);
create index if not exists dossiers_equipe on amend.dossiers (equipe);
-- Les favoris d'une personne (Sylvain, 10/11/2026 ; comme les favoris de Docs).
create table if not exists amend.favoris (
  personne uuid not null references amend.personnes (id) on delete cascade,
  document text not null references amend.documents (id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (personne, document)
);
create table if not exists amend.jetons_connexion (
  empreinte text primary key,
  courriel text not null,
  document text,
  expire_le timestamptz not null,
  utilise_le timestamptz,
  cree_le timestamptz not null default now()
);
create index if not exists jetons_courriel on amend.jetons_connexion (courriel, cree_le);
-- Les modèles de mise en page des équipes (étape 7, ADR 0011) : un modèle
-- d'amend.ink (\`base\`) et des écarts ; le modèle choisi pour un document et
-- le modèle par défaut d'une équipe (identifiant d'un modèle d'amend.ink ou
-- d'un modèle d'équipe).
create table if not exists amend.modeles (
  id uuid primary key default gen_random_uuid(),
  equipe uuid not null references amend.equipes (id) on delete cascade,
  nom text not null,
  base text not null,
  ecarts jsonb not null default '{}',
  cree_par uuid references amend.personnes (id) on delete set null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists modeles_equipe on amend.modeles (equipe);
-- Les modèles de l'instance (12/11/2026) : sans équipe, réglés par les administrateurs.
alter table amend.modeles alter column equipe drop not null;
-- Un modèle est une copie complète, sans filiation (13/11/2026) : ses valeurs
-- complètes sont dans la colonne valeurs ; base et ecarts ne servent plus qu'à
-- la reprise des modèles enregistrés à l'ancienne façon.
alter table amend.modeles add column if not exists valeurs jsonb;
alter table amend.modeles alter column base drop not null;
alter table amend.documents add column if not exists modele text;
alter table amend.equipes add column if not exists modele_defaut text;
-- Lots du 11/11/2026 (comme Docs, \`updated_at\` et \`deleted_at\`) : la date de
-- la dernière modification du contenu, donnée par y/hub, et la corbeille.
alter table amend.documents add column if not exists modifie_le timestamptz;
alter table amend.documents add column if not exists supprime_le timestamptz;
create index if not exists documents_supprime on amend.documents (supprime_le) where supprime_le is not null;
-- Les images d'un document (lots du 11/11/2026, lot B ; Docs les met dans un
-- stockage objet) : dans la base, que la sauvegarde de la nuit emporte ; elles
-- partent avec le document.
create table if not exists amend.images (
  document text not null references amend.documents (id) on delete cascade,
  nom text not null,
  type text not null,
  octets bytea not null,
  taille integer not null,
  cree_par uuid references amend.personnes (id) on delete set null,
  cree_le timestamptz not null default now(),
  primary key (document, nom)
);
-- Les images d'une copie (audit du 11/11/2026 ; comme Docs, dont la copie garde
-- la liste des images que son texte cite sans recopier les fichiers) : l'adresse
-- d'une image nomme le document où elle a été envoyée (\`origine\`, qui ne change
-- jamais) ; \`document\` est celui qui la garde aujourd'hui. Une copie hérite des
-- images de sa source : qui lit la copie les lit, et elles passent à une copie
-- quand le document qui les gardait est effacé. La reprise (\`origine\` = \`document\`) ne se fait
-- qu'avec l'ajout de la colonne, sur une base de l'ancienne façon : toute image écrite depuis a son
-- origine (\`garderImage\`), et le schéma, joué d'une traite, a toujours ajouté la colonne et repris
-- les images ensemble (audit complet du 21/12/2026, A10 : plus de balayage à chaque ouverture).
do $$ begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'amend' and table_name = 'images' and column_name = 'origine') then
    alter table amend.images add column origine text;
    update amend.images set origine = document;
  end if;
end $$;
create index if not exists images_origine on amend.images (origine, nom);
create table if not exists amend.images_heritees (
  document text not null references amend.documents (id) on delete cascade,
  origine text not null,
  primary key (document, origine)
);
create index if not exists images_heritees_origine on amend.images_heritees (origine);
-- Les réglages de l'instance, choisis au back-office (le modèle de Margo, étape 8).
create table if not exists amend.reglages (
  cle text primary key,
  valeur jsonb not null,
  modifie_par uuid references amend.personnes (id) on delete set null,
  modifie_le timestamptz not null default now()
);
-- Le suivi de l'instance (back-office, 11/11/2026) : erreurs et refus
-- inhabituels (un code et un détail court, jamais un mot d'un document), et
-- la mémoire des processus relevée toutes les cinq minutes.
create table if not exists amend.journal (
  id bigserial primary key,
  le timestamptz not null default now(),
  type text not null,
  code text not null,
  detail jsonb
);
create index if not exists journal_le on amend.journal (le);
create table if not exists amend.mesures (
  le timestamptz not null default now(),
  processus text not null,
  memoire bigint not null
);
create index if not exists mesures_le on amend.mesures (le);
-- L'activité des personnes, pour le back-office (Sylvain, 02/12/2026) : une ligne par jour, par personne et par
-- document ouvert (document vide : une visite sans document), avec les demandes à Margo et les signes qu'elle a lus.
-- Des nombres, jamais un mot d'un document. Gardée 30 jours ; la dernière activité reste sur la personne.
create table if not exists amend.activite (
  jour date not null default current_date,
  personne uuid not null references amend.personnes (id) on delete cascade,
  document text not null default '',
  margo_demandes integer not null default 0,
  margo_signes bigint not null default 0,
  primary key (jour, personne, document)
);
create index if not exists activite_personne on amend.activite (personne, jour);
alter table amend.personnes add column if not exists derniere_activite timestamptz;
-- Le résumé du matin (Sylvain, 30/12/2026) : la dernière visite d'une personne sur un document (une date par
-- couple, remplacée à chaque visite), et si elle veut le recevoir (oui, sauf refus).
create table if not exists amend.visites (
  personne uuid not null references amend.personnes (id) on delete cascade,
  document text not null references amend.documents (id) on delete cascade,
  vu_le timestamptz not null default now(),
  primary key (personne, document)
);
create index if not exists visites_document on amend.visites (document);
alter table amend.personnes add column if not exists resume boolean not null default true;
-- Les polices de l'instance (13/11/2026) : les fichiers qu'un administrateur
-- envoie, pour les modèles de mise en page ; dans la base, comme les images,
-- que la sauvegarde de la nuit emporte. La famille et le style sont lus dans
-- le fichier (domaine).
create table if not exists amend.polices (
  id uuid primary key default gen_random_uuid(),
  famille text not null,
  style text not null,
  graisse integer not null,
  fichier text not null,
  octets bytea not null,
  taille integer not null,
  cree_par uuid references amend.personnes (id) on delete set null,
  cree_le timestamptz not null default now()
);
create index if not exists polices_famille on amend.polices (famille);
-- Un seul fichier par famille, style et graisse : deux envois simultanés du même style ne passent pas tous deux.
create unique index if not exists polices_unique on amend.polices (famille, style, graisse);
-- Une famille désactivée (15/11/2026) n'est plus proposée dans les modèles ; ses fichiers restent, pour les modèles qui s'en servent.
alter table amend.polices add column if not exists actif boolean not null default true;
`
