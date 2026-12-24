/** Keycloak (realm saferoute). Les appels au back passent par le proxy Angular (/api → Gateway 8888). */
export const KEYCLOAK = { url: 'http://localhost:8180', realm: 'saferoute', clientId: 'saferoute-frontend' };
export const APP_URL = 'http://localhost:4200';
