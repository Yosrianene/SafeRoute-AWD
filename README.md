# SafeRoute – MS6 Feedback Service (Iyed Maghraoui)

Partie de **Iyed Maghraoui** dans le projet SafeRoute (module AWD 4SSA12) : collecter l'avis des citoyens
(note de 1 à 5 + commentaire) sur un incident, un itinéraire ou une zone à risque.

## Architecture

```
Front Angular (4200) ──► API Gateway (8888) ──► feedback-service (8086) ──► MySQL feedback_db
                             │        ▲                 │
                             ▼        │                 ▼
                         Keycloak (8180, token JWT)   Eureka (8761, annuaire)
```

## Structure du dépôt

```
SafeRoute-Iyed/
├── Backend/
│   ├── eureka-server/      Spring Boot – annuaire des services (8761)
│   ├── api-gateway/        Spring Cloud Gateway – point d'entrée unique (8888)
│   ├── feedback-service/   Spring Boot – MS6 Feedback (8086) + tests (src/test)
│   └── keycloak/           Keycloak 26 (Docker) + realm saferoute (8180)
├── Frontend/
│   └── feedback-front/     Angular – pages Avis (4200)
├── Documentation/          présentation et diagrammes
└── README.md
```

## Technologies

| Partie | Technologie |
|---|---|
| Back | Java 17, Spring Boot 4.0.10, Spring Cloud 2025.1.4 (Eureka, Gateway, OpenFeign, Resilience4j), springdoc 3.0.3 |
| Base de données | MySQL (XAMPP), base `feedback_db` créée automatiquement |
| Sécurité | Keycloak 26.8.2 (Docker), token JWT vérifié par `issuer-uri` |
| Tests | JUnit 5, MockMvc, spring-security-test |
| Front | Angular 21, keycloak-js, proxy `/api` → Gateway |

## Prérequis

Java 17 ou plus, MySQL (XAMPP), Docker Desktop, Node.js 22 ou plus.

## Lancer le projet (dans cet ordre, un terminal par ligne)

1. **MySQL** : démarrer MySQL dans XAMPP (utilisateur `root` sans mot de passe ; la base se crée toute seule).
2. **Keycloak** : `cd Backend\keycloak` puis `docker compose up -d` → http://localhost:8180
3. **Eureka** : `cd Backend\eureka-server` puis `.\mvnw.cmd spring-boot:run` → http://localhost:8761
4. **Feedback** : `cd Backend\feedback-service` puis `.\mvnw.cmd spring-boot:run` → http://localhost:8086/swagger-ui/index.html
5. **Gateway** : `cd Backend\api-gateway` puis `.\mvnw.cmd spring-boot:run` → http://localhost:8888/api/feedbacks
6. **Front** : `cd Frontend\feedback-front` puis `npm install` (une fois) et `npm start` → http://localhost:4200

Comptes Keycloak : `user1 / user1` (citoyen), `admin1 / admin1` (administrateur).

## Tests

`cd Backend\feedback-service` puis `.\mvnw.cmd test` (MySQL doit être démarré) : création (201 + Location),
note invalide (400), doublon (409), modification par un autre (403), suppression par un ADMIN (204),
sans token (401), statistiques.

## Endpoints (via la Gateway)

| Méthode | Chemin | Action | Accès |
|---|---|---|---|
| POST | `/api/feedbacks` | Donner un avis (201 + en-tête Location) | USER |
| GET | `/api/feedbacks` | Lister les avis | USER, ADMIN |
| GET | `/api/feedbacks/{id}` | Détail d'un avis | USER, ADMIN |
| PUT | `/api/feedbacks/{id}` | Modifier son avis | auteur |
| DELETE | `/api/feedbacks/{id}` | Supprimer un avis | auteur ou ADMIN |
| GET | `/api/feedbacks/stats?cibleId=` | Moyenne, nombre et répartition des notes | USER, ADMIN |

Erreurs au format **Problem Details** (`application/problem+json`) : 400 note hors 1–5, 403 pas l'auteur,
404 avis introuvable, 409 avis déjà donné sur la cible.

## Observabilité (Actuator)

- http://localhost:8086/actuator/health : santé détaillée (base MySQL incluse) ; arrêter MySQL → DOWN, aussi dans Eureka.
- http://localhost:8086/actuator/info et http://localhost:8086/actuator/metrics
- Deuxième instance : IntelliJ → Edit Configurations → Copy Configuration → VM options `-Dserver.port=8096`.

## Vérification des cibles

`feedback.verification-cibles=false` dans `application.properties` : le MS6 tourne seul.
Mettre `true` quand MS2, MS3 et MS5 de l'équipe sont lancés : la cible est alors vérifiée par OpenFeign
(404 si absente, 503 si le service est en panne).

## Captures

_(à ajouter : Eureka, Swagger, front Angular, /actuator/health)_
