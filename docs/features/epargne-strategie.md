# Épargne et stratégie

Routes : `/strategy` et `/savings`

Deux pages complémentaires :

- **Stratégie** : planifier les revenus, les charges et les poches du mois.
- **Épargne** : suivre les versements réels et la projection du capital.

## Stratégie mensuelle

### Sélection du mois

La stratégie est définie mois par mois. L'URL contient le mois :

```text
/strategy?mois=2026-12
```

Sans paramètre, le mois courant est utilisé.

### Reconduction

Si un mois n'a pas de stratégie personnalisée, l'application reprend la dernière stratégie connue. L'interface indique :

- « Stratégie par défaut » ;
- « Reconduite depuis novembre 2026 » ;
- « Stratégie personnalisée pour ce mois ».

Vous pouvez :

- enregistrer une stratégie propre au mois ;
- copier la stratégie d'un autre mois ;
- réinitialiser avec le modèle par défaut.

Une stratégie personnalisée n'écrase pas les mois précédents.

### Mode solo et mode couple

Le mode dépend de deux conditions :

- deux profils doivent exister ;
- le foyer doit être activé.

En mode solo, les revenus communs sont attribués à la personne 1 et les dépenses partagées sont imputées à 100 % à la personne 1.

En mode couple, les revenus, les poches et les restes à vivre sont calculés par personne.

## Revenus

Chaque revenu contient :

- un nom ;
- un montant ;
- une fréquence mensuelle ou annuelle ;
- une personne : personne 1, personne 2 ou commun.

Un revenu annuel est divisé par 12. Un revenu commun est réparti à 50/50 entre les deux profils en mode couple.

Le total des revenus sert de base :

- aux poches en pourcentage ;
- au prorata des charges ;
- au taux d'épargne ;
- aux projections.

## Poches

Une poche est une enveloppe mensuelle. Elle contient :

| Champ | Rôle |
| :--- | :--- |
| Nom | Libellé |
| Catégorie | Dépense fixe, projet, investissement, précaution, loisirs |
| Type | Dépense de vie ou placement |
| Allocation | Pourcentage des revenus ou montant fixe |
| Capital actuel | Montant déjà présent |
| Objectif | Montant cible |
| Rendement annuel | Taux attendu |
| Propriété | Commune, personne 1, personne 2 ou dossier |
| Répartition | 50/50, prorata ou personnalisée |
| Sous-postes | Détail de la poche |

### Calcul du montant mensuel

```text
si allocation en pourcentage : montant = revenus x pourcentage / 100
si allocation fixe : montant = montant saisi
```

Pour un dossier, le montant est la somme des sous-comptes ou le montant du dossier selon le mode de répartition.

### Catégories

| Catégorie | Usage |
| :--- | :--- |
| Dépense fixe | Loyer, assurances, abonnements |
| Projet / Épargne | Voyage, mariage, achat |
| Investissement | PEA, ETF, actions, crypto, SCPI |
| Précaution | Fonds d'urgence |
| Loisirs | Plaisir, sorties, personnel |

### Sous-postes

Un sous-poste appartient à une poche. Il peut avoir :

- un nom ;
- un montant mensuel ;
- une personne ;
- un capital initial ;
- un objectif ;
- un rendement propre.

Le rendement du sous-poste est prioritaire sur celui de la poche.

### Mode dossier

Le mode dossier regroupe des comptes individuels dans une même poche. Chaque sous-compte appartient à une personne et conserve :

- son montant mensuel ;
- son capital ;
- son objectif ;
- son rendement.

La répartition 50/50 ou au prorata peut synchroniser automatiquement les sous-comptes.

## Indicateurs du foyer

La stratégie calcule :

- le total des revenus ;
- le total alloué ;
- le reste à vivre ;
- le taux d'épargne ;
- les charges fixes ;
- les investissements ;
- la contribution de chaque personne ;
- la part des charges communes ;
- le reste à vivre par personne.

### Taux d'épargne

```text
taux d'épargne = épargne et investissements / revenus x 100
```

Les dépenses de vie ne sont pas comptées comme de l'épargne, même si elles sont provisionnées.

### Reste à vivre

```text
reste à vivre = revenus - dépenses - épargne et investissements
```

Un reste à vivre négatif signale un plan déséquilibré.

## Projection

La projection est calculée poche par poche, avec intérêts composés mensuels :

```text
capital(m+1) = capital(m) x (1 + taux annuel / 12 / 100) + versement mensuel
```

Le calcul s'arrête à l'horizon choisi, par défaut plusieurs années. Les points sont échantillonnés :

- tous les mois jusqu'à 2 ans ;
- tous les 3 mois jusqu'à 5 ans ;
- tous les 6 mois au-delà.

### Objectifs

Pour chaque poche avec objectif, l'application estime :

- le nombre de mois nécessaires ;
- la date approximative ;
- si l'objectif est déjà atteint ;
- si l'objectif n'est pas atteignable sans apport.

La simulation est plafonnée à 600 mois, soit 50 ans.

### Hypothèses

- Le rendement est net et constant.
- Les versements sont constants.
- L'inflation n'est pas prise en compte.
- Les frais ne sont pas déduits séparément.
- Les intérêts sont composés mensuellement.

Une projection n'est pas une promesse de rendement.

## Suivi de l'épargne réelle

La page Épargne compare le plan aux versements réels enregistrés dans le budget.

### Sources des versements

Un versement réel est une dépense de nature `placement`, rattachée à une poche d'épargne ou d'investissement. Il peut venir :

- d'une saisie manuelle dans le budget ;
- d'une transaction bancaire liée au budget.

### Indicateurs

La page affiche :

- le capital initial déclaré ;
- le total réellement placé ;
- la part de chaque personne ;
- le nombre de versements ;
- le premier et le dernier versement ;
- le montant mensuel prévu ;
- l'écart entre le plan et le réel ;
- les poches actives et historiques.

### Graphiques

Trois vues sont disponibles :

1. **Empilé** : capital par poche dans le temps.
2. **Cumulé** : total du capital.
3. **Donut** : répartition par poche ou par personne.

Le journal des versements peut être filtré par poche, personne et texte.

### Projection du capital

Le panneau de projection reprend :

- le capital actuel ;
- les versements prévus ;
- le rendement de chaque poche ;
- l'horizon ;
- le total projeté ;
- les objectifs.

## Différence entre plan et réel

| Notion | Source | Usage |
| :--- | :--- | :--- |
| Stratégie | Page Stratégie | Ce qui est prévu |
| Budget | Page Budget | Ce qui est dépensé ou placé |
| Épargne | Page Épargne | Ce qui est réellement placé |

Une poche d'investissement prévue à 500 EUR peut avoir 0 EUR de versement réel. La page Épargne montre cet écart. Elle ne modifie pas la stratégie.

## Persistance

Les stratégies sont enregistrées :

- dans `localStorage` pour le mois courant ;
- dans SQLite via `/api/database/savings/*` ;
- dans un miroir JSON par membre du foyer.

La stratégie globale et les stratégies mensuelles sont séparées. Une modification d'un mois ne change pas les autres mois.

## Bonnes pratiques

- Renseignez les revenus nets réels.
- Distinguez les charges fixes des loisirs.
- Donnez un objectif aux poches qui doivent être suivies.
- Utilisez un rendement prudent pour les projections.
- Enregistrez les versements réels dans le budget.
- Vérifiez le reste à vivre avant d'augmenter une poche d'investissement.

## Limites

- Pas d'inflation ni de fiscalité dans la projection.
- Pas de frais de gestion par poche.
- Pas de versements irréguliers programmés.
- Les revenus annuels sont lissés sur 12 mois.
- La projection ne tient pas compte des plafonds de livrets ou du PEA.
- Les objectifs à court terme et les placements risqués ne sont pas distingués automatiquement.
