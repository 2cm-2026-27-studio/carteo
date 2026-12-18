# Carteo

Carteo est une application en français pour créer, présenter et partager des cartes interactives. Le dépôt contient une application React + Vite + TypeScript, un éditeur visuel de base, un mode présentation, une galerie de modèles et une intégration facultative à Supabase.

> **Périmètre livré :** il s’agit d’un socle fonctionnel, pas encore de tous les outils avancés listés dans le brief. L’éditeur prend en charge les cartes, textes, médias d’arrière-plan, formes, révélations et éléments de quiz. Les outils avancés non livrés (par exemple recadrage, vidéo, collaboration en direct, historique/restauration, export PDF/PNG/HTML, QR code, notifications temps réel, suspension de compte et les jeux complets) ne sont pas présentés comme opérationnels. Les outils optionnels sont désactivés par défaut dans les feature flags.

## Démarrage local

Prérequis : Node.js 20+ et npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Sans configuration Supabase, Carteo s’ouvre en mode démonstration et conserve les modifications locales dans `localStorage`. Les fonctions nécessitant un compte (authentification, persistance distante, droits administrateur) nécessitent Supabase.

## Variables d’environnement

| Variable | Obligatoire | Valeur |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Non, oui pour le backend | URL de projet Supabase |
| `VITE_SUPABASE_ANON_KEY` | Non, oui pour le backend | Clé `anon`/publishable du projet, jamais une clé `service_role` |

## Supabase

1. Créez un projet Supabase et configurez l’URL et la clé publique ci-dessus dans `.env.local`.
2. Dans **SQL Editor**, exécutez `supabase/migrations/202512180001_carteo_features.sql`.
3. Exécutez `supabase/seed.sql` pour ajouter douze modèles exemples.
4. Activez la confirmation des e-mails dans les paramètres Auth si nécessaire.
5. Les tables `profiles`, `decks`, `images` et fonctions existantes ne sont pas recréées ni modifiées par la migration. Les stratégies RLS existantes sur ces tables doivent rester activées.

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

### Vercel

Importez le dépôt public `2cm-2026-27-studio/carteo` depuis [Vercel](https://vercel.com/new/import?s=github&repository-url=https%3A%2F%2Fgithub.com%2F2cm-2026-27-studio%2Fcarteo). Les réglages du projet sont détectés automatiquement : commande `npm run build`, répertoire de sortie `dist`, framework Vite. Les fichiers `vercel.json` et `vite.config.ts` assurent le chargement direct de l’application et de ses liens. La configuration Supabase est facultative pour le mode démo ; ajoutez `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans les paramètres Vercel pour activer le backend. À chaque push sur `main`, Vercel redéploiera le site.

La connexion au compte Vercel et la création du projet nécessitent une autorisation du propriétaire du compte. Aucun jeton Vercel n’est stocké dans ce dépôt.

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
