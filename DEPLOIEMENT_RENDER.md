# Déploiement temporaire sur Render

1. Créez un dépôt GitHub privé `agendey` et importez tous les fichiers de ce dossier.
2. Dans Render, choisissez **New > Blueprint** puis connectez le dépôt.
3. Render détecte `render.yaml` et crée le service web `agendey`.
4. Dans **Environment**, renseignez les trois secrets marqués `sync: false`.
5. Déployez. L’URL temporaire sera de la forme `https://agendey-xxxx.onrender.com`.
6. Configurez le webhook KKIAPAY : `https://agendey-xxxx.onrender.com/api/webhooks/kkiapay`.
7. Conservez `KKIAPAY_SANDBOX=true` jusqu’à validation de tous les tests.

## Important
Le stockage JSON local convient uniquement à une démonstration. Sur un service sans disque persistant, les réservations peuvent disparaître lors d’un redéploiement. Avant tout paiement réel, ajoutez PostgreSQL et terminez la vérification serveur KKIAPAY.
