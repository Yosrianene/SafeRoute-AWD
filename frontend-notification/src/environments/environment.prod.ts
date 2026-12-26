export const environment = {
  production: true,
  notificationApiUrl: 'http://localhost:8085/notifications',
  subscriptionsUrl:   'http://localhost:8085/subscriptions',
  eurekaUrl: 'http://localhost:8761/actuator/health',
  keycloak: {
    url:      'http://localhost:8080',
    realm:    'saferoute',
    clientId: 'notification-frontend'
  }
};
