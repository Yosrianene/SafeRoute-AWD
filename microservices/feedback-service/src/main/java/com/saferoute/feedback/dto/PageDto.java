package com.saferoute.feedback.dto;

import org.springframework.data.domain.Page;

import java.util.List;

/**
 * Page de résultats au format { content, page: { size, number, totalElements, totalPages } }.
 * Format stable pour le front, au lieu de la sérialisation complète de PageImpl.
 */
public record PageDto<T>(List<T> content, PageInfo page) {

    public record PageInfo(int size, int number, long totalElements, int totalPages) {
    }

    public static <T> PageDto<T> from(Page<T> p) {
        return new PageDto<>(p.getContent(), new PageInfo(p.getSize(), p.getNumber(), p.getTotalElements(), p.getTotalPages()));
    }
}
