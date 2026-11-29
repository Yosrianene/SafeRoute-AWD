package com.saferoute.feedback.dto;

import com.saferoute.feedback.entity.TypeCible;

import java.util.Map;

/** repartition : note (1 à 5) -> nombre d'avis ; typeCible = null si non précisé */
public record StatsDto(TypeCible typeCible, String cibleId, double moyenne, long nombre, Map<Integer, Long> repartition) {
}
