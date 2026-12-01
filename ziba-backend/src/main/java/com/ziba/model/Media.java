package com.ziba.model;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.UUID;

/** Foto subida desde el panel, guardada en la base de datos. */
@Entity
@Table(name = "media")
public class Media extends PanacheEntityBase {

    @Id
    public UUID id;

    @Column(name = "content_type", nullable = false, length = 50)
    public String contentType;

    @Column(name = "size_bytes", nullable = false)
    public int sizeBytes;

    @JdbcTypeCode(SqlTypes.VARBINARY)
    @Column(nullable = false)
    public byte[] data;

    @Column(name = "created_at", nullable = false)
    public LocalDateTime createdAt;
}
