# Marché, ETF et crypto

Routes : `/market` et `/patrimoine?tab=crypto`

## Page Marché

La page contient trois onglets :

| Onglet | Contenu |
| :--- | :--- |
| Look-through ETF | Exposition réelle du portefeuille et catalogue d'ETF |
| Indices | Indices actions, crypto et matières premières |
| Recherche | Recherche de titres et fiche de cours |

### Look-through ETF

Le look-through répond à la question : « que détiens-je réellement à travers mes ETF ? »

L'application :

1. lit toutes les positions du profil ;
2. identifie les ETF via leur ISIN, leur ticker ou leur nom ;
3. associe chaque ETF à un profil de composition interne ;
4. pondère chaque ligne par sa valeur ;
5. agrège les secteurs, pays et sociétés.

Indicateurs affichés :

- valeur analysée ;
- nombre de positions ;
- poids de la technologie ;
- poids des États-Unis ;
- concentration du top 10 ;
- nombre de sociétés distinctes ;
- répartition sectorielle ;
- répartition géographique ;
- principales sociétés.

Le catalogue couvre les grands ETF et benchmarks : S&P 500, MSCI World, Nasdaq 100, marchés émergents, Europe, obligations, etc. La composition est une approximation issue d'un catalogue interne. Elle ne remplace pas le document officiel du fonds.

### Indices

Les indices de référence incluent :

- CAC 40 ;
- S&P 500 ;
- Nasdaq ;
- Euro Stoxx 50 ;
- Bitcoin et Ethereum en euros ;
- or ;
- pétrole Brent.

Filtres : tous, indices, crypto, matières premières.

### Recherche

La recherche interroge Yahoo Finance. Vous pouvez :

- rechercher par nom ou ticker ;
- sélectionner un résultat ;
- consulter le prix, la variation, la devise et la place ;
- rafraîchir les cours du portefeuille.

Les raccourcis proposent CW8, PE500, ESE, UST, LVMH, TotalEnergies, Air Liquide, Apple, Nvidia et Microsoft.

### Fiche d'un instrument

La fiche affiche :

- le ticker ;
- le nom ;
- le prix en euros ;
- le prix natif ;
- la devise ;
- la variation du jour ;
- la place de cotation ;
- l'horodatage.

## Sources de marché

| Donnée | Source | Cache |
| :--- | :--- | :--- |
| Cours actions et ETF | Yahoo Finance | 15 minutes |
| Taux de change | Yahoo Finance | 15 minutes, 5 minutes en cas d'échec |
| Recherche | Yahoo Finance | Aucun cache durable |
| ISIN | OpenFIGI | Selon l'instrument |
| Indices | Yahoo Finance | 15 minutes |
| Crypto | CoinGecko, Binance, RPC | Selon le fournisseur |

Une panne de Yahoo Finance rend les cours indisponibles, mais ne supprime pas les dernières valeurs connues. Les positions conservent leur dernier prix.

### Conversion en euros

Les cours natifs sont convertis avec le taux de la devise. Les pences britanniques (`GBp`, `GBX`) sont divisées par 100 avant conversion.

Si un taux manque :

- la valeur est conservée avec un taux de 1 ;
- un avertissement est affiché ;
- la devise est listée comme non convertie.

### Tickers

Les tickers sont normalisés en majuscules. Le format accepte lettres, chiffres, points, tirets, égal et caret. Les suffixes de place sont importants :

- `.PA` : Paris ;
- `.L` : Londres ;
- `.DE` : Xetra ;
- `.AS` : Amsterdam.

Un ticker sans suffixe peut désigner un autre marché. Vérifiez la fiche avant d'ajouter une position.

### ISIN

Un ISIN fait 12 caractères. L'application tente de le résoudre via OpenFIGI. Si aucun ticker n'est trouvé, la position peut être créée avec un prix manuel.

### Rafraîchissement

Le bouton « Rafraîchir les cours » :

- parcourt les positions des comptes d'investissement ;
- demande les cours avec le cache ou en forçant ;
- met à jour le prix et la date ;
- recalcule la valeur du compte ;
- enregistre les erreurs par position.

Une position Fortuneo sans ISIN ni ticker n'est pas rafraîchissable. Elle garde le prix du sidecar.

## Crypto

L'onglet Crypto gère des comptes crypto rattachés au patrimoine.

### Fournisseurs

| Fournisseur | Source | Adresse ou clé |
| :--- | :--- | :--- |
| Binance | API Binance en lecture seule | Clé API et secret |
| EVM | RPC publics PublicNode | Adresse `0x...` |
| Hyperliquid | API Hyperliquid | Adresse EVM |
| Aptos | Nœud Aptos public | Adresse Aptos |
| Bitcoin | Blockstream Esplora | Adresse Bitcoin |
| Solana | RPC public Solana | Adresse Solana |
| Manuel | Saisie utilisateur | Symbole, quantité, prix |

### Binance

- Clé API et secret chiffrés dans le coffre.
- Droits en lecture seule recommandés.
- Les soldes sont récupérés via l'API Binance.
- Aucun ordre n'est envoyé.

Une clé avec droits de trading fonctionne mais présente un risque inutile. Créez une clé en lecture seule et limitez-la par adresse IP si possible.

### EVM multi-chain

Une même adresse EVM est interrogée sur :

- Ethereum ;
- BNB Chain ;
- Polygon ;
- Arbitrum ;
- Base ;
- Optimism ;
- Avalanche ;
- Mantle.

Les jetons natifs et une liste de jetons ERC-20/BEP-20 connus sont lus. Les RPC publics ne demandent pas de clé API.

La liste des jetons est limitée aux contrats intégrés. Un jeton exotique peut ne pas apparaître. Une synchronisation partielle signale les chaînes en erreur.

### Hyperliquid

Le fournisseur interroge l'API Hyperliquid pour le solde et les positions associées à une adresse EVM. Il est distinct du fournisseur EVM.

### Aptos

Le fournisseur interroge le nœud Aptos public pour une adresse Aptos. Une indisponibilité du service renvoie `CRYPTO_APTOS_UNAVAILABLE`.

### Bitcoin

Le solde est lu via Blockstream Esplora. Les adresses `bc1`, `1` et `3` sont acceptées.

### Solana

Le solde SOL est lu via un RPC public. Les tokens SPL USDC et USDT sont aussi détectés. Les autres tokens SPL ne sont pas détaillés par ce fournisseur.

### Saisie manuelle

Pour un cold storage ou un actif non connecté :

1. choisissez « Manuel / Cold » ;
2. saisissez le symbole ;
3. saisissez la quantité ;
4. saisissez éventuellement un prix ;
5. validez.

Le prix peut être récupéré via CoinGecko si le symbole est connu.

### Synchronisation

Actions disponibles :

- synchroniser un compte ;
- tout synchroniser ;
- supprimer un compte.

Une synchronisation est atomique : si un cours manque, les positions existantes ne sont pas remplacées par un résultat partiel. Les stablecoins connus utilisent un taux de repli prudent.

### Valorisation

```text
valeur crypto = quantité x prix en euros
```

Les prix viennent de CoinGecko, avec repli sur Binance pour certains actifs. Les actifs sans cours sont signalés.

### NFTs

Les endpoints OpenSea et les tables `wallet_nfts` existent dans le backend historique. L'interface actuelle de l'onglet Crypto ne propose pas d'ajout de NFT. Considérez cette fonctionnalité comme non exposée dans le parcours principal.

## Bonnes pratiques

- Vérifiez le ticker et la place avant d'ajouter une position.
- Utilisez une clé Binance en lecture seule.
- Ne partagez jamais une clé privée de wallet.
- Seules les adresses publiques sont demandées.
- Relancez une synchronisation si une chaîne est signalée en erreur.
- Contrôlez la composition d'un ETF dans le document officiel avant une décision.

## Limites

- Les cours peuvent être retardés.
- Le look-through est une approximation.
- Les RPC publics peuvent limiter les requêtes.
- Les tokens EVM non listés ne sont pas détectés.
- Les NFT ne sont pas proposés dans l'interface actuelle.
- Une position sans prix ne contribue pas à la valeur du compte.
- Le cache de 15 minutes peut afficher un cours ancien.
