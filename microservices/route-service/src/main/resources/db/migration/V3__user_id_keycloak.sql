-- L'utilisateur est identifie par son keycloakId (texte, sujet du token), plus par un numero.
ALTER TABLE itineraries   MODIFY user_id VARCHAR(64) NOT NULL;
ALTER TABLE favorites     MODIFY user_id VARCHAR(64) NOT NULL;
ALTER TABLE route_history MODIFY user_id VARCHAR(64) NOT NULL;
