# Patrimoine et comptes

Route : `/patrimoine`

La page Patrimoine contient cinq onglets :

| Onglet | Rôle |
| :--- | :--- |
| Comptes | Comptes, positions, transactions, propriété et import CSV |
| Crypto | Portefeuilles et actifs numériques |
| Connexions | Enable Banking et sidecars |
| Immobilier | Biens, estimation et valorisation |
| Prêts | Emprunts, mensualités et amortissement |

## Comptes

### Types de comptes

| Type | Code | Nature |
| :--- | :--- | :--- |
| Compte courant | `CHECKING` | Liquidités |
| Épargne | `SAVINGS` | Livret, LDD, LEP, PEL, CEL |
| PEA | `PEA` | Investissement |
| Compte-titres | `SECURITIES` | Investissement |
| Crypto | `CRYPTO` | Investissement |
| Immobilier | `REAL_ESTATE` | Actif immobilier |
| Prêt | `LOAN` | Dette |
| Épargne salariale | `EMPLOYEE_SAVINGS` | PEE, PERCO, intéressement |
| Autre | `OTHER` | Divers |

Les comptes `REAL_ESTATE` et `LOAN` ne se créent pas depuis le formulaire de compte. Ils sont créés par les onglets Immobilier et Prêts, pour garantir la cohérence entre le bien, le prêt et le compte affiché.

### Créer un compte

1. Cliquez sur « Ajouter un compte ».
2. Saisissez un nom.
3. Choisissez le type.
4. Renseignez la devise, le solde et, pour un compte d'investissement, les liquidités.
5. Validez.

Un compte manuel peut être modifié à tout moment. Un compte synchronisé est mis à jour par la banque, mais son nom, sa couleur et ses parts peuvent être ajustés.

### Liquidités et positions

Pour un compte d'investissement :

```text
valeur du compte = liquidités + somme(quantité x prix des positions)
```

Si les liquidités ne sont pas renseignées, le solde global est utilisé. Ce choix évite un double comptage lorsque le solde bancaire inclut déjà la valeur des positions.

Un compte d'investissement peut exister sans position : ses liquidités sont alors seules comptabilisées.

### Positions

Une position contient :

- un nom ;
- un ISIN ou un ticker ;
- une quantité ;
- un prix de revient unitaire ;
- un prix actuel ;
- une devise ;
- une date de dernier prix.

À la création :

- si un ISIN est fourni sans ticker, l'application tente de le résoudre via OpenFIGI ;
- si un ticker est fourni, il est normalisé ;
- si aucun prix n'est fourni, l'application tente de récupérer le cours ;
- sinon la position est créée avec un prix nul et signalée.

Actions possibles :

- modifier la position ;
- supprimer la position ;
- rafraîchir les cours ;
- filtrer et rechercher.

Une position Fortuneo sans ISIN ni ticker conserve le prix fourni par le sidecar. Ce prix n'est pas rafraîchissable automatiquement : l'interface l'indique.

### Transactions

La liste affiche la date, le libellé, le montant, la devise, la catégorie, le statut et le compte. Les filtres portent sur la période et le compte.

Actions possibles :

- ajouter une transaction manuelle ;
- supprimer une transaction ;
- nettoyer les doublons d'autorisation ;
- exporter ou consulter les détails ;
- envoyer une transaction vers le budget du mois.

Une transaction bancaire peut être liée à une dépense ou à un revenu Tricount. L'application ouvre alors le budget avec un formulaire prérempli. Elle ne crée pas la dépense sans validation.

### Dédoublonnage

Une transaction est identifiée par :

1. son identifiant fournisseur, si la banque en fournit un ;
2. sinon une empreinte stable calculée sur la date, le montant et le libellé.

Lors d'une synchronisation, la fenêtre de relecture est de 7 jours avant la dernière écriture connue. Les doublons d'autorisation peuvent être nettoyés depuis l'interface.

### Parts de propriété

Chaque compte peut être réparti entre les profils :

- part en pourcentage par profil ;
- total limité à 100 % ;
- le complément non attribué revient au propriétaire du compte.

Les parts sont utilisées par la synthèse, le budget et l'IA. Un compte partagé apparaît chez les deux profils.

### Suppression

La suppression d'un compte supprime ses transactions, positions et relevés associés. Un compte immobilier ou de prêt doit être supprimé depuis son onglet d'origine.

## Import CSV

L'import se lance depuis l'onglet Comptes.

### Modes

| Mode | Contenu attendu |
| :--- | :--- |
| `HOLDINGS` | Positions : nom, ISIN ou ticker, quantité, prix de revient, prix, devise |
| `TRANSACTIONS` | Opérations : date, libellé, montant, devise, catégorie |

### Détection automatique

L'application détecte :

- le séparateur : virgule, point-virgule, tabulation ou barre verticale ;
- le séparateur décimal : virgule ou point ;
- le format de date : ISO, français ou américain ;
- l'encodage : UTF-8, UTF-8 avec BOM ou ISO-8859-1 ;
- les colonnes probables selon leur en-tête.

L'utilisateur peut corriger chaque correspondance avant l'import.

### Création de compte

L'import peut :

- alimenter un compte existant ;
- créer un nouveau compte.

Pour un nouveau compte, l'application demande le nom, le type et la devise.

### Résultat

Le rapport indique :

- le nombre de lignes importées ;
- le nombre de lignes ignorées ;
- les erreurs par ligne ;
- les positions ou transactions créées.

Un import de positions met à jour une position existante lorsque l'ISIN ou le ticker correspond, sinon il l'ajoute. Vérifiez les doublons sans identifiant commun avant de relancer un import.

## Immobilier

### Créer un bien

Renseignez :

- le nom ;
- l'adresse, le code postal et la ville ;
- le type : maison, appartement ou autre ;
- la surface ;
- les pièces, chambres et salles de bain ;
- l'étage et le nombre d'étages ;
- l'ascenseur, le jardin, la terrasse et le balcon ;
- les garages et parkings ;
- l'année de construction et le DPE ;
- le prix d'achat, les frais d'agence, de notaire et les travaux ;
- les loyers éventuels.

### Estimation

La chaîne d'estimation est :

```text
Adresse -> géocodage IGN -> code INSEE
        -> médiane DVF/Cerema
        -> corrections déclaratives
        -> ré-indexation INSEE
        -> valeur estimée + intervalle + confiance
```

Les corrections portent sur :

- l'étage et l'ascenseur ;
- le dernier étage ;
- le jardin, la terrasse et le balcon ;
- les salles de bain supplémentaires ;
- le DPE ;
- l'époque de construction ;
- la surface de terrain ;
- les garages et parkings.

### Confiance

La confiance dépend du nombre de ventes comparables :

| Confiance | Échantillon |
| :--- | :--- |
| Faible | Moins de 15 ventes |
| Moyenne | 15 à 49 ventes |
| Élevée | 50 ventes ou plus |

La date de valorisation, la source, l'intervalle bas et haut, le prix au mètre carré et le détail des corrections sont conservés.

### Départements non couverts

Les départements 57, 67, 68 et 976 ne sont pas couverts par la source DVF utilisée. L'application applique un repli documenté et signale la confiance. Vous pouvez saisir une valeur manuelle.

### Valeur manuelle

Un bien peut être valorisé manuellement. Dans ce cas, la valeur manuelle est prioritaire sur l'estimation. L'historique des valorisations reste consultable.

### Compte associé

Chaque bien crée ou met à jour un compte `REAL_ESTATE` avec la valeur courante. Ce compte apparaît dans la synthèse.

## Prêts

### Créer un prêt

Renseignez :

- le nom et le prêteur ;
- le capital emprunté ;
- le taux annuel ;
- la date de début et la durée, ou la date de fin ;
- l'assurance mensuelle ;
- les frais de dossier ;
- le bien financé, éventuellement.

La durée maximale est de 600 mois, soit 50 ans. Le taux annuel est limité à 30 %.

### Calcul de la mensualité

La mensualité hors assurance est calculée par la formule d'amortissement à taux fixe :

```text
M = P x r / (1 - (1 + r)^-n)
```

où `P` est le capital, `r` le taux mensuel et `n` le nombre de mois. L'assurance mensuelle est ajoutée au total.

### Tableau d'amortissement

Pour chaque échéance, le tableau affiche :

- le numéro ;
- la date ;
- le capital remboursé ;
- les intérêts ;
- l'assurance ;
- le total ;
- le capital restant dû.

Le tableau est calculé et non stocké échéance par échéance.

### Compte de dette

Chaque prêt crée ou met à jour un compte `LOAN` avec un solde négatif égal au capital restant dû. Ce compte est compté en dette dans la synthèse.

Le compte est resynchronisé lorsque le prêt est modifié. Un prêt incomplet n'empêche pas le chargement de la synthèse : il est simplement signalé.

### Suppression

La suppression d'un prêt supprime le compte de dette associé. Le bien immobilier n'est pas supprimé.

## Règles de calcul

| Élément | Règle |
| :--- | :--- |
| Valeur d'un compte simple | Solde |
| Valeur d'un compte d'investissement | Liquidités + positions |
| Valeur d'un bien | Valeur manuelle ou estimation |
| Valeur d'un prêt | Capital restant dû, en négatif |
| Patrimoine net | Actifs - dettes |
| Part d'un profil | Valeur x pourcentage, complément au propriétaire |

## Limites

- Les estimations immobilières sont indicatives.
- Les positions sans prix valent zéro dans les agrégats.
- Un import CSV met à jour les positions par ISIN ou ticker, mais ne déduplique pas les lignes sans identifiant commun.
- Les transactions bancaires peuvent arriver avec un délai de quelques jours.
- Les comptes BNP ne contiennent pas de positions détaillées.
- La suppression d'un compte est définitive.
