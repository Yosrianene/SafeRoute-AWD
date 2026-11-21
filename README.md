# Route Service — SafeRoute API Gateway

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
| http://localhost:8080/swagger-ui.html | Swagger UI |
| http://localhost:8080/actuator/health | Health check |
| http://localhost:8080/actuator/gateway/routes | Routes actives |
| http://localhost:8080/api/users/** | → user-service |
| http://localhost:8080/api/incidents/** | → incident-service |
| http://localhost:8080/api/alerts/** | → alert-service |
| http://localhost:8761 | Eureka Dashboard |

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
