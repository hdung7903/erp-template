package com.hdung7903.erp.modules.notification.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationPreferenceDto {
    /** User opted in to receive notifications by email. */
    private boolean emailEnabled;
    /** Server can send email (SMTP/APP_MAIL_ENABLED configured). */
    private boolean emailAvailable;
}
