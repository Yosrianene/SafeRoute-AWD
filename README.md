# SafeRoute

Projet AWD 4SSA12 (ESPRIT) : application de sécurité des déplacements en microservices
Spring Boot / Spring Cloud, avec un front Angular commun et les interfaces dédiées des services autonomes.

## Structure du dépôt

```
microservices/
├── eureka-server/          annuaire des services commun (8761)
├── api-gateway/            point d'entrée unique commun (8888)
├── user-service/           MS1 – utilisateurs (8081)
├── route-service/          MS3 – itinéraires (8082)
├── incident-service/       MS2 – incidents (8083)
├── sos-service/            MS4 – alertes SOS & contacts d'urgence (8084)
├── notification-service/   MS7 – notifications (8085)
└── feedback-service/       MS6 – avis citoyens (8086)
frontend/                   front Angular commun (4200), appels /api vers la Gateway
frontend-sos/               front React/Vite dédié MS4 SOS Service (5173)
frontend-notification/      front Angular dédié MS7 Notification Service (4201)
infra/
├── keycloak/               realm saferoute commun (8180)
└── rabbitmq/               RabbitMQ commun (5672, console 15672)
infrastructure/
├── eureka-server/          registre Eureka autonome MS7 (8761)
├── eureka-server-sos/      registre Eureka autonome MS4 + Docker (8761)
├── api-gateway/            API Gateway dédiée MS4 + Resilience4j & Swagger (8080)
└── keycloak/               export realm saferoute pour Docker Compose MS4
docker-compose.yml          stack Docker complète pour MS4 SoS Service
docs/                       documentation
```

Le MS4 (`sos-service`) garde sa stack autonome (`frontend-sos/`, `infrastructure/eureka-server-sos/`, `infrastructure/api-gateway/`, `docker-compose.yml`, scripts `start-*.bat` — voir `microservices/sos-service/README.md`), tout comme le MS7 garde sa version autonome (`frontend-notification/` et `infrastructure/eureka-server/` — voir `microservices/notification-service/README.md`).

## Services

| Service | Port | Données | Route Gateway |
|---|---|---|---|
| eureka-server | 8761 | — | — |
| api-gateway (commun) | 8888 | — | — |
| api-gateway (MS4 autonome) | 8080 | — | `/sos/**`, `/emergency/**` |
| user-service (MS1) | 8081 | MySQL `user_db`, RabbitMQ | `/api/users/**` |
| incident-service (MS2) | 8083 | MySQL `incident_db`, RabbitMQ | `/api/incidents/**` |
| route-service (MS3) | 8082 | MySQL `saferoute_routes` | `/api/routes/**` |
| sos-service (MS4) | 8084 | H2 local / PostgreSQL `sos_db`, RabbitMQ | `/sos/**`, `/emergency/**` (Gateway MS4 `8080`) |
| feedback-service (MS6) | 8086 | MySQL `feedback_db` | `/api/feedbacks/**` |
| notification-service (MS7) | 8085 | MongoDB `saferoute_notifications`, RabbitMQ | — |

Chaque microservice vérifie lui-même le token JWT émis par Keycloak (realm `saferoute`).

## Lancer le projet complet (un terminal par ligne, dans cet ordre)

1. **MySQL** : démarrer MySQL dans XAMPP (utilisateur `root` sans mot de passe ; les bases se créent toutes seules).
   *(Pour MS4 SOS : utilise H2 en mémoire par défaut, ou PostgreSQL `sos_db` avec le profil `postgres` / Docker).*
2. **RabbitMQ** : `cd infra\rabbitmq` puis `docker compose up -d`.
3. **Keycloak** : `powershell -ExecutionPolicy Bypass -File infra\keycloak\start-keycloak.ps1` → http://localhost:8180
   (le realm `saferoute` est importé au premier démarrage).
4. **Eureka** : `cd microservices\eureka-server` puis `.\mvnw.cmd spring-boot:run` → http://localhost:8761
5. **Microservices** : pour chacun (`user-service`, `incident-service`, `route-service`, `sos-service`, `feedback-service`, `notification-service`), `cd microservices\<service>` puis `.\mvnw.cmd spring-boot:run`.
6. **Gateway** : `cd microservices\api-gateway` puis `.\mvnw.cmd spring-boot:run` → http://localhost:8888
7. **Front commun** : `cd frontend`, `npm install` (une seule fois), puis `npm start` → http://localhost:4200

Comptes de test Keycloak (realm commun) : `user1 / user1` (citoyen) et `admin1 / admin1` (administrateur).

## Lancer MS4 SoS Service en mode autonome ou intégré équipe

- **Mode intégré équipe (Eureka + Gateway `8888` + Keycloak `8180` + RabbitMQ `saferoute.exchange` + MS1 Feign)** :
  `cd microservices\sos-service` puis `.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=team"`
- **Mode local rapide (scripts Windows)** : `start-all.bat` (Eureka `8761` + `sos-service` `8084` + `infrastructure/api-gateway` `8080`) et `start-frontend.bat` (`frontend-sos` sur http://localhost:5173).
- **Mode Docker Compose complet** : `docker compose up --build` (PostgreSQL `sos_db`, RabbitMQ, Keycloak, Eureka, `sos-service`, `api-gateway`).

Le détail de chaque service (endpoints, tests, configuration) se trouve dans son README (notamment `microservices/sos-service/README.md` pour MS4).
