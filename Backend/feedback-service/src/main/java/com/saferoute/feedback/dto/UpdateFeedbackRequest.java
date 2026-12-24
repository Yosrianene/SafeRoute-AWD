package com.saferoute.feedback.dto;

import jakarta.validation.constraints.*;

public record UpdateFeedbackRequest(@NotNull @Min(1) @Max(5) Integer note, @Size(max = 500) String commentaire) {
}
