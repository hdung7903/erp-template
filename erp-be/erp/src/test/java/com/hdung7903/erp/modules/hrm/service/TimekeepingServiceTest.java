package com.hdung7903.erp.modules.hrm.service;

import com.hdung7903.erp.modules.hrm.dto.PunchTimeRequest;
import com.hdung7903.erp.modules.hrm.dto.TimekeepingDto;
import com.hdung7903.erp.modules.hrm.entity.Timekeeping;
import com.hdung7903.erp.modules.hrm.repository.TimekeepingRepository;
import com.hdung7903.erp.modules.setting.service.SystemConfigService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class TimekeepingServiceTest {

    static final String OFFICE_GPS = "21.0278,105.8342";

    @Mock TimekeepingRepository repo;
    @Mock UserRepository userRepository;
    @Mock SystemConfigService config;
    @InjectMocks TimekeepingService service;

    User user;

    @BeforeEach
    void setUp() {
        user = User.builder().id(UUID.randomUUID()).fullName("An").build();
        when(userRepository.findById(user.getId())).thenReturn(Optional.of(user));
        when(config.getAllowedIps()).thenReturn(List.of());
        when(repo.save(any(Timekeeping.class))).thenAnswer(i -> i.getArgument(0));
        shift(LocalTime.MAX, LocalTime.MIN);
    }

    private void shift(LocalTime start, LocalTime end) {
        when(config.getWorkingHours()).thenReturn(
                new SystemConfigService.WorkingHoursConfig(start, end, LocalTime.NOON, LocalTime.NOON.plusHours(1)));
    }

    private PunchTimeRequest gps(String g) {
        return PunchTimeRequest.builder().gpsCoordinates(g).build();
    }

    @Test
    void unknownUser() {
        assertThrows(NoSuchElementException.class, () -> service.punchTime(UUID.randomUUID(), gps(null), "127.0.0.1"));
    }

    @Test
    void outsideOfficeByIpAndGpsRejected() {
        assertThrows(IllegalArgumentException.class, () -> service.punchTime(user.getId(), gps(null), "8.8.8.8"));
        assertThrows(IllegalArgumentException.class, () -> service.punchTime(user.getId(), gps("0,0"), null));
        assertThrows(IllegalArgumentException.class, () -> service.punchTime(user.getId(), gps("abc,def"), "8.8.8.8"));
        assertThrows(IllegalArgumentException.class, () -> service.punchTime(user.getId(), gps("1,2,3"), "8.8.8.8"));
        assertThrows(IllegalArgumentException.class, () -> service.punchTime(user.getId(), gps("  "), "8.8.8.8"));
    }

    @Test
    void checkInFromDefaultOfficeSubnetIsNormalBeforeShiftStart() {
        TimekeepingDto dto = service.punchTime(user.getId(), gps(null), "192.168.1.77");
        assertEquals("NORMAL", dto.getStatus());
        assertEquals("192.168.1.77", dto.getIpAddress());
        assertNotNull(dto.getCheckIn());
        assertNull(dto.getCheckOut());
    }

    @Test
    void checkInAfterShiftStartIsLate() {
        shift(LocalTime.MIN, LocalTime.MIN);
        assertEquals("LATE", service.punchTime(user.getId(), gps(null), "172.16.8.200").getStatus());
    }

    @Test
    void gpsInsideGeofenceAllowsPunchFromUnknownIp() {
        assertEquals("NORMAL", service.punchTime(user.getId(), gps(OFFICE_GPS), "8.8.8.8").getStatus());
    }

    @Test
    void configuredWhitelistOverridesDefaultsButLoopbackStaysAllowed() {
        when(config.getAllowedIps()).thenReturn(List.of("10.1.2.*", "203.0.113.5"));
        assertNotNull(service.punchTime(user.getId(), gps(null), "10.1.2.9"));
        assertNotNull(service.punchTime(user.getId(), gps(null), "203.0.113.5"));
        assertNotNull(service.punchTime(user.getId(), gps(null), "127.0.0.1"));
        assertNotNull(service.punchTime(user.getId(), gps(null), "0:0:0:0:0:0:0:1"));
        // default office subnet is no longer valid once an admin list exists
        assertThrows(IllegalArgumentException.class, () -> service.punchTime(user.getId(), gps(null), "192.168.1.12"));
    }

    @Test
    void checkOutBeforeShiftEndMarksLateAndSecondCheckOutRejected() {
        shift(LocalTime.MAX, LocalTime.MAX);
        Timekeeping open = Timekeeping.builder().user(user).workDate(LocalDate.now())
                .checkIn(LocalDateTime.now().minusHours(1)).status("NORMAL").build();
        when(repo.findByUserIdAndWorkDate(eq(user.getId()), any())).thenReturn(Optional.of(open));

        TimekeepingDto dto = service.punchTime(user.getId(), gps(null), "127.0.0.1");
        assertEquals("LATE", dto.getStatus());
        assertNotNull(dto.getCheckOut());

        assertThrows(IllegalArgumentException.class, () -> service.punchTime(user.getId(), gps(null), "127.0.0.1"));
    }

    @Test
    void checkOutAfterShiftEndKeepsStatus() {
        Timekeeping open = Timekeeping.builder().user(user).workDate(LocalDate.now())
                .checkIn(LocalDateTime.now().minusHours(1)).status("NORMAL").build();
        when(repo.findByUserIdAndWorkDate(eq(user.getId()), any())).thenReturn(Optional.of(open));
        assertEquals("NORMAL", service.punchTime(user.getId(), gps(null), "127.0.0.1").getStatus());
    }

    @Test
    void historyDefaultsToCurrentMonthAndSortsNewestFirst() {
        Timekeeping a = Timekeeping.builder().user(user).workDate(LocalDate.of(2026, 3, 1)).status("NORMAL").build();
        Timekeeping b = Timekeeping.builder().user(user).workDate(LocalDate.of(2026, 3, 5)).status("LATE").build();
        when(repo.findByUserIdAndWorkDateBetween(eq(user.getId()), any(), any())).thenReturn(List.of(a, b));

        List<TimekeepingDto> out = service.getMyHistory(user.getId(), null, null);
        assertEquals(LocalDate.of(2026, 3, 5), out.get(0).getWorkDate());
        verify(repo).findByUserIdAndWorkDateBetween(user.getId(), LocalDate.now().withDayOfMonth(1), LocalDate.now());
    }
}
