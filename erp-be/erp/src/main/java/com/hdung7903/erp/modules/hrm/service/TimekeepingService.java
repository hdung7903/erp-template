package com.hdung7903.erp.modules.hrm.service;

import com.hdung7903.erp.modules.hrm.dto.PunchTimeRequest;
import com.hdung7903.erp.modules.hrm.dto.TimekeepingDto;
import com.hdung7903.erp.modules.hrm.entity.Timekeeping;
import com.hdung7903.erp.modules.hrm.repository.TimekeepingRepository;
import com.hdung7903.erp.modules.setting.service.SystemConfigService;
import com.hdung7903.erp.modules.user.entity.User;
import com.hdung7903.erp.modules.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TimekeepingService {

    private final TimekeepingRepository timekeepingRepository;
    private final UserRepository userRepository;
    private final SystemConfigService systemConfigService;

    // Corporate office geofencing coordinates (e.g., Hanoi main building)
    private static final double OFFICE_LAT = 21.0278;
    private static final double OFFICE_LON = 105.8342;
    private static final double MAX_ALLOWED_DISTANCE_METERS = 100.0; // 100m geofence radius

    // Allowed company IP subnets / static IPs
    private static final Set<String> ALLOWED_OFFICE_IPS = new HashSet<>(Arrays.asList(
            "192.168.1.12", "127.0.0.1", "0:0:0:0:0:0:0:1", "172.16.8.54"
    ));

    @Transactional
    public TimekeepingDto punchTime(UUID userId, PunchTimeRequest request, String clientIp) {
        log.info("Processing timekeeping punch for user: {} from IP: {}", userId, clientIp);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy nhân viên"));

        // --- Core Algorithm: Geofencing IP & GPS Verification ---
        boolean ipValid = isOfficeIp(clientIp);
        boolean gpsValid = isWithinOfficeGeofence(request.getGpsCoordinates());

        if (!ipValid && !gpsValid) {
            throw new IllegalArgumentException("Không thể chấm công. Bạn đang ở ngoài văn phòng công ty " +
                    "(IP mạng không hợp lệ và tọa độ GPS nằm ngoài bán kính 100m cho phép).");
        }

        LocalDate today = LocalDate.now();
        LocalTime nowTime = LocalTime.now();

        // Fetch office shift bounds from system settings (fallback 08:30 - 17:30)
        SystemConfigService.WorkingHoursConfig wh = systemConfigService.getWorkingHours();
        LocalTime shiftStart = wh.getStartHour();
        LocalTime shiftEnd = wh.getEndHour();

        Optional<Timekeeping> existingLogOpt = timekeepingRepository.findByUserIdAndWorkDate(userId, today);
        Timekeeping timekeeping;

        if (existingLogOpt.isEmpty()) {
            // --- Action: Check-in ---
            String status = nowTime.isAfter(shiftStart) ? "LATE" : "NORMAL";
            log.info("Check-in triggered. Time: {}, Status: {}", nowTime, status);

            timekeeping = Timekeeping.builder()
                    .user(user)
                    .workDate(today)
                    .checkIn(LocalDateTime.now())
                    .ipAddress(clientIp)
                    .gpsCoordinates(request.getGpsCoordinates())
                    .status(status)
                    .build();
        } else {
            // --- Action: Check-out ---
            timekeeping = existingLogOpt.get();
            if (timekeeping.getCheckOut() != null) {
                throw new IllegalArgumentException("Hôm nay bạn đã thực hiện Check-out đầy đủ rồi.");
            }

            log.info("Check-out triggered. Time: {}", nowTime);
            timekeeping.setCheckOut(LocalDateTime.now());
            timekeeping.setGpsCoordinates(request.getGpsCoordinates());

            // If check-out is before standard shift end, it counts as LATE (early leave)
            if (nowTime.isBefore(shiftEnd)) {
                timekeeping.setStatus("LATE");
            }
        }

        Timekeeping saved = timekeepingRepository.save(timekeeping);
        return mapToTimekeepingDto(saved);
    }

    @Transactional(readOnly = true)
    public List<TimekeepingDto> getMyHistory(UUID userId, LocalDate startDate, LocalDate endDate) {
        LocalDate start = startDate != null ? startDate : LocalDate.now().withDayOfMonth(1);
        LocalDate end = endDate != null ? endDate : LocalDate.now();

        List<Timekeeping> logs = timekeepingRepository.findByUserIdAndWorkDateBetween(userId, start, end);
        return logs.stream()
                .sorted(Comparator.comparing(Timekeeping::getWorkDate).reversed())
                .map(this::mapToTimekeepingDto)
                .collect(Collectors.toList());
    }

    private boolean isOfficeIp(String clientIp) {
        if (clientIp == null) return false;

        // Admin-configured IP whitelist takes precedence when present
        List<String> configuredIps = systemConfigService.getAllowedIps();
        if (!configuredIps.isEmpty()) {
            for (String ip : configuredIps) {
                if (ip.endsWith(".*")) {
                    // simple subnet prefix match, e.g. "192.168.1.*"
                    String prefix = ip.substring(0, ip.length() - 1); // keep trailing dot
                    if (clientIp.startsWith(prefix)) return true;
                } else if (clientIp.equals(ip)) {
                    return true;
                }
            }
            // Always allow loopback so on-prem/local admin access is never locked out
            return "127.0.0.1".equals(clientIp) || "0:0:0:0:0:0:0:1".equals(clientIp);
        }

        // Fallback: built-in default office IPs / subnets
        if (ALLOWED_OFFICE_IPS.contains(clientIp)) return true;
        return clientIp.startsWith("192.168.1.") || clientIp.startsWith("172.16.8.");
    }

    private boolean isWithinOfficeGeofence(String clientGps) {
        if (clientGps == null || clientGps.trim().isEmpty()) return false;
        try {
            String[] parts = clientGps.split(",");
            if (parts.length != 2) return false;

            double clientLat = Double.parseDouble(parts[0].trim());
            double clientLon = Double.parseDouble(parts[1].trim());

            // --- Core Haversine Distance Formula ---
            double distance = calculateHaversineDistance(OFFICE_LAT, OFFICE_LON, clientLat, clientLon);
            log.info("Geofencing distance calculation: {} meters", distance);

            return distance <= MAX_ALLOWED_DISTANCE_METERS;
        } catch (Exception e) {
            log.error("Failed to parse client GPS coordinates: {}", clientGps, e);
            return false;
        }
    }

    private double calculateHaversineDistance(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371e3; // Radius of Earth in meters
        double phi1 = Math.toRadians(lat1);
        double phi2 = Math.toRadians(lat2);
        double deltaPhi = Math.toRadians(lat2 - lat1);
        double deltaLambda = Math.toRadians(lon2 - lon1);

        double a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
                Math.cos(phi1) * Math.cos(phi2) *
                        Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c; // In meters
    }

    private TimekeepingDto mapToTimekeepingDto(Timekeeping timekeeping) {
        return TimekeepingDto.builder()
                .id(timekeeping.getId())
                .userId(timekeeping.getUser().getId())
                .workDate(timekeeping.getWorkDate())
                .checkIn(timekeeping.getCheckIn())
                .checkOut(timekeeping.getCheckOut())
                .ipAddress(timekeeping.getIpAddress())
                .gpsCoordinates(timekeeping.getGpsCoordinates())
                .status(timekeeping.getStatus())
                .build();
    }
}
