package com.saferoute.riskzoneservice.controller;

import com.saferoute.riskzoneservice.dto.HeatmapPoint;
import com.saferoute.riskzoneservice.dto.RecomputeResponse;
import com.saferoute.riskzoneservice.dto.RiskZoneResponse;
import com.saferoute.riskzoneservice.dto.ScoreResponse;
import com.saferoute.riskzoneservice.entity.RiskLevel;
import com.saferoute.riskzoneservice.service.RiskZoneService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import javax.validation.constraints.DecimalMax;
import javax.validation.constraints.DecimalMin;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * REST API of MS5. Through the gateway: http://localhost:8888/api/risk-zones/...
 * Every endpoint needs a valid JWT (SecurityConfig). recompute also needs the ADMIN role.
 */
@RestController
@Validated
@RequestMapping("/api/risk-zones")
@Tag(name = "Risk zones", description = "MS5 - risk zones computed from validated incidents")
public class RiskZoneController {

    private final RiskZoneService service;

    public RiskZoneController(RiskZoneService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "List all risk zones (optional filter ?level=FAIBLE|MOYEN|ELEVE)")
    public List<RiskZoneResponse> findAll(@RequestParam(required = false) RiskLevel level) {
        return service.findAll(level);
    }

    @GetMapping("/score")
    @Operation(summary = "Risk score of a GPS point (used by MS3 Route Service)")
    public ScoreResponse score(
            @RequestParam @DecimalMin(value = "-90", message = "lat must be >= -90")
            @DecimalMax(value = "90", message = "lat must be <= 90") double lat,
            @RequestParam @DecimalMin(value = "-180", message = "lng must be >= -180")
            @DecimalMax(value = "180", message = "lng must be <= 180") double lng) {
        return service.scoreAt(lat, lng);
    }

    @GetMapping("/heatmap")
    @Operation(summary = "Heatmap data: list of {lat, lng, weight 0..1}")
    public List<HeatmapPoint> heatmap() {
        return service.heatmap();
    }

    @GetMapping("/{id}")
    @Operation(summary = "One risk zone by id")
    public RiskZoneResponse findById(@PathVariable String id) {
        return service.findById(id);
    }

    @PostMapping("/recompute")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "ADMIN: sync with MS2 if reachable, then recompute all zones")
    public RecomputeResponse recompute(@AuthenticationPrincipal Jwt jwt) {
        String adminId = jwt.getSubject();   // group rule: userId = jwt.getSubject()
        return service.recompute(jwt.getTokenValue(), adminId);
    }
}
