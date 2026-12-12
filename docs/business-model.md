# Dimensionnement français

L’[Insee](https://www.insee.fr/fr/statistiques/2381474) publie le 13 janvier 2026 les effectifs au 1er janvier en milliers. 4 246 + 4 460 + 4 432 + 4 346 = 17 484 milliers pour les 45–64 ans. Plafond démographique arrondi, pas un TAM payant.

TAM pertinent = population × proportion avec gêne récurrente limitante. SAM = TAM × part accessible et intéressée par un journal numérique en français. Aucune de ces deux proportions n’est mesurée. Exemple de sensibilité, avec 10–30 % puis 20–40 %, on obtient 1,75–5,25 millions puis 350 000 à 2,10 millions de personnes. Ne pas publier ces bornes comme statistiques.

SOM opérationnel sur 90 jours, scénario de test. 10 000 visites qualifiées × 20 % de créations × 50 % de premières observations = 1 000 activations. Si 40 % restent actifs au jour 30 et 5 % de ces actifs paient, 20 abonnés génèrent 99,80 € bruts mensuels au tarif mensuel. Mesurer chaque cohorte sur 30 jours complets. Ne pas confondre inscrits et actifs.

# Abonnement individuel

Gratuit à vie pour la carte, le journal, le suivi essentiel, les repères fonctionnels, le bilan simple, l’export et toutes les informations de sécurité. Plus proposerait des comparaisons longues, des questions IA personnalisées et des bilans configurables. Offre envisagée à 4,99 €/mois ou 49,99 €/an, économie de 9,89 € soit 16,5 %.

Après un bilan gratuit, l’utilisateur choisit sa formule, voit le montant total et le renouvellement, confirme via la boutique mobile. À développer, vérification du reçu côté serveur, activation, restauration, annulation et remboursement. Fin de période payée, retour au gratuit sans perdre son historique. Aucune facturation dans le prototype.

Comparer à fonctionnalités identiques 2,99 et 4,99 € sur une maquette clairement annoncée sans débit. Mesurer ensuite les achats réels et renouvellements après validation du produit. Le prix de Guava ne prouve aucune disposition à payer locale.

# Acquisition et fidélisation

Objectif sur 90 jours, aucune traction constatée. Tester d’abord deux vidéos montrant la préparation du rendez-vous d’Alex et une page de recherche « comment raconter une douleur qui revient ». Budget exploratoire de 300 € incluant le temps de création. Avec 20 payeurs attribuables, le CAC serait 15 €, avec cinq il serait 60 €.

À 10 % d’activation des visiteurs par hypothèse, viser 3 500 visites vidéo, 2 500 recherche, 2 000 communautés avec accord, 1 500 recommandations volontaires et 500 boutique après publication. Soit 350, 250, 200, 150 et 50 activations. Dédupliquer au premier canal consenti. Ne transmettre aucun détail de santé.

Définir l’activation comme la première observation enregistrée. Mesurer suivi complété parmi ceux proposés, retour utile à J7 et J30 par cohorte activée, renouvellement des payeurs après résolution et désactivation des rappels. Arrêter la publicité si la marge de vie ne couvre pas le CAC. Préserver le droit de faire une pause.

# Économie d’un abonnement individuel

Simulation mensuelle à régime constant pour 10 000 actifs, sans offre annuelle. Tous les coûts et taux sont des hypothèses de travail. Aucune vente. Prix public 4,99 €. Retenue fiscale modélisée par division par 1,20, frais de distribution supposés de 15 % du HT, soit 3,535 € disponibles par abonné avant service.

| Hypothèse | Prudente | Centrale | Favorable |
|---|---:|---:|---:|
| Conversion des actifs | 2 % | 5 % | 8 % |
| Abonnés | 200 | 500 | 800 |
| MRR brut TTC (€) | 998 | 2 495 | 3 992 |
| ARR brut TTC (€) | 11 976 | 29 940 | 47 904 |
| Désabonnement mensuel | 12 % | 7 % | 4 % |
| CAC payeur (€) | 35 | 18 | 10 |
| Coût de service par actif gratuit (€) | 0,10 | 0,05 | 0,03 |
| Coût de service par payeur (€) | 0,90 | 0,50 | 0,35 |
| Marge par payeur après gratuit (€) | -2,27 | 2,08 | 2,84 |
| Marge sur HT (%) | -54,48 | 50,13 | 68,29 |
| LTV contributive (€) | -18,88 | 29,78 | 70,99 |
| Solde mensuel (€) | -9 293,08 | -7 587,71 | -6 048,33 |
| Payeurs au seuil | impossible | 9 702 | 3 280 |

Marge par payeur = disponible − service payant − service gratuit × (1/conversion − 1). LTV simplifiée = marge / désabonnement constant. Solde = payeurs × (marge − CAC × désabonnement) − 8 000 € fixes mensuels supposés (équipe 6 000, revue clinique, juridique et assurance 1 500, outils 500). Le seuil remplace les départs, sans financer la croissance initiale. À 5 %, chaque centime de surcoût gratuit coûte 19 centimes par payeur. Le scénario central reste fragile.

Budget IA central inclus dans 0,50 € = 20 appels × 0,01 € hypothétique, plus 0,30 € d’hébergement et support. Instrumenter tokens entrants et sortants, reprises et prix fournisseur, hors contenu. Si le coût double, recalculer avant acquisition payante. Résumé gratuit déterministe. À l’année, reconnaître 49,99 / 12 = 4,17 € TTC mensuels et mesurer le renouvellement séparément. Ne pas additionner encaissements annuels et MRR.
