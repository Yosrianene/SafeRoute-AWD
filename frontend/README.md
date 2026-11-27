# SafeRoute — Frontend Angular & Microservices

Application web frontend développée avec **Angular 17** pour le projet **SafeRoute**, connectée au microservice **MS3 Route Service** via Spring Cloud Gateway.

## 🚀 Fonctionnalités :
1. **Carte Interactive de la Tunisie (Leaflet + OpenStreetMap)** :
   - Centrée sur la Tunisie avec villes prédéfinies (Tunis Centre, Manouba, Marsa, Lac, Sousse, Sfax, Bizerte).
   - Clic sur la carte pour choisir le point de Départ 🟢 et Destination 🏁.
   - Tracé dynamique de l'itinéraire avec code couleur selon la sécurité calculée par le microservice :
     - 🟢 **Vert** : Risque Faible (LOW) - Score 80-100
     - 🟠 **Orange** : Vigilance (MEDIUM) - Score 50-79
     - 🔴 **Rouge** : Risque Élevé (HIGH) - Score < 50

2. **Protocole de communication REST / JSON avec MS3** :
   - Point d'accès unique : `http://localhost:8082`
   - Endpoints consommés :
     - `POST /api/routes/itineraries` : Création du trajet
     - `POST /api/routes/safe/analyse/{id}` : Calcul du score de risque
     - `GET /api/routes/favorites/user/{userId}` : Favoris du citoyen
     - `POST /api/routes/favorites` : Ajout aux favoris
     - `GET /api/routes/history/user/{userId}` : Historique des déplacements

## 📦 Lancement du Frontend :
```bash
cd frontend
npm install
npm start
```
L'application s'ouvrira sur `http://localhost:4200`.
