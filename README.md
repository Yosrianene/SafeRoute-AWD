# SafeRoute

Projet AWD 4SSA12 (ESPRIT) : application de sécurité des déplacements en microservices
Spring Boot / Spring Cloud, avec un front Angular commun.

## Structure du dépôt

```
microservices/
├── eureka-server/          annuaire des services (8761)
├── api-gateway/            point d'entrée unique (8888)
├── user-service/           MS1 – utilisateurs & contacts d'urgence (8081)
├── route-service/          MS3 – itinéraires (8082)
├── incident-service/       MS2 – incidents (8083)
├── sos-service/            MS4 – alertes SOS & urgences (8084)
├── notification-service/   MS7 – notifications (8085)
└── feedback-service/       MS6 – avis citoyens (8086)
frontend/                   front Angular commun (4200), appels /api vers la Gateway
infra/
├── keycloak/               realm saferoute (8180)
└── rabbitmq/               RabbitMQ (5672, console 15672)
docs/                       documentation
docker-compose.yml          stack Docker MS4 (PostgreSQL, RabbitMQ, Keycloak, sos-service)
```

Le MS7 garde aussi sa version autonome : `frontend-notification/` et `infrastructure/eureka-server/`
(voir `microservices/notification-service/README.md`).

## Services

| Service | Port | Données | Route Gateway |
|---|---|---|---|
| eureka-server | 8761 | — | — |
| api-gateway | 8888 | — | — |
| user-service (MS1) | 8081 | MySQL `user_db`, RabbitMQ | `/api/users/**` |
| incident-service (MS2) | 8083 | MySQL `incident_db`, RabbitMQ | `/api/incidents/**` |
| route-service (MS3) | 8082 | MySQL `saferoute_routes` | `/api/routes/**` |
| sos-service (MS4) | 8084 | PostgreSQL `sos_db` (ou H2), RabbitMQ | `/api/sos/**`, `/api/emergency/**` |
| feedback-service (MS6) | 8086 | MySQL `feedback_db` | `/api/feedbacks/**` |
| notification-service (MS7) | 8085 | MongoDB `saferoute_notifications`, RabbitMQ | — |

Chaque microservice vérifie lui-même le token JWT émis par Keycloak (realm `saferoute`).

## Lancer le projet (un terminal par ligne, dans cet ordre)

1. **MySQL** : démarrer MySQL dans XAMPP (utilisateur `root` sans mot de passe ; les bases se créent toutes seules).
2. **RabbitMQ** : `cd infra\rabbitmq` puis `docker compose up -d` → http://localhost:15672 (`guest` / `guest`).
3. **Keycloak** : `powershell -ExecutionPolicy Bypass -File infra\keycloak\start-keycloak.ps1` → http://localhost:8180
   (le realm `saferoute` est importé au premier démarrage).
4. **Eureka** : `cd microservices\eureka-server` puis `.\mvnw.cmd spring-boot:run` → http://localhost:8761
5. **Microservices** :
   - Pour MS1, MS2, MS3, MS6, MS7 : `cd microservices\<service>` puis `.\mvnw.cmd spring-boot:run`.
   - Pour **MS4 (`sos-service`)** : `cd microservices\sos-service` puis `.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=team"` (ou `team,postgres` avec PostgreSQL `sos_db`).
6. **Gateway** : `cd microservices\api-gateway` puis `.\mvnw.cmd spring-boot:run` → http://localhost:8888
7. **Front** : `cd frontend`, `npm install` (une seule fois), puis `npm start` → http://localhost:4200

Comptes de test Keycloak : `user1 / user1` (citoyen) et `admin1 / admin1` (administrateur).

Le détail de chaque service (endpoints, tests, configuration) se trouve dans son README (`microservices/sos-service/README.md` pour MS4).
