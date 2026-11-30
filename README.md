# Agendey v1 — socle exécutable

Application web mobile-first sans dépendance npm externe : Node.js 20+, HTML/CSS/JS.

## Démarrage
1. Copier `.env.example` vers `.env`.
2. Renseigner les clés privées et le secret webhook KKIAPAY dans `.env` uniquement.
3. Lancer `npm run dev`.
4. Ouvrir `http://localhost:3000`.

## Sécurité KKIAPAY
- La clé publique fournie est utilisée côté navigateur via `/api/config`.
- `KKIAPAY_PRIVATE_KEY`, `KKIAPAY_SECRET_KEY` et `KKIAPAY_WEBHOOK_SECRET` restent exclusivement sur le serveur.
- Ne jamais les committer, les afficher dans le HTML ou les envoyer au navigateur.
- Le rendez-vous ne doit passer à `CONFIRMED` qu'après vérification serveur ou webhook signé.

## Webhook à configurer
`https://VOTRE-DOMAINE/api/webhooks/kkiapay`

Le serveur vérifie l'en-tête `x-kkiapay-secret` avec `KKIAPAY_WEBHOOK_SECRET` et répond en HTTP 2xx en cas de succès.

## Fonctions incluses
- annuaire professionnels et prestations ;
- recherche et carte illustrative + géolocalisation navigateur ;
- réservation, acompte, frais acheteur de 150 FCFA ;
- lancement du widget mobile money KKIAPAY ;
- commission Agendey de 8 % dans les vues ;
- communauté, publications et offres ;
- espace professionnel simplifié ;
- API JSON, stockage local de démonstration et webhook.

## À faire avant production
- remplacer le JSON par PostgreSQL ;
- ajouter authentification OTP et contrôle d'accès ;
- installer `@kkiapay-org/nodejs-sdk` puis implémenter `k.verify(transactionId)` ;
- stockage photos S3-compatible avec antivirus et redimensionnement ;
- cartographie réelle (Mapbox, Google Maps ou OpenStreetMap/MapLibre) ;
- WhatsApp Business API, SMS, e-mails ;
- tests, sauvegardes, observabilité, CGU et politique de confidentialité ;
- hébergement HTTPS et rotation des secrets.
