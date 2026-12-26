# Route Service — SafeRoute (MS3)

## 🚀 Démarrage rapide

### Option 1 : Script automatique (recommandé)
Double-cliquer sur `run.bat`

### Option 2 : VS Code
1. Ouvrir VS Code dans ce dossier
2. Installer les extensions recommandées (popup automatique)
3. Aller dans **Spring Boot Dashboard** (icône dans la barre latérale)
4. Cliquer sur ▶️ à côté de `route-service`

### Option 3 : Terminal dans VS Code
```bash
# Si Maven est dans le PATH
mvn spring-boot:run

# Si Java n'est pas trouvé, définir JAVA_HOME d'abord
set JAVA_HOME=C:\Program Files\Java\jdk-17   # adapter le chemin
mvn spring-boot:run
```

---

## 🌐 URLs après démarrage

| URL | Description |
|-----|-------------|
| http://localhost:8082/swagger-ui.html | Swagger UI |
| http://localhost:8082/actuator/health | Health check |
| http://localhost:8082/api/routes/** | API du service |
| http://localhost:8761 | Eureka Dashboard |

---

## 📌 Endpoints MS3 (conformes au cahier des charges)

| Méthode | URL | Rôle |
|---------|-----|------|
| POST | `/api/routes/search` | Chercher un itinéraire (départ → arrivée), le scorer et le sauvegarder |
| GET | `/api/routes/safe?from=lat,lng&to=lat,lng` | Itinéraire le plus sûr (direct + 2 alternatives) |
| GET | `/api/routes/history` | Historique de l'utilisateur courant |
| POST | `/api/routes/favorites` | Ajouter un favori |

L'utilisateur est lu dans le token Keycloak (en-tête `Authorization: Bearer ...`), chacun ne voit que ses données. Le score de sécurité vient des zones à risque de MS5 (`riskzone-service`, `RiskZoneClient`) : 100 moins le score de la zone la plus dangereuse traversée. Les alternatives proposées par l'analyse sont notées de la même façon. Si MS5 ne répond pas, la recherche et l'analyse renvoient 503 : aucun score n'est inventé.

---

## 🔧 Prérequis

- **Java 17+** : https://adoptium.net/temurin/releases/?version=17
- **Maven 3.8+** : https://maven.apache.org/download.cgi
- **Eureka Server** doit tourner sur le port **8761**

## ❓ Problème JAVA_HOME

Lancer `setup-java.bat` pour diagnostiquer, puis :

```batch
set JAVA_HOME=C:\Program Files\Java\jdk-17
set PATH=%JAVA_HOME%\bin;%PATH%
mvn spring-boot:run
```
