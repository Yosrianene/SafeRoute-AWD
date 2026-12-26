# MS5 – Risk Zone Service (Mustapha)

Transforme les incidents **validés** (MS2) en **zones à risque** notées de 0 (sûr) à 100 (dangereux),
et prévient les autres microservices par RabbitMQ dès qu'une zone change.

```
incident-service (MS2) ──incident.validated / incident.revoked──► saferoute.exchange ──► riskzone-service (8087) ──► MongoDB riskzone_db
                                                                          ▲                       │
autres services ◄── riskzone.created / updated / removed ─────────────────┴───────────────────────┘
```

- Technologies : Java 17, Spring Boot 2.7.18, Spring Cloud 2021.0.9, MongoDB (index 2dsphere), RabbitMQ, Keycloak.
- Front commun : page `/app/zones` (`frontend/src/app/zones/` et `frontend/src/app/pages/zones/`).

## Lancer

Prérequis : MongoDB (`cd infra\mongodb` puis `docker compose up -d`), RabbitMQ, Keycloak et Eureka (README à la racine).

```powershell
cd microservices\riskzone-service
.\mvnw.cmd spring-boot:run
```

Swagger : http://localhost:8087/swagger-ui.html — Santé : http://localhost:8087/actuator/health

Aucune donnée de démonstration : les zones viennent seulement des incidents validés dans MS2.
Sans incident validé, il n'y a aucune zone.

## Liens avec les autres services

| Service | Lien |
|---|---|
| MS2 incidents | MS5 reçoit `incident.validated` / `incident.revoked` (RabbitMQ) |
| MS3 itinéraires | `RiskZoneClient` lit `GET /api/risk-zones` : score de sécurité = 100 − score de la pire zone traversée. MS5 arrêté : erreur 503, aucun score inventé |
| MS6 avis | vérifie toujours qu'une zone existe avant d'enregistrer un avis (`VERIFICATION_ZONES=false` pour lancer MS6 seul) |
| MS7 notifications | reçoit `riskzone.#` (RabbitMQ) et prévient les abonnés quand le **niveau** d'une zone change ; reçoit `incident.located` et les prévient de chaque incident validé dans la zone ; lit `GET /api/risk-zones` : on ne peut suivre qu'une zone existante |
| MS4 SOS | pas d'appel direct, pour ne jamais ralentir une alerte ; la page admin SOS affiche la zone à risque où se trouve le citoyen |
| Front | tableau de bord et itinéraires admin : indice de sécurité = 100 − score de la pire zone traversée ; zones sur la carte ; choix d'une zone dans le formulaire d'avis ; boutons « Suivre » et « Donner un avis », alertes sur `/app/zones` |

## Endpoints (via la Gateway, token obligatoire)

| Méthode | Chemin | Action | Accès |
|---|---|---|---|
| GET | `/api/risk-zones?level=FAIBLE\|MOYEN\|ELEVE` | Lister les zones, la plus dangereuse d'abord | connecté |
| GET | `/api/risk-zones/{id}` | Détail d'une zone (utilisé par MS6) | connecté |
| GET | `/api/risk-zones/score?lat=&lng=` | Risque en un point GPS (utile à MS3) | connecté |
| GET | `/api/risk-zones/heatmap` | Points de la carte de chaleur | connecté |
| POST | `/api/risk-zones/recompute` | Resynchroniser avec MS2 et recalculer | ADMIN |

L'identifiant d'une zone (`zone-8179-2253`) dépend seulement de sa position : il ne change pas après un recalcul.

## Événements RabbitMQ

### Reçus de MS2 (queue `riskzone.incidents.queue`)

`incident.validated` ajoute l'incident, `incident.revoked` le retire. Après 3 échecs, un message part dans
`riskzone.incidents.dlq`.

### Publiés pour les autres services

Exchange **`saferoute.exchange`** (topic, durable) :

| Routing key | Quand |
|---|---|
| `riskzone.created` | une zone apparaît |
| `riskzone.updated` | son score, son niveau, son centre, son rayon ou son nombre d'incidents change |
| `riskzone.removed` | elle n'a plus aucun incident validé |
| `incident.located` | un incident validé par MS2, complété avec l'identifiant de sa zone (`eventId`, `incidentId`, `zone`, `title`, `description`, `severity`, `occurredAt`), pour MS7 |

```json
{
  "eventId": "ea513a95-4afc-47e8-bf4e-aa6ad817c6d5",
  "eventType": "riskzone.updated",
  "zoneId": "zone-8179-2253",
  "latitude": 36.8085,
  "longitude": 10.14,
  "radiusMeters": 200.0,
  "riskScore": 70,
  "level": "ELEVE",
  "previousLevel": "MOYEN",
  "incidentCount": 3,
  "occurredAt": "2026-12-26T19:07:14.699997200Z"
}
```

`level` : `FAIBLE` (< 34), `MOYEN` (34 à 66), `ELEVE` (≥ 67), `null` si la zone est supprimée.
`previousLevel` : `null` si la zone est nouvelle.

Les événements passent par une « outbox » MongoDB : si RabbitMQ est arrêté, ils partent à son retour.
Un message peut arriver deux fois : se baser sur `zoneId` ou `eventId`.

### Recevoir ces événements dans un autre service

Chaque service déclare **sa propre** queue (un message n'est lu qu'une fois par queue) :

```java
// RabbitConfig : le bean TopicExchange "saferoute.exchange" et le Jackson2JsonMessageConverter existent déjà
@Bean
public Queue zonesQueue() { return new Queue("monservice.riskzone.queue", true); }

@Bean
public Binding zonesBinding(Queue zonesQueue, TopicExchange saferouteExchange) {
    return BindingBuilder.bind(zonesQueue).to(saferouteExchange).with("riskzone.#");
}

// Listener
@JsonIgnoreProperties(ignoreUnknown = true)
public record RiskZoneEvent(String eventId, String eventType, String zoneId, double latitude, double longitude,
                            double radiusMeters, int riskScore, String level, String previousLevel,
                            int incidentCount, String occurredAt) {}

@RabbitListener(queues = "monservice.riskzone.queue")
public void onZone(RiskZoneEvent e) { /* ... */ }
```

Pour l'état de départ (zones créées avant la queue) : `GET /api/risk-zones`.

## Calcul du score

1. La carte est découpée en cases d'environ 500 m ; les incidents d'une même case forment une zone.
2. Poids d'un incident = gravité (1 à 5) × ancienneté (1 si < 30 jours, 0,6 si < 90 jours, sinon 0,3).
3. Score = somme des poids / 20 × 100, plafonné à 100.

Les paramètres sont dans `application.yml` (`riskzone.*`).

## Tests

```powershell
.\mvnw.cmd test
```

25 tests sans MongoDB, RabbitMQ ni Keycloak : calcul du score, événements publiés, synchronisation MS2, sécurité (401, 403, 400).
