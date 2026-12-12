-- 005 : enchères terminées uniquement par celui qui les lance, toutes les offres visibles, IP/présence, durcissement.
-- (Appliquée par morceaux. Évite les instructions DROP/DELETE : l'outil d'administration les bloque en attente de confirmation.)

-- ===== IP, présence, anti force brute admin (tables réservées au serveur : RLS activée, aucun droit client) =====
create table if not exists public.flixi_user_ips (
  user_id uuid not null references public.flixi_profiles(id) on delete cascade, ip text not null, user_agent text,
  first_seen timestamptz not null default now(), last_seen timestamptz not null default now(), hits int not null default 1,
  primary key (user_id, ip));
create table if not exists public.flixi_admin_attempts (id bigserial primary key, ip text not null, at timestamptz not null default now(), ok boolean not null default false);
create index if not exists flixi_admin_attempts_ip_idx on public.flixi_admin_attempts (ip, at);
create table if not exists public.flixi_presence (user_id uuid primary key references public.flixi_profiles(id) on delete cascade, role text, last_seen timestamptz not null default now());
alter table public.flixi_user_ips enable row level security;
alter table public.flixi_admin_attempts enable row level security;
alter table public.flixi_presence enable row level security;
revoke all on public.flixi_user_ips, public.flixi_admin_attempts, public.flixi_presence from anon, authenticated;

-- fonctions : flixi_track_ip, flixi_admin_login_allowed/failed/ok, flixi_admin_user_ips (secret serveur requis, exécutables par anon),
--             flixi_ping, flixi_online_counts (authenticated). Voir le code appliqué dans l'historique de l'application.
-- flixi_admin_list / flixi_admin_overview : ajout de last_ip, last_ip_at, online, online_clients, online_drivers.

-- ===== Enchères manuelles =====
-- auction_ends_at n'est plus utilisé (toujours null). Seule l'expiration à la date de départ est automatique (flixi_settle_all).
-- Nouvelles fonctions : flixi_order_end_auction (client), flixi_trip_end_auction (transporteur), refus -> l'enchère reprend,
--   flixi_driver_buy_now = simple offre au prix du client, flixi_trip_bid = offre (plus d'achat immédiat),
--   flixi_order_stats / flixi_available_trips : renvoient TOUTES les offres (prix + prénom), flixi_my_events : évènements de félicitations.
-- Anciennes fonctions flixi_close_auction_now / flixi_trip_close_now : exécution révoquée.

-- ===== Durcissement =====
alter function public.flixi_depart_at(date, time) set search_path = public;
alter table public.flixi_drivers add constraint flixi_drivers_img_check check (
  carte_grise_img like 'data:image/jpeg;base64,%' and permis_img like 'data:image/jpeg;base64,%' and selfie_img like 'data:image/jpeg;base64,%'
  and vehicle_img like 'data:image/jpeg;base64,%' and plate_img like 'data:image/jpeg;base64,%'
  and length(carte_grise_img) <= 1500000 and length(permis_img) <= 1500000 and length(selfie_img) <= 1500000
  and length(vehicle_img) <= 1500000 and length(plate_img) <= 1500000);
alter table public.flixi_drivers add constraint flixi_drivers_text_check check (
  length(vehicle_type) <= 80 and length(plate_number) <= 30 and length(license_number) <= 60 and coalesce(length(wilaya), 0) <= 40);
alter table public.flixi_profiles add constraint flixi_profiles_text_check check (
  length(first_name) between 1 and 60 and length(last_name) between 1 and 60 and length(phone) between 1 and 20 and coalesce(length(email), 0) <= 200);
alter table public.flixi_orders add constraint flixi_orders_text_check check (
  length(goods_type) <= 60 and coalesce(length(description), 0) <= 500 and coalesce(length(from_address), 0) <= 200 and coalesce(length(to_address), 0) <= 200
  and (weight_kg is null or (weight_kg >= 0 and weight_kg <= 100000)) and client_price <= 10000000);
alter table public.flixi_bids add constraint flixi_bids_text_check check (coalesce(length(note), 0) <= 300 and price <= 10000000);
alter table public.flixi_trips add constraint flixi_trips_text_check check (coalesce(length(note), 0) <= 300 and (price is null or price <= 10000000));
-- quotas : 20 commandes ouvertes par client, 20 trajets ouverts par transporteur (triggers flixi_orders_quota / flixi_trips_quota)
-- un transporteur ne peut que fermer son trajet, pas le rouvrir :
alter policy trips_update_own on public.flixi_trips using (driver_id = auth.uid() and status = 'open') with check (driver_id = auth.uid() and status = 'closed');
-- les triggers d'inscription tronquent noms/téléphone (60/60/20) pour respecter les contraintes.

-- ===== Documents transporteur supplémentaires (appliqué via execute_sql) =====
-- flixi_drivers: controle_technique_img, assurance_img, registre_nif_img, registre_nif_kind ('registre_commerce'|'nif'), registre_nif_number
-- + contrainte flixi_drivers_docs_check, grant insert sur ces colonnes, flixi_admin_driver_files renvoie ces champs.

-- ===== Date de naissance / 19 ans minimum (appliqué via execute_sql) =====
-- flixi_profiles.birth_date ; flixi_age_ok(date) ; flixi_handle_new_user exige birth_date >= 19 ans (sinon exception) ;
-- flixi_complete_profile(role, first, last, phone, birth) remplace l'ancienne signature (exécution révoquée).

-- flixi_set_birth(date): anciens comptes sans date -> enregistre ; < 19 ans => compte suspendu (appliqué via execute_sql)

-- ===== Mise à jour « Flixi » : prix libre, commission en %, annulations, urgences, signalements, notifications (appliqué via execute_sql) =====
-- prix >= 1 (checks orders/bids/trips) ; flixi_commission_for(prix) = 12 % (<5000), 10 % (5000-8000), 8 % (>8000), utilisée à l'acceptation ;
-- flixi_orders: handling, goods_img, length/width/height_cm, want_arrival_*, vehicle_wanted, urgent, auction_hours, cancel_* ; flixi_trips.urgent ;
-- flixi_profiles.warnings ; tables flixi_reports et flixi_notifs ; commissions.status accepte 'cancelled' ;
-- RPC: flixi_client_cancel, flixi_driver_cancel, flixi_answer_cancel, flixi_report_no_show, flixi_my_notifs, flixi_notifs_seen,
--      flixi_admin_reports / flixi_admin_warn / flixi_admin_report_close ; départ >= 10 min, < 2 h = urgent ; fin d'enchère à durée choisie par flixi_settle_all ;
--      noms retirés des offres visibles par les transporteurs ; profils non modifiables par l'utilisateur (update révoqué).

-- ===== Mise à jour « Flixi » n°2 (appliqué via execute_sql) =====
-- Références CMD-xxxxx / TRJ-xxxxx (séquences) ; communes (orders.from_commune/to_commune, fichiers /public/communes) ; manutention (handlers_count, floor_no, driver_brings_handlers) ;
-- flixi_client_choose_bid / flixi_trip_choose_bid (choix libre) ; messages (flixi_messages + RPC) ; notes (flixi_ratings + RPC) ; notifications (cloche, read) ;
-- historique anonyme (flixi_my_history) ; gains mensuels (flixi_my_earnings) ; contacts multiples vérifiés (flixi_contacts) ; demandes de modification (flixi_change_requests) ;
-- conditions acceptées (profiles.terms_*) ; localisation obligatoire (drivers.loc_*, flixi_driver_loc_ok, policy bids_insert) ; bannissement 3 annulations/7 j (flixi_bans, IP) + appel ;
-- trajets sur le trajet d'une course (flixi_trips.parent_order_id) ; noms retirés des annonces (alias T1234 / C1234).

-- Identités masquées après livraison (flixi_order_contacts: matched/in_transit seulement) ; flixi_get_location retombe sur la dernière position du transporteur ;
-- start_transit / mark_delivered exigent la localisation ; envoi automatique de la position aux courses en cours (LocationGuard).

-- Messagerie façon Messenger: flixi_messages.read_at, flixi_mark_messages_read, flixi_unread_messages (appliqué via execute_sql).

-- Annonce de transporteur multi-commandes: flixi_trip_choose_bid / flixi_trip_accept_winner laissent l'annonce ouverte (phase bidding) ;
-- le transporteur l'arrête quand il veut (status closed) ; flixi_my_trips_overview renvoie 'orders' ; flixi_trip_bid refuse un client déjà accepté (appliqué via execute_sql).

-- Lot "bascule de rôle / en route / double confirmation" (appliqué via MCP) :
-- flixi_switch_role, flixi_my_roles, flixi_confirm_done (fin de course = client ET chauffeur),
-- flixi_trip_bid2 (infos complètes obligatoires), flixi_trip_bid_photos, flixi_trip_choose_bid,
-- flixi_my_trips_overview, flixi_available_trips (allow_enroute + communes).

-- Correctif : « trajet indisponible » quand le transporteur était en mode client (bascule de rôle).
-- Nouvelle flixi_driver_ok(uid) = dossier approuvé + compte actif, SANS condition de rôle courant ;
-- utilisée par flixi_trip_bid, flixi_trip_bid2, flixi_book_trip, flixi_client_accept_bid, flixi_client_choose_bid
-- pour vérifier l'autre partie. flixi_is_approved_driver (rôle requis) reste pour l'appelant transporteur.

-- Commission : toujours = flixi_commission_for(final_price). Triggers flixi_orders_force_commission et
-- flixi_commissions_sync (lignes impayées) ; anciennes commandes à 500 DA fixe recalculées (CMD-00003/9/17).
-- « À encaisser » côté transporteur = prix convenu (jamais prix + commission).

-- Audit : exécution retirée (authenticated/anon) sur les RPC obsolètes qui contournaient les règles
-- (flixi_trip_bid, flixi_book_trip, flixi_driver_confirm_bid, flixi_driver_decline_bid, flixi_close_auction_now,
-- flixi_cancel_order, flixi_trip_close_now). Fin de course uniquement via flixi_confirm_done (double confirmation).

-- flixi_trip_bid2 : refuse l'enchère du transporteur sur sa propre annonce (même en mode client).

-- Lot « historique / chargement / auto-enchère / transporteurs disponibles » (appliqué via MCP) :
-- * flixi_driver_cancel et flixi_report_no_show : uniquement tant que la commande est « matched » (avant chargement) ;
-- * trigger flixi_no_self_deal (flixi_bids, flixi_orders) : un compte ne peut pas enchérir sur / transporter sa propre commande ;
-- * flixi_my_trip_bids : ajoute order_status pour masquer les enchères dont la course est terminée.

-- Véhicules : flixi_vehicle_cat / flixi_vehicle_ok (catégories moto, utilitaire, camion, lourd, dépannage ; voiture normale retirée du choix) ;
-- flixi_no_self_deal refuse aussi une enchère / un transporteur dont le véhicule ne correspond pas à vehicle_wanted.

-- Modification d'annonce (appliqué via MCP) : flixi_update_order (client, commande ouverte sans aucune offre) et
-- flixi_update_trip (transporteur, trajet ouvert sans offre ni commande) ; recalcul urgent / fin d'enchère ;
-- flixi_my_trips_overview expose from_address, to_address, from_lat, from_lng pour préremplir le formulaire.

-- flixi_available_trips : réservé au mode client (un transporteur ne voit pas les trajets annoncés des autres).
-- Côté client : un trajet n'est proposé que s'il part de la wilaya du client, ou la traverse ET que le transporteur a coché « charger en route ».

-- Lot « notifications de trajet / véhicule du trajet / archivage » (appliqué via MCP) :
-- * flixi_wilayas (58 wilayas + coordonnées) et flixi_wilayas_along(a,b) : couloir de 60 km, identique à wilayasAlong côté application ;
-- * trigger flixi_orders_notify_trips : à chaque nouvelle commande, notification 'order_on_trip' aux transporteurs dont l'annonce
--   correspond (même trajet, ou annonce « charge en route » dont le couloir contient départ puis arrivée) et dont le véhicule convient ;
-- * flixi_trips.vehicle_type (moyen de transport du trajet) exposé par flixi_available_trips / flixi_my_trips_overview / flixi_update_trip ;
-- * flixi_orders.archived_at renseigné automatiquement quand la course passe à « delivered » (double confirmation).

-- Correctif « permission denied for table flixi_trips » : les INSERT des utilisateurs sont accordés colonne par colonne ;
-- la nouvelle colonne vehicle_type n'était pas accordée. grant insert (vehicle_type) on flixi_trips to authenticated.
-- RÈGLE : toute nouvelle colonne insérée depuis l'application doit être ajoutée à ce GRANT par colonnes.

-- Lot « annulations traitées par l'administration / rappels / renouvellement » (appliqué via MCP) :
-- * Annulation d'une course conclue : demande avec motif obligatoire (flixi_client_cancel / flixi_driver_cancel) -> décision de l'administration
--   (flixi_admin_cancellations, flixi_admin_cancel_decide ; onglet « Annulations » du panneau admin) -> l'AUTRE partie accepte (flixi_answer_cancel2) :
--   sans frais, ou avec 10 % du prix quand c'est le client qui annule (orders.cancel_fee, encaissés par le transporteur, aucune commission).
--   Colonnes : cancel_admin_ok, cancel_admin_note, cancel_fee. L'ancienne flixi_answer_cancel(uuid,boolean) n'est plus exécutable.
-- * Rappel toutes les 24 h tant qu'une course « in_transit » n'est pas confirmée par les deux côtés : flixi_done_reminders() (cron horaire
--   « flixi-done-reminders », colonnes transit_at / done_reminder_at), notification 'done_reminder' à celui qui n'a pas confirmé.
-- * Fin d'annonce : flixi_update_order(renew:true) rouvre une commande expirée ; flixi_delete_order, flixi_renew_trip (copie avec nouvelle date),
--   flixi_delete_trip ; suppression logique via deleted_at (orders, trips).

-- Annulation v2 (appliqué via MCP) — remplace le circuit « administration d'abord » :
-- * Demande (motif obligatoire + justificatifs photos) -> l'AUTRE partie est prévenue tout de suite (notification 'cancel_request') ET l'administration
--   la voit en même temps (onglet « Annulations », rafraîchi toutes les 8 s, badge dans le menu : flixi_admin_cancel_counts).
-- * L'autre partie répond via flixi_answer_cancel3 : ACCEPTE -> course annulée sans l'administration (frais au choix du transporteur quand le client annule :
--   flixi_cancel_fee = 5 % sous 10 000 DA, 1 000 DA au-delà) ; REFUSE (motif + photos obligatoires) -> litige (cancel_dispute) tranché par
--   flixi_admin_cancel_resolve (annuler sans/avec frais, ou rejeter : la course continue).
-- * Tant que cancel_status = 'requested' : flixi_start_transit et flixi_confirm_done sont refusés (course bloquée).
-- * flixi_cancel_proofs(order) : justificatifs visibles par les deux parties. Colonnes : cancel_dispute, cancel_imgs, cancel_refusal_reason,
--   cancel_refusal_imgs, cancel_resolved_by. Anciennes versions (client_cancel/driver_cancel à 2-3 args, answer_cancel2, admin_cancel_decide) retirées.
-- * Après annulation : le client choisit « Republier » (?republish=id) ou « Annuler définitivement » (flixi_delete_order).

-- Notification « nouvelle demande dans votre zone » (appliqué via MCP) : à chaque nouvelle commande, flixi_notify_trips_of_order prévient aussi
-- (kind 'new_order_nearby') les transporteurs approuvés dont le véhicule convient (flixi_vehicle_ok) et qui se trouvent dans la wilaya de départ choisie
-- par le client : dernière position < 6 h -> wilaya la plus proche (flixi_wilayas), sinon wilaya de résidence. Une seule notification par transporteur.
-- Fin de course : flixi_confirm_done ne dépend plus du GPS du transporteur ; le client ne peut confirmer qu'APRÈS le transporteur
-- ('le transporteur doit d''abord confirmer la livraison') ; anciennes demandes d'annulation restées « requested » sur des courses en transit/livrées nettoyées.

-- Notifications de nouvelle demande : règle unique, stricte (appliqué via MCP) — flixi_notify_trips_of_order :
-- transporteur approuvé + flixi_drivers.notify_new_orders = true (réglage dans « Compte ») + GPS FRAIS (< 10 min, application ouverte) dans la wilaya de
-- départ du client + véhicule de LA MÊME nature (flixi_vehicle_kind : moto, camionnette, fourgon, camion léger, camion 10 t, plateau, frigo, semi, porte-char,
-- dépannage…) si le client en a demandé un. Plus de repli sur la wilaya de résidence, plus de notification via l'annonce de trajet.
-- RPC : flixi_set_notify_orders(bool).

-- Pre-match price chat: table flixi_bid_messages (RLS on, no direct grants) + RPCs
-- flixi_bid_messages(uuid), flixi_bid_send(uuid,text), flixi_bid_mark_read(uuid), flixi_bid_unread().
-- Applied directly on the project; notifies the counterparty with kind 'bid_message'.

-- Messagerie fermée après la course : flixi_order_messages / flixi_unread_messages ne servent plus que matched/in_transit;
-- trigger flixi_purge_chat_on_delivery supprime les messages quand la commande passe à 'delivered' (anciens messages purgés).

-- Carnet de bord transporteur: flixi_driver_logbook(). Discussion avant validation supprimée: flixi_bid_send lève 'messagerie indisponible', flixi_bid_messages/unread vides, flixi_bid_messages purgée.

-- Suppression de compte (Google Play) : flixi_delete_my_account() — refuse s'il reste une course en cours ou des commissions impayées;
-- sinon efface annonces ouvertes, offres, trajets, messages, notifications, contacts, positions; vide le dossier transporteur;
-- anonymise le profil; rend la connexion impossible (auth.users anonymisé, sessions/identités supprimées).

-- Signalement d'abus (politique UGC de Google Play): kind 'abuse' + flixi_report_abuse(order, reason) pour client/transporteur d'une commande.

-- Barème : flixi_commission_for = 12 % (<5000) · 10 % (5000–8000) · 8 % (8000–50000) · 5 % (≥50000).
-- Fin de course : flixi_order_contacts() = null dès que le transporteur a confirmé la livraison; flixi_my_trips_overview() n'affiche plus ces courses;
-- flixi_done_reminders() (cron */15) : 3 rappels au client (2 h, 12 h, 30 h après la confirmation du transporteur) et notification 'delivery_overdue'
-- + 2 rappels (0 h, +6 h, +24 h après l'heure de livraison prévue) au transporteur; colonnes client_remind_n / driver_remind_n; flixi_order_due_at().
-- Notification nouvelle demande: dernière position connue < 6 h (au lieu de 10 min) dans la wilaya de départ.
-- Notifications push: flixi_push_subs, flixi_private_config (url + secret du relais /api/push/send), flixi_push_subscribe/unsubscribe, trigger flixi_notifs_push (pg_net).
