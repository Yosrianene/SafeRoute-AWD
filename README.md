# SafeRoute – MS6 Feedback Service (Iyed Maghraoui)

Partie de **Iyed Maghraoui** dans le projet SafeRoute (module AWD 4SSA12) : collecter l'avis des citoyens
(note de 1 à 5 + commentaire) sur un incident, un itinéraire ou une zone à risque.

## Architecture

```
Front Angular (4200) ──► API Gateway (8080) ──► feedback-service (8086) ──► MySQL feedback_db
                             │        ▲                 │
                             ▼        │                 ▼
                         Keycloak (8180, token JWT)   Eureka (8761, annuaire)
```

## Structure du dépôt

```
SafeRoute-Iyed/
├── Backend/
│   ├── eureka-server/      Spring Boot – annuaire des services (8761)
│   ├── api-gateway/        Spring Cloud Gateway – point d'entrée unique (8080)
│   ├── feedback-service/   Spring Boot – MS6 Feedback (8086) + feedback_db.sql
│   └── keycloak/           realm saferoute + script de démarrage (8180)
├── Frontend/
│   └── feedback-front/     Angular – pages Avis (4200)
├── Documentation/          présentation et diagrammes
└── README.md
```

## Prérequis

Java 21, MySQL (XAMPP), Node.js 22 ou plus.

## Lancer le projet (dans cet ordre, un terminal par ligne)

1. **MySQL** : démarrer XAMPP, puis exécuter `Backend/feedback-service/feedback_db.sql` dans phpMyAdmin (une seule fois).
2. **Keycloak** : `Backend\keycloak\start-keycloak.cmd` (le premier lancement télécharge Keycloak).
3. **Eureka** : `cd Backend\eureka-server` puis `.\mvnw.cmd spring-boot:run` → http://localhost:8761
4. **Feedback** : `cd Backend\feedback-service` puis `.\mvnw.cmd spring-boot:run` → http://localhost:8086/swagger-ui/index.html
5. **Gateway** : `cd Backend\api-gateway` puis `.\mvnw.cmd spring-boot:run` → http://localhost:8080/api/feedbacks
6. **Front** : `cd Frontend\feedback-front` puis `npm install` (une fois) et `npm start` → http://localhost:4200

Comptes Keycloak : `user1 / user1` (citoyen), `admin1 / admin1` (administrateur).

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
