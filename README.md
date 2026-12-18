# Route Service - SafeRoute


## 🚀 Démarrage rapide

### Option 1 : Script automatique (recommandé)
Double-cliquer sur `run.bat`

### Option 2 : VS Code
1. Ouvrir VS Code dans ce dossier
2. Installer les extensions recommandées (popup automatique)
3. Aller dans **Spring Boot Dashboard** (icône dans la barre latérale)
4. Démarrer `eureka-server` puis `route-service`

### Option 3 : Terminal dans VS Code
```bash
# 1. Démarrer Eureka Server (port 8761)
cd infrastructure/eureka-server
mvn spring-boot:run

# 2. Démarrer Route Service (port 8082)
cd microservices/route-service
mvn spring-boot:run
```

---

## 🌐 URLs après démarrage

| URL | Description |
|-----|-------------|
| http://localhost:8082/swagger-ui.html | Swagger UI (MS3 Route Service) |
| http://localhost:8082/v3/api-docs | OpenAPI JSON |
| http://localhost:8082/actuator/health | Health check |
| http://localhost:8082/api/routes/itineraries | Itinéraires |
| http://localhost:8082/api/routes/favorites | Favoris |
| http://localhost:8082/api/routes/history | Historique |
| http://localhost:8082/api/routes/safe | Itinéraires sécurisés |
| http://localhost:8761 | Eureka Dashboard |

---

## 🔧 Prérequis

- **Java 17+** : https://adoptium.net/temurin/releases/?version=17
- **Maven 3.8+** : https://maven.apache.org/download.cgi
- **MySQL** sur le port **3306** (base `saferoute_routes`)
- **Eureka Server** doit tourner sur le port **8761**
