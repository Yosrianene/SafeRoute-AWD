# SafeRoute — Eureka Server & Dashboard

Serveur de découverte de services **Eureka** autonome pour l'architecture microservices **SafeRoute**, accompagné de son propre dashboard **Angular 17**.

## Architecture

- **Backend** : Spring Boot 3.2.5 + Spring Cloud Netflix Eureka Server — Port `8761`
- **Frontend** : Angular 17 (Standalone) — Port `4202`

## Démarrage

### Backend (port 8761)
```powershell
cd "c:\Users\yosri\Desktop\notification service\eureka-server"
mvn spring-boot:run
```
Interface Eureka native : http://localhost:8761

### Frontend Dashboard (port 4202)
```powershell
cd "c:\Users\yosri\Desktop\notification service\eureka-server\frontend"
npm install
npx ng serve --port 4202
```
Dashboard Angular : http://localhost:4202
