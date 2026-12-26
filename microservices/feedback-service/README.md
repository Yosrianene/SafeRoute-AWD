# MS6 – Feedback Service (Iyed Maghraoui)

Microservice des avis citoyens de SafeRoute (module AWD 4SSA12) : un citoyen note de 1 (très dangereux)
à 5 (très sûr) la sécurité d'un incident (MS2), d'un itinéraire (MS3) ou d'une zone à risque,
avec un commentaire facultatif.

## Place dans SafeRoute

```
frontend (4200) ──/api──► api-gateway (8888) ──/api/feedbacks/**──► feedback-service (8086) ──► MySQL feedback_db
                              │                                          │
                        eureka-server (8761)                      Keycloak (8180, token JWT)
```

- Route de la Gateway : `/api/feedbacks/**` → `lb://feedback-service` (`microservices/api-gateway`).
- Pages dans le front commun (`frontend/`), menu « Avis citoyens » et « Donner un avis » :
  - `/app/avis` : liste, filtres par type, « Mes avis », modification et suppression ;
  - `/app/donner-un-avis` : formulaire, préremplissable depuis une autre page avec `?type=INCIDENT&cible=12` ;
  - `/app/avis/:id/modifier` : modification par l'auteur ;
  - `/app/avis/statistiques` : moyenne et répartition des notes d'une cible.
- Code du front : `frontend/src/app/avis/` (appels API, modèle, état partagé) et `frontend/src/app/pages/avis*/`.

## Technologies

| Partie | Technologie |
|---|---|
| Back | Java 17, Spring Boot 2.7.18, Spring Cloud 2021.0.9 (Eureka client, OpenFeign, Resilience4j) |
| Données | Spring Data JPA, MySQL (XAMPP), base `feedback_db` créée automatiquement |
| Sécurité | Spring Security, OAuth2 Resource Server : token JWT Keycloak vérifié par `issuer-uri` |
| Documentation API | springdoc-openapi 1.8.0 (Swagger UI) |
| Tests | JUnit 5, MockMvc, spring-security-test, base H2 en mémoire |

## Lancer

Prérequis : MySQL démarré (utilisateur `root` sans mot de passe), puis Keycloak, Eureka et la Gateway
de l'équipe (ordre complet dans le README à la racine du dépôt).

```powershell
cd microservices\feedback-service
.\mvnw.cmd spring-boot:run
```

- Swagger UI : http://localhost:8086/swagger-ui.html
- Via la Gateway : http://localhost:8888/api/feedbacks (avec un token)

## Tests

```powershell
cd microservices\feedback-service
.\mvnw.cmd test
```

11 tests, dont 9 sur une base H2 en mémoire (profil `test`), sans MySQL ni Keycloak : création (201 + en-tête
Location), note hors de 1 à 5 (400), deuxième avis sur la même cible (409), modification par un autre
citoyen (403), modification par l'auteur (200), suppression par un ADMIN (204), liste paginée,
appel sans token (401), statistiques d'une cible.

## Endpoints (via la Gateway)

| Méthode | Chemin | Action | Accès |
|---|---|---|---|
| POST | `/api/feedbacks` | Donner un avis (201 + en-tête Location) | connecté |
| GET | `/api/feedbacks?typeCible=&cibleId=&page=&size=` | Lister les avis (paginé) | connecté |
| GET | `/api/feedbacks/{id}` | Détail d'un avis | connecté |
| PUT | `/api/feedbacks/{id}` | Modifier son avis | auteur |
| DELETE | `/api/feedbacks/{id}` | Supprimer un avis | auteur ou ADMIN |
| GET | `/api/feedbacks/stats?cibleId=&typeCible=` | Moyenne, nombre et répartition des notes | connecté |

La liste renvoie `{ content, page: { size, number, totalElements, totalPages } }`.

Erreurs au format Problem Details (RFC 7807, `application/problem+json`) : champs `type`, `title`,
`status`, `detail`, `instance` (+ `errors` pour les champs invalides). 400 donnée invalide,
403 pas l'auteur, 404 avis introuvable, 409 avis déjà donné sur la cible.

## Observabilité (Actuator)

- http://localhost:8086/actuator/health : santé détaillée (base MySQL incluse), transmise à Eureka ;
  si MySQL s'arrête, le service passe DOWN dans Eureka.
- http://localhost:8086/actuator/info et http://localhost:8086/actuator/metrics

## Vérification des cibles (OpenFeign)

`feedback.verification-cibles=false` par défaut : le MS6 fonctionne même si les autres services sont
arrêtés. Avec `true`, la cible est vérifiée avant d'enregistrer l'avis :

- incident : `incident-service` `/api/incidents/{id}` (l'incident doit être validé) ;
- itinéraire : `route-service` `/api/routes/{id}` ;
- zone : `riskzone-service` `/api/risk-zones/{id}`. Cette vérification a son propre réglage,
  `feedback.verification-zones=true` par défaut : MS5 doit être lancé pour noter une zone.

Timeout de 2 s et disjoncteur Resilience4j : 404 si la cible n'existe pas, 503 si le service ne répond
pas. Le token de l'utilisateur est transmis au service appelé.

## Documentation et historique

- `docs/ms6-feedback/` : diagrammes (architecture, cas d'utilisation, classes) et présentation.
- L'étiquette git `ms6-standalone` conserve la première version autonome du MS6
  (Spring Boot 4, avec son propre Eureka, sa Gateway, son Keycloak et un front séparé).
