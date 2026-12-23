# SafeRoute — MS7 Notification Service (Standalone)

Architecture organisée sur le modèle **SafeRoute** :

```
notification service/
├── infrastructure/
│   └── eureka-server/          # Registre de services Eureka (port 8761 + dashboard :4202)
├── microservices/
│   └── notification-service/   # MS7 Notification Service (Spring Boot WebFlux + MongoDB, port 8085)
└── frontend/                   # Interface Angular 17 (port 4201)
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

### 3. Frontend — Angular 17 (port 4201)
```powershell
cd frontend
npx ng serve --port 4201
```

## Endpoints principaux (MS7)
- `GET    /notifications` — Notifications de l'utilisateur connecté (`JWT.sub`)
- `PUT    /notifications/{id}/read` — Marquer une notification comme lue
- `POST   /subscriptions` — S'abonner à une zone
- `DELETE /subscriptions/{id}` — Se désabonner d'une zone
- Swagger UI : `http://localhost:8085/swagger-ui.html`
- Healthcheck : `http://localhost:8085/actuator/health`
