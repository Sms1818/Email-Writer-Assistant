package com.email.writer.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.CrossOrigin;

import com.email.writer.EmailRequest;
import com.email.writer.service.EmailService;

import lombok.AllArgsConstructor;


@RestController
@RequestMapping("/email")
@CrossOrigin(origins = "*")

@AllArgsConstructor
public class EmailController {
    private final EmailService emailService;
    
    @PostMapping("/generate")
    public ResponseEntity<String> generateEmail(@RequestBody EmailRequest emailRequest) {
        String response=emailService.generateEmailReply(emailRequest);
        return ResponseEntity.ok(response);

    }
    
}
