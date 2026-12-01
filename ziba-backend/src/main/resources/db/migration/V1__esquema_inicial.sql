-- =============================================================================
-- Zibá Mujer — Esquema inicial
-- Compatible con PostgreSQL (producción) y H2 (dev/test).
-- Debe coincidir con las entidades JPA: Hibernate lo valida al arrancar.
-- =============================================================================

CREATE TABLE producto (
    id             UUID          NOT NULL PRIMARY KEY,
    code           INTEGER       NOT NULL,
    slug           VARCHAR(140)  NOT NULL,
    name           VARCHAR(120)  NOT NULL,
    category       VARCHAR(20)   NOT NULL,
    brand          VARCHAR(60),
    dimensions     VARCHAR(60),
    includes       VARCHAR(150),
    description    VARCHAR(600),
    regular_price  NUMERIC(8, 2),
    price          NUMERIC(8, 2) NOT NULL,
    promo_text     VARCHAR(60),
    is_new         BOOLEAN       NOT NULL,
    active         BOOLEAN       NOT NULL,
    live_pinned    BOOLEAN       NOT NULL,
    created_at     TIMESTAMP     NOT NULL,
    updated_at     TIMESTAMP     NOT NULL,
    CONSTRAINT uk_producto_code UNIQUE (code),
    CONSTRAINT uk_producto_slug UNIQUE (slug),
    CONSTRAINT chk_producto_price CHECK (price > 0)
);

-- Cada color de un producto tiene su propio stock
CREATE TABLE producto_color (
    id          UUID         NOT NULL PRIMARY KEY,
    producto_id UUID         NOT NULL,
    name        VARCHAR(40)  NOT NULL,
    hex         VARCHAR(7),
    stock       INTEGER      NOT NULL,
    sort_order  INTEGER      NOT NULL,
    CONSTRAINT fk_producto_color_producto FOREIGN KEY (producto_id) REFERENCES producto (id) ON DELETE CASCADE,
    CONSTRAINT chk_producto_color_stock CHECK (stock >= 0)
);
CREATE INDEX idx_producto_color_producto ON producto_color (producto_id);

CREATE TABLE producto_imagen (
    id          UUID         NOT NULL PRIMARY KEY,
    producto_id UUID         NOT NULL,
    url         VARCHAR(500) NOT NULL,
    sort_order  INTEGER      NOT NULL,
    CONSTRAINT fk_producto_imagen_producto FOREIGN KEY (producto_id) REFERENCES producto (id) ON DELETE CASCADE
);
CREATE INDEX idx_producto_imagen_producto ON producto_imagen (producto_id);

-- Fotos subidas desde el panel (se guardan en la base para no depender del disco del servidor)
CREATE TABLE media (
    id           UUID          NOT NULL PRIMARY KEY,
    content_type VARCHAR(50)   NOT NULL,
    size_bytes   INTEGER       NOT NULL,
    data         BYTEA         NOT NULL,
    created_at   TIMESTAMP     NOT NULL
);

CREATE TABLE orden (
    id               UUID          NOT NULL PRIMARY KEY,
    order_code       VARCHAR(20)   NOT NULL,
    status           VARCHAR(20)   NOT NULL,
    channel          VARCHAR(20)   NOT NULL,
    customer_name    VARCHAR(100)  NOT NULL,
    customer_phone   VARCHAR(9)    NOT NULL,
    tiktok_user      VARCHAR(40),
    delivery_method  VARCHAR(20)   NOT NULL,
    delivery_address VARCHAR(200),
    district         VARCHAR(80),
    notes            VARCHAR(300),
    total            NUMERIC(10, 2) NOT NULL,
    created_at       TIMESTAMP     NOT NULL,
    updated_at       TIMESTAMP     NOT NULL,
    CONSTRAINT uk_orden_order_code UNIQUE (order_code)
);
CREATE INDEX idx_orden_created_at ON orden (created_at);

-- La orden guarda una copia del nombre, color y precio: editar el producto no la altera
CREATE TABLE orden_item (
    id            UUID          NOT NULL PRIMARY KEY,
    orden_id      UUID          NOT NULL,
    producto_id   UUID,
    color_id      UUID,
    product_code  INTEGER       NOT NULL,
    product_name  VARCHAR(120)  NOT NULL,
    color_name    VARCHAR(40)   NOT NULL,
    image_url     VARCHAR(500),
    unit_price    NUMERIC(8, 2) NOT NULL,
    quantity      INTEGER       NOT NULL,
    CONSTRAINT fk_orden_item_orden FOREIGN KEY (orden_id) REFERENCES orden (id) ON DELETE CASCADE,
    CONSTRAINT fk_orden_item_producto FOREIGN KEY (producto_id) REFERENCES producto (id) ON DELETE SET NULL,
    CONSTRAINT fk_orden_item_color FOREIGN KEY (color_id) REFERENCES producto_color (id) ON DELETE SET NULL,
    CONSTRAINT chk_orden_item_quantity CHECK (quantity BETWEEN 1 AND 20)
);
CREATE INDEX idx_orden_item_orden ON orden_item (orden_id);

-- Estado del live de TikTok (una sola fila)
CREATE TABLE live_estado (
    id          INTEGER      NOT NULL PRIMARY KEY,
    active      BOOLEAN      NOT NULL,
    title       VARCHAR(120),
    tiktok_user VARCHAR(40)  NOT NULL,
    started_at  TIMESTAMP,
    updated_at  TIMESTAMP    NOT NULL
);
INSERT INTO live_estado (id, active, title, tiktok_user, started_at, updated_at)
VALUES (1, FALSE, NULL, 'zibamujer', NULL, CURRENT_TIMESTAMP);
