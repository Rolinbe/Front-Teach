# Plateforme Teach — Plan d'implémentation

Interface complète en français, style neutre clair (blanc/gris, accent bleu discret #2563eb), une seule app avec sidebar adaptée au rôle. Toutes les données sont simulées (mock) — pas de backend, pas de Supabase. Paiement non implémenté, mais le **suivi des paiements côté admin** est inclus.

## 1. Architecture & navigation

- App TanStack Start avec sidebar shadcn collapsible (icônes + libellés).
- Sélecteur de rôle dans le header (Apprenant / Mentor / Admin) pour démo — switche la sidebar et le contenu accessible.
- Layout commun: sidebar gauche, header (recherche, notifications, switch rôle, avatar), zone principale.
- Routes (file-based, sous `src/routes/`):
  - `/` — landing publique (présentation, volets Business/Freelance, CTA inscription)
  - `/login`, `/register` (UI seulement, pas d'auth réelle)
  - `/app` — layout privé avec sidebar
    - `/app/dashboard` — vue adaptée au rôle
    - **Apprenant**: `/app/formations`, `/app/formations/$id`, `/app/formations/$id/modules/$moduleId`, `/app/progression`, `/app/calendrier`, `/app/mentorat`, `/app/notifications`, `/app/profil`
    - **Mentor**: `/app/mentor/apprenants`, `/app/mentor/apprenants/$id`, `/app/mentor/feedback`, `/app/mentor/contenus`
    - **Admin**: `/app/admin/utilisateurs`, `/app/admin/formations`, `/app/admin/paiements`, `/app/admin/statistiques`, `/app/admin/contenus`

## 2. Données simulées

Un store en mémoire (`src/lib/mock/`) avec:
- `users.ts` — apprenants, mentors, admin (nom, email, rôle, avatar, volet)
- `formations.ts` — formations groupées par volet (Business / Freelance), niveau, modules, leçons (vidéo/PDF), durée
- `progression.ts` — % par formation/module, leçons complétées, scores
- `paiements.ts` — transactions (montant, mode 1×/2×, statut payé/en attente/échoué, réduction, date)
- `notifications.ts`, `calendrier.ts` (sessions de cours, deadlines), `mentorat.ts` (assignations, feedback)
- `stats.ts` — KPIs pour dashboards

Hook `useRole()` (Context) pour le rôle actif + persistance localStorage.

## 3. Écrans clés

### Apprenant
- **Dashboard**: salutation, progression globale (anneau), 3 KPIs (cours suivis, complétés, heures), prochain cours, dernières notifications, recommandations.
- **Formations**: catalogue filtrable (volet, niveau, recherche) + cartes formation, badge "Nouveau" hebdo.
- **Détail formation**: aperçu, liste modules accordéon, % progression, bouton "Continuer".
- **Lecteur module**: zone vidéo (placeholder), liste leçons, ressources PDF, marquer complété.
- **Progression**: graphique courbe (recharts), compétences validées par mentor, objectifs.
- **Calendrier**: vue mensuelle/liste des sessions et consignes mentor.
- **Mentorat**: mentor assigné, fil de feedback, demande de RDV.
- **Notifications** + **Profil** (édition simulée).

### Mentor
- **Dashboard mentor**: apprenants assignés, alertes (retards), feedback à donner.
- **Liste apprenants** → fiche individuelle (progression, exercices, valider compétence, laisser feedback).
- **Feedback**: file de travaux à évaluer.
- **Contenus**: publier un support (formulaire mock).

### Admin
- **Dashboard admin**: KPIs (utilisateurs, revenus, formations, taux de complétion), graphiques.
- **Utilisateurs**: table (search, filtre rôle, statut), actions activer/désactiver/changer rôle (mock).
- **Formations**: CRUD mock (ajouter/éditer/supprimer formation, modules, upload simulé).
- **Paiements** (suivi seulement): table transactions, filtres (statut, période, mode), KPIs revenus/impayés, export CSV simulé, détail transaction, marquer payé manuellement.
- **Statistiques**: graphiques inscriptions, revenus, complétion, top formations.
- **Contenus**: planification publications hebdo.

## 4. Design system

- Tailwind v4 via `src/styles.css` avec `@theme`.
- Palette tokens: `--background: oklch(1 0 0)`, `--foreground: oklch(0.18 0 0)`, `--muted` gris très clair, `--primary: oklch(0.55 0.18 258)` (~#2563eb), `--border` discrète. Mode clair uniquement (toggle dark prévu mais non livré ici).
- Typo: Inter (déjà neutre, lisible).
- Composants shadcn: sidebar, card, table, tabs, dialog, dropdown, badge, progress, chart, calendar, sonner, form, input, select.
- Pas de gradients criards, ombres très douces, radius modéré (rounded-lg), beaucoup d'espace blanc.

## 5. Détails techniques

- Pas d'appel réseau — tout via stores mock + Promises simulées (latence 200ms) pour réalisme.
- TanStack Query pour lire les mocks (préparé pour brancher l'API plus tard, juste à remplacer `queryFn`).
- `useRole` + route guard léger qui redirige vers `/login` si non "connecté" (mock localStorage `teach_user`).
- Sidebar adapte ses items selon le rôle actif.
- Recharts pour graphiques. date-fns (fr) pour formats.
- i18n: textes en français en dur (pas de lib i18n nécessaire).
- Aucune dépendance backend ajoutée. Pas de Supabase.

## 6. Hors scope (cette itération)

- Authentification réelle, paiement réel (Stripe/Paddle), envoi d'emails, communauté/forum (mentionné comme "pour plus tard" dans le CDC), upload vidéo réel, certifications.

## 7. Livrable

Application navigable de bout en bout pour les 3 rôles avec données réalistes, prête à brancher sur ton backend existant en remplaçant la couche `src/lib/mock/` par des appels API.
