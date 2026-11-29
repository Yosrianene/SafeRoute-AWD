# feedback-front – front Angular du MS6 Feedback

Pages : connexion Keycloak, tableau de bord, liste des avis (modifier / supprimer), donner un avis, statistiques d'une cible.
Toutes les requêtes passent par l'API Gateway : `http://localhost:8080/api/feedbacks` (réglage dans `src/app/core/config.ts`).

```powershell
npm install      # une seule fois
npm start        # http://localhost:4200
```
Comptes : `user1 / user1` (citoyen), `admin1 / admin1` (administrateur).
