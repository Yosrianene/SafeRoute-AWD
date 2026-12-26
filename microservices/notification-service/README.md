# SafeRoute — MS7 Notification Service (Standalone)

Architecture organisée sur le modèle **SafeRoute** :

```
notification service/
├── infrastructure/
│   └── eureka-server/          # Registre de services Eureka (port 8761 + dashboard :4202)
├── microservices/
│   └── notification-service/   # MS7 Notification Service (Spring Boot WebFlux + MongoDB, port 8085)
└── frontend/                   # Front commun Angular (port 4200), page /app/notifications
```

## Prérequis
- Java 17 + Maven
- MongoDB sur `localhost:27017` (base `saferoute_notifications`)
- Node.js / npm (pour `frontend/`)

## Démarrage

### 1. Infrastructure — Eureka Server (port 8761)
```powershell
cd infrastructure\eureka-server
mvn spring-boot:run
```

### 2. Microservice — Notification Service MS7 (port 8085)
```powershell
cd microservices\notification-service
mvn spring-boot:run
```

### 3. Frontend commun (port 4200)
```powershell
cd frontend
npm start
```
Page « Notifications » (`/app/notifications`) : liste, filtres, lu, archiver, supprimer, zones suivies.
Code : `frontend/src/app/notifications/` et `frontend/src/app/pages/notifications/`. Appels via la Gateway.
Lancer tout le projet : `TUTORIEL_LANCEMENT.md` à la racine.

## Zones à risque (MS5)
MS7 reçoit les événements `riskzone.*` de MS5 sur `saferoute.exchange` (queue `notification.riskzone.queue`).
Quand le niveau d'une zone change, chaque abonné reçoit une notification `RISK_ZONE`.
MS5 publie aussi chaque incident validé avec l'identifiant de sa zone (`incident.located`) : les abonnés de la zone
reçoivent une notification `INCIDENT_NEARBY`.
La zone doit exister dans MS5 (404 sinon, 503 si MS5 est arrêté) ; liste : `GET /subscriptions/zones`.
S'abonner : `POST /subscriptions` avec `{"zone": "<identifiant de la zone>"}`, ou bouton « Suivre » de la page
« Zones à risque » du front commun. Avec le Keycloak commun (8180), lancer avec le profil `team` :
`..\riskzone-service\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=team"`.

## Endpoints principaux (MS7)
- `GET    /notifications` — Notifications de l'utilisateur connecté (`JWT.sub`)
- `PUT    /notifications/{id}/read` — Marquer une notification comme lue
- `POST   /subscriptions` — S'abonner à une zone
- `DELETE /subscriptions/{id}` — Se désabonner d'une zone
- Swagger UI : `http://localhost:8085/swagger-ui.html`
- Healthcheck : `http://localhost:8085/actuator/health`
