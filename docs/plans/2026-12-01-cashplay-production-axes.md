# Plan de Mise en Production : CashPlay Music (4 Axes)

- **Date :** 2026-12-01
- **Objectif :** Finaliser la parité Web/Mobile, l'authentification Gmail OAuth, la séparation des espaces par rôle (`Mélomane`, `Artiste`, `Label`) et un Back-Office Admin complet pour coordonner toute l'activité en production.

---

## Phase A — Authentification Unifiée (Web = Mobile) & Connexion Gmail
- [ ] **Backend (`packages/backend`) :**
  - Endpoint `POST /api/v1/auth/google` vérifiant l'`id_token` ou `access_token` Google côté serveur, avec contrôle d'audience (`GOOGLE_CLIENT_IDS`), liaison/création automatique du compte et attribution du rôle (`AUDITOR`, `ARTIST`, `LABEL`) + parrainage.
- [ ] **Web (`packages/web`) :**
  - Remplacer le stub `demo_google_token` dans `AuthModal.tsx` par Google Identity Services (`NEXT_PUBLIC_GOOGLE_CLIENT_ID`) connecté à `POST /api/v1/auth/google`.
- [ ] **Mobile (`packages/mobile`) :**
  - Aligner `AuthScreen.tsx` à l'identique de `AuthModal.tsx` (Logo → Bouton Google → Séparateur → `Se Connecter` / `Créer un Compte` → 3 rôles `Auditeur` / `Artiste` / `Label` → `Nom de Scène` / `Nom du Label` → `Code de parrainage`, thème `zinc-950` + `#008A3B`).
  - Intégrer `expo-auth-session` (Google) + `scheme: "cashplay"` dans `app.json`.

## Phase B — Back-Office Admin Complet (Tour de Contrôle)
- [ ] **Base de données (`schema.prisma` + migration) :**
  - Ajouter `ReleaseStatus` (`PENDING_REVIEW`, `APPROVED`, `REJECTED`, `SUSPENDED`), `moderationNote`, `dspStatus`, `upc` sur `Release` et `isrc` sur `Track`.
  - Ajouter `AdminAuditLog` pour la traçabilité des actions administrateur.
  - Filtrer le catalogue public (`GET /tracks`, `GET /releases`) pour n'exposer que les sorties `APPROVED` (et geler les labels à abonnement expiré).
- [ ] **Backend (`modules/admin/*`) :**
  - Endpoints : `PATCH /admin/releases/:id/moderate`, `PATCH /admin/releases/:id/dsp`, `GET /admin/orders`, `GET /admin/users`, `PATCH /admin/users/:id`, `GET /admin/audit-logs`.
- [ ] **Web (`/admin`) :**
  - 6 onglets de supervision : Vue d'ensemble KPIs, Modération Catalogue (avec lecteur audio intégré), Distribution Globale (+150 DSPs / UPC / ISRC), Finances (Retraits Mobile Money + Transactions SasPay), Utilisateurs / Artistes / Labels, Journal d'Audit.

## Phase C — Espaces Distincts : Mélomane, Artiste, Label
- [ ] **Mobile (`packages/mobile/src/screens/spaces/`) :**
  - Scinder `ProfileScreen` en 3 espaces dédiés : `AuditorSpace`, `ArtistSpace` (avec publication de projet + retraits), `LabelSpace` (abonnement 15 000 F/an + gestion roster & splits).
  - Adaptation de `App.tsx` et `SideDrawer.tsx` pour les 3 rôles (+ découverte sans compte).
- [ ] **Web (`packages/web`) :**
  - Enrichir `/my-library` (Mélomane), `/dashboard/artist` (Studio Artiste) et `/dashboard/label` (Management Label) avec identité visuelle et fonctionnalités propres à chaque profil.

## Phase D — Verrous Externes Production
- [ ] Renseigner les identifiants OAuth Google Cloud Console (`NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_IDS`, `EXPO_PUBLIC_GOOGLE_*`).
- [ ] Brancher stockage médias Cloudflare R2 / S3 et clés réelles SasPay (HMAC webhook).
- [ ] Recompiler l'APK final avec les variables de production via GitHub Actions.
