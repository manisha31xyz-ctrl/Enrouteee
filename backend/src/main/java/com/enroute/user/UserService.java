package com.enroute.user;

import com.enroute.common.domain.Enums.UserRole;
import com.enroute.common.exception.ApiException;
import com.enroute.common.storage.StorageService;
import com.enroute.security.Roles;
import com.enroute.user.dto.UpdateProfileRequest;
import com.enroute.user.dto.VehicleRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.LinkedHashSet;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository users;
    private final VehicleRepository vehicles;
    private final StorageService storage;

    public UserService(UserRepository users, VehicleRepository vehicles, StorageService storage) {
        this.users = users;
        this.vehicles = vehicles;
        this.storage = storage;
    }

    @Transactional(readOnly = true)
    public UserDto getProfile(UUID userId) {
        User user = requireUser(userId);
        return UserDto.from(user, vehicles.findFirstByUserIdOrderByCreatedAtAsc(userId).orElse(null));
    }

    @Transactional
    public UserDto updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = requireUser(userId);
        if (request.fullName() != null && !request.fullName().isBlank()) {
            user.setFullName(request.fullName().trim());
        }
        if (request.phone() != null) {
            user.setPhone(request.phone());
        }
        if (request.bio() != null) {
            user.setBio(request.bio());
        }
        if (request.gender() != null) {
            user.setGender(request.gender().isBlank() ? null : request.gender().trim());
        }
        if (request.role() != null) {
            if (request.role() == UserRole.ADMIN) {
                throw ApiException.forbidden("The ADMIN role cannot be self-assigned");
            }
            user.setRole(request.role());
            user.setRoles(new LinkedHashSet<>(Roles.effective(request.role())));
        }
        users.save(user);
        return UserDto.from(user, vehicles.findFirstByUserIdOrderByCreatedAtAsc(userId).orElse(null));
    }

    @Transactional
    public String uploadAvatar(UUID userId, MultipartFile file) {
        User user = requireUser(userId);
        String url = storage.storeImage(file, "avatars");
        user.setAvatarUrl(url);
        users.save(user);
        return url;
    }

    @Transactional
    public VehicleDto upsertVehicle(UUID userId, VehicleRequest request) {
        requireUser(userId);
        Vehicle vehicle = vehicles.findFirstByUserIdOrderByCreatedAtAsc(userId).orElseGet(Vehicle::new);
        vehicle.setUserId(userId);
        vehicle.setMake(request.make().trim());
        vehicle.setModel(request.model().trim());
        vehicle.setYear(request.year());
        vehicle.setColor(request.color().trim());
        vehicle.setLicensePlate(request.licensePlate().trim().toUpperCase());
        vehicle.setSeats(request.seats());
        vehicle.setVehicleType(request.vehicleType());
        vehicles.save(vehicle);
        return VehicleDto.from(vehicle);
    }

    private User requireUser(UUID userId) {
        return users.findById(userId).orElseThrow(() -> ApiException.notFound("User not found"));
    }
}
