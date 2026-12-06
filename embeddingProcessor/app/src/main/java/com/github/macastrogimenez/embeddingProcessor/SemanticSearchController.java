package com.github.macastrogimenez.embeddingProcessor;

import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.server.ResponseStatusException;


@RestController 
public class SemanticSearchController {
    private static final List<String> DOCUMENT_TYPES = List.of("paper", "project", "course");
    
    private final EmbeddingService embeddingService;
    private final MilvusRepository milvusRepository;
    private final SemanticExpertRanking expertRanking;

    public SemanticSearchController(
        EmbeddingService embeddingService,
        MilvusRepository milvusRepository,
        SemanticExpertRanking expertRanking
    ) {
        this.embeddingService = embeddingService;
        this.milvusRepository = milvusRepository;
        this.expertRanking = expertRanking;
    }

    @GetMapping("/semanticSearchFiltered")
    public List<VectorSearchResult> semanticSearchFiltered(
        @RequestParam("query") String query,
        @RequestParam ("filter") String filter
    ) throws Exception {
        if (query.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Query cannot be blank");
        }

        int documentLimit = documentLimit(filter);
        List<Double> embedding = embeddingService.embed(query, false);
        return milvusRepository.searchFilter(embedding, documentLimit, filter);
    }

    @GetMapping({"/semanticSearch", "/semanticExpertSearch"})
    public SemanticExpertRanking.Response semanticExpertSearch(
        @RequestParam("query") String query,
        @RequestParam(value = "limit", defaultValue = "10") int limit
    ) throws Exception {
        if (query.isBlank() || limit < 1 || limit > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Query cannot be blank and limit must be between 1 and 100");
        }
        List<Double> embedding = embeddingService.embed(query, false);
        List<VectorSearchResult> hits = new ArrayList<>();
        for (String type : DOCUMENT_TYPES) {
            hits.addAll(milvusRepository.searchFilter(embedding, documentLimit(type), type));
        }
        return expertRanking.rank(query, hits, limit);
    }

    private static int documentLimit(String filter) {
        // KAN-117: 85th percentile of document counts per expert.
        return switch (filter) {
            case "course" -> 13;
            case "paper" -> 47;
            case "project" -> 5;
            default -> throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "The filter value must be either 'paper','project' or 'course'"
            );
        };

    }

    @GetMapping("/semanticDocumentSearch")
    public List<VectorSearchResult> semanticDocumentSearch(
        @RequestParam("query") String query,
        @RequestParam ("K") int k
    ) throws Exception {
            if (query.isBlank()){
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Query cannot be blank");
            }
            if (k<1 || k>100){
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"K needs to be between 1 and 100");
            }
            else try {
                List<Double> embedding = embeddingService.embed(query, false);
                List<VectorSearchResult> searchResults = milvusRepository.searchKNN(embedding, k);
                return searchResults;
            } catch (Exception e) {
                throw new Exception(e);
            }
    }
    
}
