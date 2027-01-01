package com.hdung7903.erp.modules.project.controller;

import com.hdung7903.erp.modules.project.dto.UpdateWipLimitsRequest;
import com.hdung7903.erp.modules.project.service.BoardWipLimitService;
import com.hdung7903.erp.shared.security.CustomUserDetails;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

class BoardWipLimitControllerTest {

    private final BoardWipLimitService service = mock(BoardWipLimitService.class);
    private final BoardWipLimitController controller = new BoardWipLimitController(service);

    @Test
    void delegatesAndPropagatesDenial() {
        UUID id = UUID.randomUUID();
        CustomUserDetails user = mock(CustomUserDetails.class);
        UpdateWipLimitsRequest r = new UpdateWipLimitsRequest(List.of());
        controller.getWipLimits(id, user);
        verify(service).get(id, user);
        when(service.replace(id, r, user)).thenThrow(new AccessDeniedException("no"));
        assertThatThrownBy(() -> controller.updateWipLimits(id, r, user)).isInstanceOf(AccessDeniedException.class);
    }
}
