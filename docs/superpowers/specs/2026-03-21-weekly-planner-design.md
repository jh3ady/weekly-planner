# Weekly Planner — Design Spec

## Objectif

Outil web gratuit permettant aux solopreneurs de cartographier leur semaine type en blocs d'activités, avec des statistiques de répartition du temps. Conçu pour être partagé en building public.

## Décisions clés

| Décision | Choix |
|----------|-------|
| Persistance | localStorage (aucun backend) |
| Granularité | Blocs libres (pas de grille horaire imposée) |
| Récurrence | Semaine type unique (pas de planning par semaine) |
| Catégories | Libres (nom + couleur, créées par l'utilisateur) |
| Stats | Répartition simple, projections mois/année |
| Vue calendrier | Horizontale classique (jours en colonnes) |
| Stack | Next.js 16 + shadcn/ui + Tailwind + Recharts |

## Modèle de données

Deux entités, stockées en localStorage :

### Category

```ts
{
  id: string          // nanoid
  name: string        // ex: "Deep Work"
  color: string       // hex, ex: "#3B82F6"
}
```

### Block

```ts
{
  id: string
  categoryId: string
  day: 0 | 1 | 2 | 3 | 4 | 5 | 6  // 0 = lundi, 6 = dimanche
  startHour: number   // ex: 9.5 = 9h30
  endHour: number     // ex: 12 = 12h00
}
```

### Calcul des stats

Tout est dérivé à la volée :

- **Hebdo** : somme des durées (endHour - startHour) par catégorie
- **Mensuel** : hebdo x 4.33
- **Annuel** : hebdo x 52

## Structure de l'interface

Page unique, 3 zones :

### 1. Sidebar gauche — Catégories

- Liste des catégories avec pastille de couleur
- Bouton "+" pour ajouter (nom + color picker)
- Click pour éditer/supprimer
- La catégorie sélectionnée est celle utilisée pour créer un nouveau bloc

### 2. Zone centrale — Calendrier semaine

- 7 colonnes (lundi a dimanche)
- Axe vertical : heures (6h-23h)
- Blocs positionnés verticalement selon leur créneau
- Snap a 15 minutes

### 3. Panneau bas — Statistiques

- 3 onglets : Semaine / Mois / Année
- Donut chart (Recharts) avec répartition par catégorie
- Liste récap : catégorie, heures, pourcentage

### Responsive

- Mobile : sidebar en drawer bas, calendrier pleine largeur, stats via onglet
- Desktop : layout 3 zones côte à côte ou sidebar + centre + panneau bas

## Interactions

### Création de bloc

1. Sélectionner une catégorie dans la sidebar
2. Click-drag verticalement sur une colonne
3. Le bloc apparait avec la couleur de la catégorie
4. Stats mises a jour instantanément

### Édition de bloc

- Click sur un bloc : popover avec catégorie (dropdown), heure début/fin, bouton supprimer
- Drag du bord haut/bas : redimensionner
- Drag du bloc : déplacer (même jour ou autre jour)

### Gestion des catégories

- Ajout : bouton "+" avec formulaire inline (nom + couleur)
- Édition : click sur la catégorie dans la sidebar
- Suppression : confirmation si des blocs existent, supprime les blocs associés

### Contraintes

- Pas de chevauchement : le bloc se cale au bord du voisin
- Snap a 15 minutes

### Feedback visuel

- Ghost block pendant le drag de création
- Highlight de la zone de drop valide
- Animation douce sur les changements de stats

## Stack technique

| Outil | Rôle |
|-------|------|
| Next.js 16 | Framework, App Router, `output: "export"` |
| TypeScript | Typage |
| Tailwind CSS v4 | Styles |
| shadcn/ui | Composants UI (popover, button, tabs, dialog) |
| Recharts | Donut chart |
| nanoid | Génération d'IDs |
| Pointer Events natifs | Drag & drop (pas de lib externe) |

## Architecture fichiers

```
weekly-planner/
├── app/
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── sidebar/
│   │   ├── category-list.tsx
│   │   └── category-form.tsx
│   ├── calendar/
│   │   ├── week-grid.tsx
│   │   ├── day-column.tsx
│   │   ├── time-block.tsx
│   │   └── block-popover.tsx
│   └── stats/
│       ├── stats-panel.tsx
│       └── donut-chart.tsx
├── lib/
│   ├── store.ts          # React Context + useReducer
│   ├── storage.ts        # Lecture/écriture localStorage
│   └── types.ts          # Types partagés
├── next.config.ts
├── tailwind.config.ts
└── package.json
```

## Gestion d'état

- React Context + `useReducer`
- Sync automatique avec localStorage a chaque dispatch
- Pas de lib externe (Zustand, Redux) — surdimensionné pour ce cas

## Déploiement

- `output: "export"` dans next.config.ts (site statique)
- Déploiement Vercel (gratuit, zéro config)
- Aucun backend, aucune API, aucune base de données
