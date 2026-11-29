package com.saferoute.feedback.controller;

import com.saferoute.feedback.config.SecurityConfig;
import com.saferoute.feedback.dto.*;
import com.saferoute.feedback.entity.TypeCible;
import com.saferoute.feedback.service.FeedbackService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;

@RestController
@RequestMapping("/api/feedbacks")
@RequiredArgsConstructor
@Tag(name = "Feedbacks", description = "Avis des citoyens sur un incident, un trajet ou une zone")
public class FeedbackController {

    private final FeedbackService service;

    @PostMapping
    @Operation(summary = "Donner un avis (201 + en-tête Location vers le nouvel avis)")
    public ResponseEntity<FeedbackDto> create(Authentication auth, @Valid @RequestBody FeedbackRequest req) {
        FeedbackDto created = FeedbackDto.from(service.create(auth.getName(), req));
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(created.id()).toUri();
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping
    @Operation(summary = "Lister (?typeCible=&cibleId=&page=&size=)")
    public Page<FeedbackDto> list(@RequestParam(required = false) TypeCible typeCible,
                                  @RequestParam(required = false) String cibleId, Pageable pageable) {
        return service.list(typeCible, cibleId, pageable).map(FeedbackDto::from);
    }

    @GetMapping("/stats")
    @Operation(summary = "Moyenne, nombre d'avis et répartition des notes d'une cible (?cibleId=, typeCible facultatif)")
    public StatsDto stats(@RequestParam String cibleId, @RequestParam(required = false) TypeCible typeCible) {
        return service.stats(typeCible, cibleId);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Détail d'un avis")
    public FeedbackDto get(@PathVariable Long id) {
        return FeedbackDto.from(service.get(id));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier son avis")
    public FeedbackDto update(Authentication auth, @PathVariable Long id, @Valid @RequestBody UpdateFeedbackRequest req) {
        return FeedbackDto.from(service.update(id, auth.getName(), req));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Supprimer (son avis, ou tous pour ADMIN)")
    public void delete(Authentication auth, @PathVariable Long id) {
        service.delete(id, auth.getName(), SecurityConfig.isAdmin(auth));
    }
}
