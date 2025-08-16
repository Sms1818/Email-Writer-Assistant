package com.email.writer.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import com.email.writer.EmailRequest;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;


@Service
public class EmailService {
    private final WebClient webClient;
    private final String apiKey;

    public EmailService(WebClient.Builder webClientBuilder,@Value("${gemini.api.url}") String baseUrl,@Value("${gemini.api.key}") String geminiApiKey) {
        this.apiKey = geminiApiKey;
        this.webClient = webClientBuilder.baseUrl(baseUrl).build();
    }

    public String generateEmailReply(EmailRequest emailRequest) {
        //Build prompt
        String prompt=buildPrompt(emailRequest);
        // Prepare raw JSON body
        String rawJSONBody=String.format("""
            {
                "contents": [
                  {
                    "parts": [
                      {
                        "text": "%s"
                      }
                    ]
                  }
                ]
              }
                """, prompt);
        //Send request

        String response=webClient.post().uri(uriBuilder->uriBuilder.path("/v1beta/models/gemini-2.0-flash:generateContent").build())
        .header("X-goog-api-key", apiKey)
        .header("Content-Type", "application/json")
        .bodyValue(rawJSONBody)
        .retrieve()
        .bodyToMono(String.class)
        .block();

        //Extract response
        return extractResponseContent(response);
    }

    private String buildPrompt(EmailRequest emailRequest) {
      String tone = (emailRequest.getTone() != null && !emailRequest.getTone().isBlank())
          ? emailRequest.getTone().trim()
          : "professional";
  
      return String.format(
          "You are an expert email writer. Write a clear, concise, and well-structured reply in a %s tone. " +
          "Base your reply on the original email below, addressing all key points and maintaining proper formatting.\n\n" +
          "Original Email:\n%s",
          tone,
          emailRequest.getEmailContent()
      );
  }
  

    private String extractResponseContent(String response) {
        
        try {
            ObjectMapper objectMapper = new ObjectMapper();
            JsonNode root=objectMapper.readTree(response);
            return root.path("candidates").get(0).path("content").path("parts").get(0).path("text").asText();
        } catch (JsonProcessingException e) {
            e.printStackTrace();
            return "Error processing response";
        }
    }
    
}
