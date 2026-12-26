package com.saferoute.riskzoneservice.dto;

/** One point of the heatmap. weight is between 0 and 1 (1 = very dangerous and recent). */
public record HeatmapPoint(double lat, double lng, double weight) {
}
