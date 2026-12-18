# Carteo

Carteo est un studio en français pour créer des présentations interactives autour des livres, des lectures et des idées à partager. Le dépôt contient une application React + Vite + TypeScript, un éditeur visuel de base, un mode présentation, une galerie de modèles et une authentification Supabase. Le logo et l’icône fournis sont dans `public/`.

> **Périmètre livré :** il s’agit d’un socle fonctionnel, pas encore de tous les outils avancés listés dans le brief. L’éditeur prend en charge les cartes, textes, médias d’arrière-plan, formes, révélations et éléments de quiz. Les outils avancés non livrés (par exemple recadrage, vidéo, collaboration en direct, historique/restauration, export PDF/PNG/HTML, QR code, notifications temps réel, suspension de compte et les jeux complets) ne sont pas présentés comme opérationnels. Les outils optionnels sont désactivés par défaut dans les feature flags.

## Démarrage local

Prérequis : Node.js 20+ et npm, ainsi qu’un projet Supabase configuré.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Carteo ne propose pas de mode invité. La connexion, la création, la sauvegarde et la présentation privée de tes cartes nécessitent un compte Supabase.

## Variables d’environnement

| Variable | Obligatoire | Valeur |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Oui | URL du projet Supabase |
| `VITE_SUPABASE_ANON_KEY` | Oui | Clé publique `anon`/publishable du projet, jamais une clé `service_role` |

## Supabase

Sans ces étapes, les comptes ne peuvent pas être créés ni utilisés. La page affiche alors les instructions de configuration au lieu d’ouvrir un mode invité.

1. Créez un projet sur Supabase.
2. Dans **Project Settings → API**, copiez **Project URL** et la clé **anon/public** (jamais `service_role`).
3. En local, mettez ces valeurs dans `.env.local`. Pour le site GitHub Pages, allez dans **Settings → Secrets and variables → Actions → New repository secret**, et créez `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` avec les mêmes valeurs.
4. Dans le **SQL Editor** de Supabase, exécutez `supabase/migrations/202512180001_carteo_features.sql`, puis `supabase/seed.sql`.
5. Dans **Authentication → URL Configuration**, définissez comme Site URL `https://2cm-2026-27-studio.github.io/carteo/` et ajoutez cette URL aux URL de redirection autorisées.
6. Dans GitHub, ouvrez **Actions → Publier le site → Run workflow** pour reconstruire le site avec les secrets.
7. Sur Carteo, clique **Créer ma carte → Créer mon compte**, inscris ton adresse et un mot de passe d’au moins 8 caractères, puis confirme ton adresse avec le courriel Supabase. Ensuite connecte-toi : tes présentations sont sauvegardées dans ton compte.

Les tables `profiles`, `decks`, `images` et fonctions existantes ne sont pas recréées ni modifiées par la migration. Les stratégies RLS existantes sur ces tables doivent rester activées.

### Créer le premier administrateur

1. Inscrivez le compte administrateur depuis l’application et confirmez son e-mail.
2. Dans le SQL Editor Supabase, remplacez l’adresse ci-dessous et exécutez :

```sql
select public.set_carteo_user_role(
  (select id from auth.users where email = 'admin@exemple.fr'),
  'admin'
);
```

Vérifiez que la fonction existante refuse de rétrograder le dernier administrateur et qu’elle n’est pas exécutable par `anon`. Ne mettez jamais une clé `service_role` dans le navigateur.

## Publication

### Vercel

Importez le dépôt GitHub dans Vercel, choisissez **Vite**, gardez `npm run build` comme commande de build et `dist` comme répertoire de sortie. Ajoutez `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans les variables du projet, puis déployez.

### Netlify

Importez le dépôt, utilisez `npm run build` comme commande de build et `dist` comme répertoire de publication. Ajoutez les mêmes variables d’environnement. Une règle de redirection SPA est fournie dans `public/_redirects`.

### Publier sur GitHub Pages

Le workflow `.github/workflows/deploy.yml` construit le site et publie le dossier `dist` sur la branche `gh-pages`. Pour le premier déploiement :

1. Dans l’onglet **Actions**, lancez **Publier le site → Run workflow → Run workflow**. Cela crée la branche `gh-pages`.
2. Ouvrez **Settings → Pages** dans le dépôt.
3. Sous **Build and deployment**, choisissez **Deploy from a branch**.
4. Sélectionnez la branche **gh-pages**, le dossier **/(root)**, puis cliquez **Save**.
5. Attendez la publication. Le site sera disponible à **https://2cm-2026-27-studio.github.io/carteo/**.

Après cela, chaque mise à jour de `main` republie le site. Si un push ne lance pas le workflow, relancez-le depuis **Actions**. Ajoutez les secrets de dépôt `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans **Settings → Secrets and variables → Actions**. Ajoutez aussi `https://2cm-2026-27-studio.github.io/carteo/` aux URL de redirection autorisées dans les réglages Auth de Supabase.

## Commandes

- `npm run dev` — serveur de développement
- `npm run typecheck` — vérification TypeScript
- `npm run build` — vérification TypeScript et build de production
- `npm run preview` — prévisualisation du build

## Structure

```text
carteo/
├── public/_redirects
├── src/
│   ├── lib/{data,decks,supabase,types}.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── styles.css
├── supabase/
│   ├── migrations/202512180001_carteo_features.sql
│   └── seed.sql
├── .env.example
├── index.html
├── package.json
└── vite.config.ts
```
