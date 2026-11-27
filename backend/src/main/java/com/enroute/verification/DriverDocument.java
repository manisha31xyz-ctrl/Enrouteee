package com.enroute.verification;

import com.enroute.common.persistence.CreatedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Entity
@Table(name = "driver_documents")
@Getter
@Setter
public class DriverDocument extends CreatedEntity {

    @Column(name = "driver_id", nullable = false)
    private UUID driverId;

    @Column(name = "doc_type", nullable = false, length = 40)
    private String docType;

    @Column(name = "storage_key", nullable = false, length = 500)
    private String storageKey;

    @Column(name = "content_type", nullable = false, length = 80)
    private String contentType;
}
