package com.enroute.common.storage;

import com.enroute.common.exception.ApiException;
import com.enroute.config.AppProperties;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * Local filesystem storage for user-uploaded assets (avatars, driver documents).
 * Files are written under {@code enroute.storage.root} and exposed publicly
 * through the {@code /uploads/**} resource handler.
 */
@Service
public class StorageService {

    private static final Set<String> ALLOWED_IMAGE_TYPES = Set.of("image/png", "image/jpeg", "image/jpg", "image/webp");
    private static final Set<String> ALLOWED_DOCUMENT_TYPES = Set.of(
            "image/png", "image/jpeg", "image/jpg", "image/webp", "application/pdf");
    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final long MAX_DOCUMENT_BYTES = 10L * 1024 * 1024;

    private final AppProperties properties;

    public StorageService(AppProperties properties) {
        this.properties = properties;
    }

    /** Stores an uploaded image and returns its publicly reachable absolute URL. */
    public String storeImage(MultipartFile file, String subdirectory) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("No file was uploaded");
        }
        if (file.getSize() > MAX_BYTES) {
            throw ApiException.badRequest("File exceeds the 5 MB upload limit");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_IMAGE_TYPES.contains(contentType.toLowerCase(Locale.ROOT))) {
            throw ApiException.badRequest("Only PNG, JPEG or WEBP images are allowed");
        }
        String extension = extensionFor(contentType, file.getOriginalFilename());
        String filename = UUID.randomUUID() + extension;
        try {
            Path dir = root().resolve(subdirectory).normalize();
            Files.createDirectories(dir);
            Path target = dir.resolve(filename).normalize();
            if (!target.startsWith(root())) {
                throw ApiException.badRequest("Invalid upload path");
            }
            file.transferTo(target.toAbsolutePath());
        } catch (IOException e) {
            throw new UncheckedIOException("Failed to store uploaded file", e);
        }
        return publicUrl(subdirectory, filename);
    }

    /**
     * Stores a driver verification document (image or PDF) and returns the storage key
     * the caller should persist. Documents are NOT exposed through the public
     * {@code /uploads/**} handler by design — only trusted code may resolve them.
     */
    public String storeDocument(MultipartFile file, String subdirectory) {
        if (file == null || file.isEmpty()) {
            throw ApiException.badRequest("No file was uploaded");
        }
        if (file.getSize() > MAX_DOCUMENT_BYTES) {
            throw ApiException.badRequest("File exceeds the 10 MB upload limit");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_DOCUMENT_TYPES.contains(contentType.toLowerCase(Locale.ROOT))) {
            throw ApiException.badRequest("Only PNG, JPEG, WEBP or PDF documents are allowed");
        }
        String filename = "docs/" + subdirectory + "/" + UUID.randomUUID() + extensionForDocument(contentType, file.getOriginalFilename());
        try {
            Path target = root().resolve(filename).normalize();
            if (!target.startsWith(root())) {
                throw ApiException.badRequest("Invalid upload path");
            }
            Files.createDirectories(target.getParent());
            file.transferTo(target.toAbsolutePath());
        } catch (IOException e) {
            throw new UncheckedIOException("Failed to store uploaded document", e);
        }
        return filename;
    }

    public String publicUrl(String subdirectory, String filename) {
        String base = properties.getPublicBaseUrl();
        if (base.endsWith("/")) {
            base = base.substring(0, base.length() - 1);
        }
        return base + "/uploads/" + subdirectory + "/" + filename;
    }

    public Path root() {
        return Paths.get(properties.getStorage().getRoot()).toAbsolutePath().normalize();
    }

    private String extensionFor(String contentType, String originalName) {
        if (originalName != null) {
            int dot = originalName.lastIndexOf('.');
            if (dot >= 0 && dot < originalName.length() - 1) {
                String ext = originalName.substring(dot).toLowerCase(Locale.ROOT);
                if (ext.matches("\\.(png|jpe?g|webp)")) {
                    return ext;
                }
            }
        }
        return switch (contentType.toLowerCase(Locale.ROOT)) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
    }

    private String extensionForDocument(String contentType, String originalName) {
        if ("application/pdf".equalsIgnoreCase(contentType)) {
            return ".pdf";
        }
        return extensionFor(contentType, originalName);
    }
}
