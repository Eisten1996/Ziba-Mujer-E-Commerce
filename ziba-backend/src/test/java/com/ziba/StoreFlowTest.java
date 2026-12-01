package com.ziba;

import io.quarkus.test.junit.QuarkusTest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.equalTo;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.matchesPattern;
import static org.hamcrest.Matchers.not;

/** Flujos principales: catálogo, pedidos con stock, estados, panel y live. */
@QuarkusTest
class StoreFlowTest {

    private static final String ADMIN = "admin";
    private static final String PASS = "ziba123";

    private Map<String, Object> product(String slug) {
        return given().get("/api/products/" + slug).then().statusCode(200).extract().jsonPath().getMap("");
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> firstColor(Map<String, Object> product) {
        return ((List<Map<String, Object>>) product.get("colors")).get(0);
    }

    private Map<String, Object> order(Object productId, Object colorId, int qty) {
        return Map.of(
                "customerName", "Ana Torres",
                "customerPhone", "987654321",
                "tiktokUser", "@anita",
                "deliveryMethod", "DELIVERY_LIMA",
                "deliveryAddress", "Av. Arequipa 123",
                "district", "Lince",
                "items", List.of(Map.of("productId", productId, "colorId", colorId, "quantity", qty)));
    }

    @Test
    void catalogoPublicoSoloMuestraActivos() {
        given().get("/api/products").then()
                .statusCode(200)
                .body("size()", greaterThan(30))
                .body("active", everyItem(equalTo(true)))
                .body("slug", hasItem("set-milan"));
    }

    @Test
    void productoInexistenteDevuelve404() {
        given().get("/api/products/no-existe").then().statusCode(404).body("error", equalTo("NOT_FOUND"));
    }

    @Test
    void pedidoDescuentaStockYCancelarloLoDevuelve() {
        Map<String, Object> p = product("morral-exclusivo");
        Map<String, Object> color = firstColor(p);
        int before = (Integer) color.get("stock");

        String code = given().contentType(ContentType.JSON).body(order(p.get("id"), color.get("id"), 2))
                .post("/api/orders").then()
                .statusCode(201)
                .body("orderCode", matchesPattern("ZB-\\d{4}-\\d{4}"))
                .body("status", equalTo("PENDING_PAYMENT"))
                .body("channel", equalTo("WEB"))
                .body("tiktokUser", equalTo("anita"))
                .body("total", equalTo(110.0f))
                .extract().path("orderCode");

        int after = (Integer) firstColor(product("morral-exclusivo")).get("stock");
        assert after == before - 2 : "el stock debía bajar en 2";

        given().auth().basic(ADMIN, PASS).contentType(ContentType.JSON).body(Map.of("status", "CANCELLED"))
                .patch("/api/admin/orders/" + code + "/status").then()
                .statusCode(200).body("status", equalTo("CANCELLED"));

        int restored = (Integer) firstColor(product("morral-exclusivo")).get("stock");
        assert restored == before : "cancelar debía devolver el stock";
    }

    @Test
    void sinStockSuficienteDevuelve409() {
        Map<String, Object> p = product("set-golden"); // agotado en el catálogo
        Map<String, Object> color = firstColor(p);
        given().contentType(ContentType.JSON).body(order(p.get("id"), color.get("id"), 1))
                .post("/api/orders").then()
                .statusCode(409)
                .body("error", equalTo("OUT_OF_STOCK"))
                .body("message", containsString("ya no quedan"));
    }

    @Test
    void telefonoInvalidoDevuelve422() {
        Map<String, Object> p = product("anillo-flor");
        Map<String, Object> body = new java.util.HashMap<>(order(p.get("id"), firstColor(p).get("id"), 1));
        body.put("customerPhone", "12345");
        given().contentType(ContentType.JSON).body(body).post("/api/orders").then()
                .statusCode(422).body("message", containsString("customerPhone"));
    }

    @Test
    void transicionNoPermitidaDevuelve409() {
        Map<String, Object> p = product("aretes-estrella-gold");
        String code = given().contentType(ContentType.JSON).body(order(p.get("id"), firstColor(p).get("id"), 1))
                .post("/api/orders").then().statusCode(201).extract().path("orderCode");

        given().auth().basic(ADMIN, PASS).contentType(ContentType.JSON).body(Map.of("status", "DELIVERED"))
                .patch("/api/admin/orders/" + code + "/status").then()
                .statusCode(409).body("error", equalTo("ORDER_STATUS_CONFLICT"));

        given().auth().basic(ADMIN, PASS).contentType(ContentType.JSON).body(Map.of("status", "PAID"))
                .patch("/api/admin/orders/" + code + "/status").then()
                .statusCode(200).body("allowedNext", hasItem("SHIPPED"));
    }

    @Test
    void panelRequiereCredenciales() {
        given().get("/api/admin/orders").then().statusCode(401);
        given().auth().basic(ADMIN, "mala").get("/api/admin/session").then().statusCode(401);
        given().auth().basic(ADMIN, PASS).get("/api/admin/session").then().statusCode(200).body("username", equalTo("admin"));
        given().auth().basic(ADMIN, PASS).get("/api/admin/dashboard").then().statusCode(200);
    }

    @Test
    void pedidoDelLiveSeRegistraConCanalTiktok() {
        Map<String, Object> p = product("charm-mj6");
        Map<String, Object> body = new java.util.HashMap<>(order(p.get("id"), firstColor(p).get("id"), 1));
        body.put("deliveryMethod", "RECOJO");
        body.remove("deliveryAddress");
        given().auth().basic(ADMIN, PASS).contentType(ContentType.JSON).body(body)
                .post("/api/admin/orders").then()
                .statusCode(201).body("channel", equalTo("TIKTOK_LIVE"));
    }

    @Test
    void crearEditarYOcultarProducto() {
        Map<String, Object> req = Map.of(
                "name", "Cartera Prueba Ñandú",
                "category", "BOLSOS",
                "price", 79.90,
                "regularPrice", 99,
                "isNew", true,
                "colors", List.of(Map.of("name", "Negro", "hex", "#111111", "stock", 3)),
                "images", List.of("/products/set-milan-0.webp"));
        Map<String, Object> created = given().auth().basic(ADMIN, PASS).contentType(ContentType.JSON).body(req)
                .post("/api/admin/products").then()
                .statusCode(201)
                .body("slug", equalTo("cartera-prueba-nandu"))
                .body("totalStock", equalTo(3))
                .extract().jsonPath().getMap("");

        given().auth().basic(ADMIN, PASS).contentType(ContentType.JSON).body(Map.of("active", false))
                .patch("/api/admin/products/" + created.get("id") + "/active").then().statusCode(200);
        given().get("/api/products").then().body("slug", not(hasItem("cartera-prueba-nandu")));

        Map<String, Object> bad = new java.util.HashMap<>(req);
        bad.put("regularPrice", 50);
        given().auth().basic(ADMIN, PASS).contentType(ContentType.JSON).body(bad)
                .put("/api/admin/products/" + created.get("id")).then().statusCode(422);
    }

    @Test
    void liveMuestraProductosFijados() {
        Map<String, Object> p = product("set-milan");
        given().auth().basic(ADMIN, PASS).contentType(ContentType.JSON)
                .body(Map.of("active", true, "title", "Live de prueba", "tiktokUser", "zibamujer"))
                .put("/api/admin/live").then().statusCode(200).body("active", equalTo(true));
        given().auth().basic(ADMIN, PASS).contentType(ContentType.JSON).body(Map.of("pinned", true))
                .patch("/api/admin/products/" + p.get("id") + "/live").then().statusCode(200);

        given().get("/api/live").then().statusCode(200)
                .body("active", equalTo(true))
                .body("products.slug", hasItem("set-milan"));

        given().auth().basic(ADMIN, PASS).contentType(ContentType.JSON)
                .body(Map.of("active", false, "tiktokUser", "zibamujer"))
                .put("/api/admin/live").then().statusCode(200);
        given().get("/api/live").then().body("active", equalTo(false)).body("products.size()", equalTo(0));
    }

    @Test
    void subirFoto() {
        byte[] png = java.util.Base64.getDecoder().decode(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==");
        String url = given().auth().preemptive().basic(ADMIN, PASS).contentType("image/png").body(png)
                .post("/api/admin/media").then().statusCode(201).extract().path("url");
        given().get(url).then().statusCode(200).contentType("image/png");
    }
}
