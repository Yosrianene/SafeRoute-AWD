# Lancer SafeRoute : tutoriel pas à pas (Windows)

Ce tutoriel lance tout le projet : les 7 microservices, la Gateway, Eureka et le front commun.
Comptez environ 5 minutes la première fois (téléchargements), 2 à 3 minutes ensuite.

## 1. Prérequis

| Outil | Pour quoi | Vérifier |
|---|---|---|
| JDK 17 | les microservices | le dossier du JDK contient `bin\java.exe` |
| Node.js 20.19 ou plus récent | le front Angular | `node -v` |
| Docker Desktop | RabbitMQ et MongoDB | `docker info` |
| XAMPP | MySQL (utilisateur `root`, sans mot de passe) | panneau XAMPP |

Maven n'est pas nécessaire : chaque commande utilise `mvnw.cmd`. Prévoir environ 6 Go de mémoire libre.

## 2. Démarrer l'infrastructure

1. Ouvrir **Docker Desktop** et attendre qu'il soit prêt.
2. Dans XAMPP, démarrer **MySQL** (les bases se créent toutes seules).
3. Ouvrir PowerShell **dans le dossier du projet** et coller ce bloc, en adaptant la première ligne :

```powershell
$env:JAVA_HOME = "C:\chemin\vers\jdk-17"
$env:JAVA_TOOL_OPTIONS = "-Xmx300m"
function Run($dir, $cmd) { Start-Process powershell -ArgumentList '-NoExit','-Command',"cd '$PWD\$dir'; $cmd" }

docker compose -f infra\rabbitmq\docker-compose.yml up -d
docker compose -f infra\mongodb\docker-compose.yml up -d
Run "infra\keycloak" "powershell -ExecutionPolicy Bypass -File start-keycloak.ps1"
Run "microservices\eureka-server" ".\mvnw.cmd spring-boot:run"
```

Attendre que ces deux pages s'ouvrent :

- Eureka : http://localhost:8761
- Keycloak : http://localhost:8180

## 3. Démarrer les microservices et le front

La première fois seulement, installer le front :

```powershell
cd frontend; npm.cmd install; cd ..
```

Puis, dans la **même fenêtre** PowerShell (chaque service s'ouvre dans sa propre fenêtre) :

```powershell
foreach ($s in "user-service","incident-service","route-service","riskzone-service","feedback-service","api-gateway") { Run "microservices\$s" ".\mvnw.cmd spring-boot:run" }
Run "microservices\sos-service" ".\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=team'"
Run "microservices\notification-service" "..\riskzone-service\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=team'"
Run "frontend" "npm.cmd start"
```

## 4. Vérifier

1. http://localhost:8761 affiche **8 services** : API-GATEWAY, USER-SERVICE, INCIDENT-SERVICE, ROUTE-SERVICE, SOS-SERVICE, RISKZONE-SERVICE, FEEDBACK-SERVICE et NOTIFICATION-SERVICE.
2. Attendre encore une minute, le temps que les services se découvrent.
3. Ouvrir **http://localhost:4200** et se connecter. En bas du menu, tous les services sont « En ligne ».

| Compte | Mot de passe | Rôle |
|---|---|---|
| `user1` | `user1` | citoyen |
| `admin1` | `admin1` | administrateur |

## 5. Essayer : de l'incident à la notification

Utiliser deux navigateurs (ou une fenêtre privée), un par compte.

1. `user1` : **Signaler un incident**, gravité 5, latitude `36.7990`, longitude `10.1090`, puis **Envoyer**.
2. `admin1` : **Modération**, puis **Valider**.
3. `user1` : **Zones à risque**, puis **Actualiser**. Une zone apparaît (score 25). Cliquer sur **Suivre**.
4. Signaler puis valider un deuxième incident au même endroit : le score passe à 50.
5. `user1` : **Notifications**. Le nouvel incident et le changement de niveau sont affichés.
6. `admin1` : supprimer les deux incidents dans **Modération**. La zone disparaît.

Une zone ne se modifie pas à la main : MS5 la calcule à partir des incidents validés.

## 6. Arrêter

Fermer les fenêtres des services, arrêter MySQL dans XAMPP, puis :

```powershell
docker stop rabbitmq mongodb
```

Les données sont conservées. Exception : les alertes SOS (MS4) sont en mémoire et repartent à zéro.

## 7. En cas de problème

| Problème | Solution |
|---|---|
| Erreur 503 juste après le démarrage | Attendre une minute : la Gateway découvre encore les services. |
| `release version 17 not supported` ou erreur Lombok | `JAVA_HOME` ne pointe pas vers un JDK 17. |
| `Port ... already in use` | Trouver le programme : `netstat -ano \| findstr :8087`, puis le fermer. |
| `Communications link failure` | MySQL n'est pas démarré dans XAMPP. |
| Un service reste « Indisponible » | Lire l'erreur dans sa fenêtre, puis relancer sa commande. |
| Le nom de conteneur `rabbitmq` ou `mongodb` est déjà pris | `docker start rabbitmq mongodb` |
| Le PC est lent | Fermer les autres applications. |

## Adresses utiles

| Page | Adresse |
|---|---|
| Application | http://localhost:4200 |
| Gateway | http://localhost:8888 |
| Eureka | http://localhost:8761 |
| Keycloak (console : `admin` / `admin`) | http://localhost:8180 |
| RabbitMQ (`guest` / `guest`) | http://localhost:15672 |
| Swagger MS5, zones à risque | http://localhost:8087/swagger-ui.html |
| Swagger MS7, notifications | http://localhost:8085/swagger-ui.html |
