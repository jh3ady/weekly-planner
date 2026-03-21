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

Deux entités, stockées en localStorage avec versioning :

### Schema

```ts
{
  version: 1
  categories: Category[]
  blocks: Block[]
}
```

Le champ `version` permet de migrer les données si le modèle évolue. Au chargement, si la version stockée est inférieure à la version courante, une fonction de migration transforme les données.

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
  day: 0 | 1 | 2 | 3 | 4 | 5 | 6  // 0 = lundi, 6 = dimanche (convention ISO 8601, PAS Date.getDay())
  startHour: number   // valeurs autorisées : multiples de 0.25 (snap 15min)
  endHour: number     // valeurs autorisées : multiples de 0.25
}
```

**Contraintes de validation :**
- `startHour < endHour` (durée minimale = 0.25, soit 15 minutes)
- `startHour >= 0` et `endHour <= 24` (plage complète 0h-24h)
- Les valeurs sont des multiples de 0.25 uniquement (0, 0.25, 0.5, 0.75, 1, ... 24)

**Note sur `day` :** La convention 0 = lundi suit ISO 8601 et diffère de `Date.getDay()` en JavaScript (0 = dimanche). Ne pas confondre.

### Calcul des stats

Tout est dérivé à la volée :

- **Hebdo** : somme des durées (endHour - startHour) par catégorie
- **Mensuel** : hebdo x 4.33 (52 semaines / 12 mois)
- **Annuel** : hebdo x 52

## Structure de l'interface

Page unique, 3 zones :

### 1. Sidebar gauche — Catégories

- Liste des catégories avec pastille de couleur
- Bouton "+" pour ajouter (nom + color picker avec palette de couleurs prédéfinies)
- Click pour éditer/supprimer
- La catégorie sélectionnée est celle utilisée pour créer un nouveau bloc
- Scroll vertical si plus de ~8 catégories

### 2. Zone centrale — Calendrier semaine

- 7 colonnes (lundi à dimanche)
- Axe vertical : heures, plage visible par défaut 6h-23h, scroll pour accéder à 0h-6h et 23h-24h
- Blocs positionnés verticalement selon leur créneau
- Snap à 15 minutes

### 3. Panneau bas — Statistiques

- 3 onglets : Semaine / Mois / Année
- Donut chart (Recharts) avec répartition par catégorie
- Liste récap : catégorie, heures, pourcentage
- Tooltip sur les stats mois/année précisant le multiplicateur (x4.33, x52)

### Responsive

- **Desktop (>= 1024px)** : sidebar + calendrier + stats en panneau bas
- **Mobile (< 1024px)** : sidebar en sheet/drawer, calendrier en scroll horizontal ou vue jour par jour (swipe), stats via onglet dédié
- **Mobile : interaction alternative** : tap sur un créneau vide ouvre un formulaire de création (au lieu du drag qui est difficile en tactile)

## Interactions

### Création de bloc

1. Sélectionner une catégorie dans la sidebar
2. Click-drag verticalement sur une colonne
3. Le bloc apparaît avec la couleur de la catégorie
4. Stats mises à jour instantanément

**Si aucune catégorie n'existe :** le drag est désactivé sur le calendrier. Un message invite à créer une première catégorie.

**Si aucune catégorie n'est sélectionnée :** la première catégorie de la liste est sélectionnée automatiquement.

### Édition de bloc

- Click sur un bloc : popover avec catégorie (dropdown), heure début/fin, bouton supprimer
- Drag du bord haut/bas : redimensionner
- Drag du bloc : déplacer (même jour ou autre jour)

### Gestion des chevauchements

Le calendrier interdit tout chevauchement de blocs sur un même jour :

- **À la création :** si la zone de drag chevauche un bloc existant, le nouveau bloc est tronqué au bord du bloc existant. Si l'espace restant est inférieur à 15 minutes, la création est refusée (le ghost block disparaît).
- **Au déplacement :** si la destination chevauche un bloc, le drop est refusé — le bloc revient à sa position d'origine.
- **Au redimensionnement :** le bord s'arrête au bord du bloc voisin (ne peut pas le dépasser).

### Gestion des catégories

- Ajout : bouton "+" avec formulaire inline (nom + sélection de couleur)
- Édition : click sur la catégorie dans la sidebar
- Suppression : dialog de confirmation indiquant le nombre de blocs qui seront supprimés. Supprime les blocs associés.
- Couleurs par défaut : une palette de 8-10 couleurs prédéfinies à bon contraste (bleu, vert, orange, violet, rose, cyan, rouge, jaune) proposée dans le color picker

### Contraintes

- Pas de chevauchement (voir section ci-dessus)
- Snap à 15 minutes
- Durée minimale d'un bloc : 15 minutes

### Feedback visuel

- Ghost block pendant le drag de création
- Highlight de la zone de drop valide, indicateur rouge si zone invalide (chevauchement)
- Animation douce sur les changements de stats

## État initial (premier lancement)

Au premier lancement (localStorage vide) :

- Aucune catégorie, aucun bloc
- Le calendrier affiche une grille vide
- Un message central invite l'utilisateur : "Crée ta première catégorie pour commencer à planifier ta semaine"
- Le bouton "+" de la sidebar est mis en avant visuellement (pulsation ou couleur d'accent)

## Hors scope v1

Les éléments suivants sont explicitement hors scope pour la v1 :

- Export/import de données (JSON, image, lien partageable)
- Accessibilité avancée (navigation clavier complète, ARIA labels exhaustifs)
- Dark mode (pourra être ajouté via shadcn theming)
- Internationalisation

## Stack technique

| Outil | Rôle |
|-------|------|
| Next.js 16 | Framework, App Router, `output: "export"` |
| TypeScript | Typage |
| Tailwind CSS v4 | Styles |
| shadcn/ui | Composants UI (popover, button, tabs, dialog, sheet) |
| Recharts | Donut chart |
| nanoid | Génération d'IDs |
| Pointer Events natifs | Drag & drop (pas de lib externe) |

## Architecture fichiers

```
weekly-planner/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css           # Config Tailwind v4 (@theme, @import)
├── components/
│   ├── sidebar/
│   │   ├── category-list.tsx
│   │   └── category-form.tsx
│   ├── calendar/
│   │   ├── week-grid.tsx
│   │   ├── day-column.tsx
│   │   ├── time-block.tsx
│   │   └── block-popover.tsx
│   ├── stats/
│   │   ├── stats-panel.tsx
│   │   └── donut-chart.tsx
│   └── empty-state.tsx        # Message premier lancement
├── lib/
│   ├── store.ts               # React Context + useReducer
│   ├── storage.ts             # Lecture/écriture localStorage + migration
│   └── types.ts               # Types partagés
├── next.config.ts
└── package.json
```

## Gestion d'état

- React Context + `useReducer`
- Sync automatique avec localStorage à chaque dispatch
- Pas de lib externe (Zustand, Redux) — surdimensionné pour ce cas

## Déploiement

- `output: "export"` dans next.config.ts (site statique)
- Déploiement Vercel (gratuit, zéro config)
- Aucun backend, aucune API, aucune base de données
