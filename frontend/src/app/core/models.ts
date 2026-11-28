// Types des données échangées avec MS1 (user-service).
// Les champs "| null" peuvent être vides : MS1 crée un profil sans nom ni email à la 1re connexion.

export type Role = 'USER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'BLOCKED';
export type PreferredMode = 'MARCHE' | 'VELO' | 'VOITURE' | 'TRANSPORT';

export interface UserResponse {
  id: number;
  keycloakId: string;
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  city: string | null;
  avoidNight: boolean;
  preferredMode: PreferredMode | null;
  role: Role;
  status: UserStatus;
}

export interface HomeResponse {
  firstName: string | null;
  city: string | null;
  preferredMode: PreferredMode | null;
  avoidNight: boolean;
  role: Role;
  emergencyContactCount: number;
}

export interface ProfileUpdate {
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  city: string | null;
  avoidNight: boolean;
  preferredMode: PreferredMode | null;
}

export interface ContactResponse {
  id: number;
  name: string;
  phone: string;
  relation: string | null;
}

export interface ContactRequest {
  name: string;
  phone: string;
  relation: string | null;
}
