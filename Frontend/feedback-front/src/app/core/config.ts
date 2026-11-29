/** Adresses utilisées par le front : tout passe par l'API Gateway, la connexion par Keycloak. */
export const CONFIG = {
  gatewayUrl: 'http://localhost:8080',
  keycloakTokenUrl: 'http://localhost:8180/realms/saferoute/protocol/openid-connect/token',
  keycloakClientId: 'saferoute-front',
};
