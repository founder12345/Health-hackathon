# Parcours à transmettre aux ingénieurs

Propositions de conception. Priorité au suivi d’une activité avant tout système de points.

## Saisie et continuité
1. Localiser par carte ou liste accessible. Enregistrer région, côté ou centre, type et date de saisie. Demander « Depuis quand ? » avec date approximative ou inconnue, durée si connue, fréquence, intensité facultative 0–10, évolution.
2. « Qu’est-ce qui est devenu difficile ? » Choix d’une activité et texte libre facultatif. Notes et consultation antérieure oui, non, inconnu. Récapitulatif modifiable. Jamais de valeur par défaut qui suggère une réponse.
3. Un suivi ajoute un événement daté avec son propre identifiant et observation_id. Conserver resolved, improving, unchanged ou worsening. La résolution ferme l’épisode sans forcer une intensité à zéro. En cas de retour, proposer un nouvel épisode avec previous_episode_id uniquement après confirmation. Préserver les événements, ignorer les doublons de requête.
4. Bilan filtrable avec période, première saisie distincte du début déclaré, zone, fréquence, durée, intensité, conséquences, réponses, notes choisies et questions. Afficher « Déclarations de la personne, sans vérification clinique ». Prévisualisation et impression volontaires.

## Trois fonctions à tester
- **Reprendre une activité** • difficulté moyenne. Front affiche « La dernière fois, vous deviez vous lever en réunion. Et aujourd’hui ? » avec « Possible, difficile, impossible, pas essayé, passer ». Backend conserve activité, réponse et entrée source. IA facultative reformule sans inférence, sinon modèle fixe. Démo sur Alex. Comparer les retours à une relance générique.
- **Bilan de semaine** • faible. Front propose en 20–30 secondes « Aujourd’hui, comment évaluez-vous vos déplacements, votre énergie, la qualité de votre dernière nuit, votre confort et votre capacité à accomplir vos activités ? » Cinq réponses indépendantes de 1 très mauvais à 5 très bon, avec omission possible. Backend calcule première et dernière valeur de la même semaine, dates et effectif par dimension. Si moins de deux réponses, afficher la valeur seule. IA inutile. Démo avec une semaine incomplète. Aucun score médical.
- **Arbre facultatif** • moyen, après le bilan. Front montre une graine à la première journée puis des feuilles à cinq journées distinctes. Backend compte une participation par date locale, même si la gêne augmente. Aucun retrait, classement ou récompense pour une saisie supplémentaire. IA inutile. Tester avec animation réduite et pause de plusieurs semaines. Abandonner si la pression ressentie augmente.

Rappels privés désactivés par défaut. Choix fréquence, pause et arrêt. « Votre bilan est disponible » sur écran verrouillé. La personne peut demander une aide médicale à tout moment. Vérifier les changements par texte en plus de la couleur et afficher les jours sans réponse comme inconnus.