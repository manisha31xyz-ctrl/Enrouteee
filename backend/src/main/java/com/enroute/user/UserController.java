package com.enroute.user;

import com.enroute.security.SecurityUtils;
import com.enroute.user.dto.AvatarResponse;
import com.enroute.user.dto.UpdateProfileRequest;
import com.enroute.user.dto.VehicleRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/users")
@Tag(name = "Users", description = "Profile and vehicle management for the authenticated user")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    @Operation(summary = "Get the authenticated user's profile")
    public UserDto me() {
        return userService.getProfile(SecurityUtils.requireUserId());
    }

    @PutMapping("/me")
    @Operation(summary = "Update the authenticated user's profile")
    public UserDto updateMe(@Valid @RequestBody UpdateProfileRequest request) {
        return userService.updateProfile(SecurityUtils.requireUserId(), request);
    }

    @PostMapping("/me/avatar")
    @Operation(summary = "Upload a profile avatar image")
    public AvatarResponse uploadAvatar(@RequestParam("file") MultipartFile file) {
        return new AvatarResponse(userService.uploadAvatar(SecurityUtils.requireUserId(), file));
    }

    @PutMapping("/me/vehicle")
    @PreAuthorize("hasAnyRole('DRIVER','BOTH')")
    @Operation(summary = "Create or update the authenticated driver's vehicle")
    public VehicleDto upsertVehicle(@Valid @RequestBody VehicleRequest request) {
        return userService.upsertVehicle(SecurityUtils.requireUserId(), request);
    }
}
