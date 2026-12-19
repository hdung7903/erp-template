package com.hdung7903.erp.modules.notification.controller;

import com.hdung7903.erp.modules.notification.dto.NotificationDto;
import com.hdung7903.erp.modules.notification.dto.NotificationPreferenceDto;
import com.hdung7903.erp.modules.notification.service.NotificationService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ResponseEntity<List<NotificationDto>> getNotifications(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        List<NotificationDto> list = notificationService.getNotifications(userDetails.getUser().getId());
        return ResponseEntity.ok(list);
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<NotificationDto> markAsRead(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        NotificationDto dto = notificationService.markAsRead(id, userDetails.getUser().getId());
        return ResponseEntity.ok(dto);
    }

    @PutMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        notificationService.markAllAsRead(userDetails.getUser().getId());
        return ResponseEntity.ok().build();
    }

    @GetMapping("/preferences")
    public ResponseEntity<NotificationPreferenceDto> getPreference(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(notificationService.getPreference(userDetails.getUser().getId()));
    }

    @PutMapping("/preferences")
    public ResponseEntity<NotificationPreferenceDto> updatePreference(
            @RequestBody NotificationPreferenceDto body,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(notificationService.updatePreference(
                userDetails.getUser().getId(), body.isEmailEnabled()));
    }
}
