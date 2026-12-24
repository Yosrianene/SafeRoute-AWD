export const environment = {
  production: false,
  // MS7 — Notification Service (direct ou via gateway)
  notificationApiUrl: 'http://localhost:8085/notifications',
  subscriptionsUrl:   'http://localhost:8085/subscriptions',
  // Eureka health
  eurekaUrl: 'http://localhost:8761/actuator/health',
  // Keycloak
  keycloak: {
    url:      'http://localhost:8080',
    realm:    'saferoute',
    clientId: 'notification-frontend'
  }
};
