-- ============================================================
--  V2__seed_sample_data.sql
--  Sample test data for SafeRoute MS3 (Route Service)
-- ============================================================

-- ── 1. Itineraries (Itinéraires de test en ville) ────────────
INSERT INTO itineraries (id, user_id, name, start_location, end_location, start_lat, start_lng, end_lat, end_lng, distance, duration, created_at, updated_at)
VALUES
(1, 101, 'Trajet Domicile - Travail', 'Avenue Habib Bourguiba, Tunis', 'Centre Urbain Nord, Tunis', 36.7992, 10.1802, 36.8437, 10.1975, 5.8, 15, NOW(), NOW()),
(2, 101, 'Trajet Université', 'Centre Urbain Nord, Tunis', 'Campus Manouba, Tunis', 36.8437, 10.1975, 36.8128, 10.0638, 14.2, 28, NOW(), NOW()),
(3, 102, 'Visite Centre Commercial', 'La Marsa, Tunis', 'Mall of Sousse, Sousse', 36.8782, 10.3247, 35.8256, 10.6369, 142.0, 115, NOW(), NOW()),
(4, 103, 'Balade Lac 2', 'Les Berges du Lac 1', 'Les Berges du Lac 2', 36.8335, 10.2312, 36.8489, 10.2644, 3.4, 8, NOW(), NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- ── 2. Favorites (Favoris pour l'utilisateur 101) ───────────
INSERT INTO favorites (id, user_id, itinerary_id, name, created_at)
VALUES
(1, 101, 1, 'Mon trajet quotidien sécurisé', NOW()),
(2, 101, 2, 'Route Université - Rapide', NOW())
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- ── 3. Route History (Historique des trajets récents) ────────
INSERT INTO route_history (id, user_id, itinerary_id, traveled_at, duration_minutes)
VALUES
(1, 101, 1, DATE_SUB(NOW(), INTERVAL 2 DAY), 17),
(2, 101, 1, DATE_SUB(NOW(), INTERVAL 1 DAY), 15),
(3, 101, 2, DATE_SUB(NOW(), INTERVAL 4 HOUR), 30),
(4, 102, 3, DATE_SUB(NOW(), INTERVAL 5 DAY), 120)
ON DUPLICATE KEY UPDATE duration_minutes=VALUES(duration_minutes);

-- ── 4. Safe Routes (Analyses de sécurité) ────────────────────
INSERT INTO safe_routes (id, itinerary_id, safety_score, risk_level, alternative_routes, analyzed_at)
VALUES
(1, 1, 92, 'LOW', '[{"name": "Route Principale Eclairée", "extraDistanceKm": 0.4, "riskLevel": "LOW"}, {"name": "Passage Avenue de la Liberté", "extraDistanceKm": 0.0, "riskLevel": "MEDIUM"}]', NOW()),
(2, 2, 75, 'MEDIUM', '[{"name": "Itinéraire via Autoroute X", "extraDistanceKm": 1.2, "riskLevel": "LOW"}]', NOW()),
(3, 4, 98, 'LOW', '[{"name": "Boulevard du Lac Direct", "extraDistanceKm": 0.0, "riskLevel": "LOW"}]', NOW())
ON DUPLICATE KEY UPDATE safety_score=VALUES(safety_score);
