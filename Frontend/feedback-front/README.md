# feedback-front – front Angular 21 du MS6 Feedback

Pages : tableau de bord, liste des avis (modifier / supprimer), donner un avis, statistiques d'une cible.
Connexion avec **keycloak-js** (client `saferoute-frontend`, realm `saferoute`).
Les appels `/api/...` passent par le proxy Angular (`proxy.conf.json`) vers l'API Gateway `http://localhost:8888`.

```powershell
npm install      # une seule fois
npm start        # http://localhost:4200
```
