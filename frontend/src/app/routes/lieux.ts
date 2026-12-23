import { Lieu } from './route.model';

// Lieux connus de Tunisie (liste de Yosri, MS3), proposés dans les champs Départ et Arrivée.
export const LIEUX: Lieu[] = [
  { nom: 'Eagle Soccer Club, Cebalat Ben Ammar, Ariana', lat: 36.8925, lng: 10.158 },
  { nom: 'Avenue Habib Bourguiba, Tunis Centre', lat: 36.8008, lng: 10.18 },
  {
    nom: 'ESPRIT École Supérieure Privée d’Ingénierie, El Ghazala, Ariana',
    lat: 36.8985,
    lng: 10.1897,
  },
  {
    nom: 'INSAT - Institut National des Sciences Appliquées, Centre Urbain Nord',
    lat: 36.8437,
    lng: 10.1963,
  },
  { nom: 'Stade Olympique Hammadi Agrebi de Radès', lat: 36.745, lng: 10.274 },
  { nom: 'Tunisia Mall, Les Berges du Lac 2, Tunis', lat: 36.8524, lng: 10.2801 },
  { nom: 'Azur City, Rades / Ben Arous', lat: 36.732, lng: 10.254 },
  { nom: 'Géant Tunis City (RN8), Ariana Nord', lat: 36.902, lng: 10.151 },
  { nom: 'Campus Universitaire El Manar (FST, ENIT), Tunis', lat: 36.8328, lng: 10.1472 },
  { nom: 'Avenue Fethi Zouhir, Cebalat / Ariana', lat: 36.885, lng: 10.162 },
  { nom: 'Route De Bizerte (RN8), Ariana', lat: 36.872, lng: 10.171 },
  { nom: 'Cité Ennasr 2 (Avenue Hédi Nouira), Ariana', lat: 36.852, lng: 10.165 },
  { nom: 'Menzah 6, Menzah, Ariana', lat: 36.845, lng: 10.175 },
  { nom: 'Les Berges du Lac 1 & 2, Tunis', lat: 36.8489, lng: 10.2644 },
  { nom: 'La Marsa (Corniche & Plage), Tunis', lat: 36.8782, lng: 10.3247 },
  { nom: 'Sidi Bou Saïd, Banlieue Nord, Tunis', lat: 36.87, lng: 10.3414 },
  { nom: 'Carthage (Amphithéâtre & Musée), Tunis', lat: 36.853, lng: 10.323 },
  { nom: 'Aéroport International de Tunis-Carthage', lat: 36.851, lng: 10.2272 },
  { nom: 'Bab Saadoun, Tunis', lat: 36.808, lng: 10.158 },
  { nom: 'Bab Alioua / Gare de Tunis, Tunis', lat: 36.79, lng: 10.18 },
  { nom: 'Médina de Tunis (Place de la Kasbah)', lat: 36.799, lng: 10.17 },
  { nom: 'Ben Arous Centre, Ben Arous', lat: 36.7533, lng: 10.2222 },
  { nom: 'Rades (Stade Olympique), Ben Arous', lat: 36.745, lng: 10.274 },
  { nom: 'Mégrine, Ben Arous', lat: 36.768, lng: 10.237 },
  { nom: 'Hammam Lif, Ben Arous', lat: 36.73, lng: 10.34 },
  { nom: 'Manouba Centre (Campus Manouba), Manouba', lat: 36.8089, lng: 10.0972 },
  { nom: 'Denden, Manouba', lat: 36.805, lng: 10.115 },
  { nom: 'Bizerte Centre (Vieux Port & Pont Mobile), Bizerte', lat: 37.2746, lng: 9.8739 },
  { nom: 'Menzel Bourguiba, Bizerte', lat: 37.1536, lng: 9.7858 },
  { nom: 'Nabeul Centre (Cité des Potiers), Nabeul', lat: 36.4561, lng: 10.7376 },
  { nom: 'Hammamet (Yasmine Hammamet & Médina), Nabeul', lat: 36.4, lng: 10.6167 },
  { nom: 'Kélibia (Fort de Kélibia), Nabeul', lat: 36.8475, lng: 11.0939 },
  { nom: 'Béja Centre, Béja', lat: 36.7256, lng: 9.1817 },
  { nom: 'Tabarka (Aiguilles & Port), Jendouba', lat: 36.9544, lng: 8.7581 },
  { nom: 'Jendouba Centre, Jendouba', lat: 36.5011, lng: 8.7803 },
  { nom: 'Aïn Draham, Jendouba', lat: 36.7781, lng: 8.6878 },
  { nom: 'Le Kef Centre (La Kasbah), Le Kef', lat: 36.1742, lng: 8.7047 },
  { nom: 'Zaghouan Centre (Temple des Eaux), Zaghouan', lat: 36.4028, lng: 10.1428 },
  { nom: 'Siliana Centre, Siliana', lat: 36.0847, lng: 9.3708 },
  { nom: 'Hammam Sousse (Code Postal 4021), Sousse', lat: 35.892, lng: 10.598 },
  { nom: 'Mall of Sousse, Kalâa Kebira, Sousse', lat: 35.875, lng: 10.562 },
  { nom: 'Sousse Centre (Boujaafar & Médina), Sousse', lat: 35.8256, lng: 10.6369 },
  { nom: 'Port El Kantaoui, Sousse', lat: 35.8928, lng: 10.5986 },
  { nom: 'Monastir (Ribat & Marina), Monastir', lat: 35.7772, lng: 10.8262 },
  { nom: 'Mahdia (Skifa El Kahla & Corniche), Mahdia', lat: 35.5047, lng: 11.0622 },
  { nom: 'Kairouan Centre (Grande Mosquée Okba), Kairouan', lat: 35.6781, lng: 10.0963 },
  { nom: 'Sfax Centre (Bab Diwan & Port), Sfax', lat: 34.7406, lng: 10.7603 },
  { nom: 'Sidi Bouzid Centre, Sidi Bouzid', lat: 35.0382, lng: 9.4849 },
  { nom: 'Kasserine (Mont Chaambi), Kasserine', lat: 35.1676, lng: 8.8365 },
  { nom: 'Gabès Centre (Oasis Maritime), Gabès', lat: 33.8815, lng: 10.0982 },
  { nom: 'Djerba (Houmt Souk & Midoun), Médenine', lat: 33.875, lng: 10.8575 },
  { nom: 'Médenine Centre, Médenine', lat: 33.3549, lng: 10.5055 },
  { nom: 'Zarzis (Plages & Oassis), Médenine', lat: 33.5042, lng: 11.1122 },
  { nom: 'Tataouine Centre (Ksar Ouled Soltane), Tataouine', lat: 32.9297, lng: 10.4518 },
  { nom: 'Gafsa Centre (Piscines Romaines), Gafsa', lat: 34.425, lng: 8.7842 },
  { nom: 'Tozeur (Palmeraie & Chott El Djerid), Tozeur', lat: 33.9197, lng: 8.1335 },
  { nom: 'Kébili (Douz - Porte du Désert), Kébili', lat: 33.705, lng: 8.969 },
];

/** Texte sans accents ni majuscules, pour comparer ce que l'utilisateur tape. */
export function normaliser(texte: string): string {
  return texte
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function chercherLieux(texte: string): Lieu[] {
  const mots = normaliser(texte).split(/\s+/);
  return LIEUX.filter((l) => mots.every((mot) => normaliser(l.nom).includes(mot))).slice(0, 5);
}
