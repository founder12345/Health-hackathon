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
