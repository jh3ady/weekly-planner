# Weekly Planner

Outil gratuit et open source pour cartographier ta semaine type en tant qu'entrepreneur, solopreneur ou freelance.

Planifie tes blocs d'activités, visualise la répartition de ton temps et exporte ton planning en PDF ou JSON.

## Fonctionnalités

- **Calendrier semaine type** — Vue 7 colonnes avec axe horaire, drag-to-create, resize et déplacement de blocs
- **Catégories libres** — Crée tes propres catégories (nom + couleur) : Deep Work, Admin, Client, Sport, Content...
- **Chevauchements autorisés** — Superpose des activités (ex: contenu pendant les transports), affichage côte à côte
- **Statistiques en temps réel** — Répartition hebdo/mensuelle/annuelle avec donut chart, temps occupé vs libre
- **Export PDF** — Calendrier complet + tableaux de stats détaillés + donut chart
- **Import/Export JSON** — Sauvegarde et restaure ton planning
- **Responsive** — Fonctionne sur desktop et mobile avec drag tactile
- **100% client-side** — Aucun backend, données en localStorage, déployable en statique

## Stack

- [Next.js 16](https://nextjs.org/) (App Router, static export)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS v4](https://tailwindcss.com/)
- [shadcn/ui](https://ui.shadcn.com/)
- [Recharts](https://recharts.org/)
- [jsPDF](https://github.com/parallax/jsPDF)

## Démarrage

```bash
npm install
npm run dev
```

Ouvre [http://localhost:3000](http://localhost:3000).

## Build & Deploy

```bash
npm run build
```

Le dossier `out/` contient le site statique, déployable sur Vercel, Netlify, ou tout hébergeur statique.

```bash
# Deploy sur Vercel
vercel
```

## Tests

```bash
npm test
```

## Utilisation

1. **Crée des catégories** dans la sidebar (nom + couleur)
2. **Drag sur le calendrier** pour créer des blocs, ou double-click pour le formulaire
3. **Click sur un bloc** pour changer sa catégorie ou le supprimer
4. **Resize** un bloc en draggant ses bords haut/bas
5. **Déplace** un bloc en le draggant vers un autre créneau ou jour
6. **Consulte les stats** dans le panneau rétractable en bas
7. **Exporte** en JSON (sauvegarde) ou PDF (partage)

## Licence

[MIT](LICENSE)
