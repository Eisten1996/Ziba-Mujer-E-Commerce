package com.ziba.model;

import io.quarkus.hibernate.orm.panache.PanacheEntityBase;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

/** Estado del live de TikTok. Hay una única fila (id = 1). */
@Entity
@Table(name = "live_estado")
public class LiveEstado extends PanacheEntityBase {

    public static final int SINGLETON_ID = 1;

    @Id
    public Integer id;

    @Column(nullable = false)
    public boolean active;

    @Column(length = 120)
    public String title;

    @Column(name = "tiktok_user", nullable = false, length = 40)
    public String tiktokUser;

    @Column(name = "started_at")
    public LocalDateTime startedAt;

    @Column(name = "updated_at", nullable = false)
    public LocalDateTime updatedAt;

    public static LiveEstado current() {
        return findById(SINGLETON_ID);
    }
}
