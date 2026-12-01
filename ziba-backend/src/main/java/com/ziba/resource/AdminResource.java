package com.ziba.resource;

import com.ziba.dto.DashboardDTO;
import com.ziba.dto.LiveDTO;
import com.ziba.dto.LiveRequest;
import com.ziba.dto.OrderDTO;
import com.ziba.dto.OrderRequest;
import com.ziba.dto.OrderSummaryDTO;
import com.ziba.dto.PageDTO;
import com.ziba.dto.ProductDTO;
import com.ziba.dto.ProductRequest;
import com.ziba.exception.BusinessValidationException;
import com.ziba.model.LiveEstado;
import com.ziba.model.Media;
import com.ziba.model.Orden;
import com.ziba.model.OrderStatus;
import com.ziba.model.Producto;
import com.ziba.model.ProductoColor;
import com.ziba.model.SalesChannel;
import com.ziba.service.CatalogService;
import com.ziba.service.OrderService;
import io.quarkus.hibernate.orm.panache.PanacheQuery;
import io.quarkus.security.identity.SecurityIdentity;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.BadRequestException;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.DefaultValue;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.HeaderParam;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.QueryParam;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Panel de administración. Todo requiere el rol {@code admin} (HTTP Basic). */
@Path("/api/admin")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed("admin")
public class AdminResource {

    private static final ZoneId LIMA = ZoneId.of("America/Lima");
    private static final Set<String> IMAGE_TYPES = Set.of("image/webp", "image/jpeg", "image/png");
    private static final int MAX_IMAGE_BYTES = 3 * 1024 * 1024;

    @Inject
    SecurityIdentity identity;

    @Inject
    CatalogService catalogService;

    @Inject
    OrderService orderService;

    public record SessionDTO(String username) {
    }

    public record ActiveRequest(boolean active) {
    }

    public record PinRequest(boolean pinned) {
    }

    public record StatusRequest(@NotNull(message = "es obligatorio") OrderStatus status) {
    }

    public record MediaDTO(UUID id, String url) {
    }

    /** Valida las credenciales; 401 sin indicar qué falló. */
    @GET
    @Path("/session")
    public SessionDTO session() {
        return new SessionDTO(identity.getPrincipal().getName());
    }

    // ------------------------------------------------------------------ Resumen

    @GET
    @Path("/dashboard")
    @Transactional
    public DashboardDTO dashboard() {
        LocalDateTime today = LocalDate.now(LIMA).atStartOfDay();
        LocalDateTime month = LocalDate.now(LIMA).withDayOfMonth(1).atStartOfDay();
        Set<OrderStatus> sold = EnumSet.of(OrderStatus.PAID, OrderStatus.SHIPPED, OrderStatus.DELIVERED);

        List<DashboardDTO.LowStock> lowStock = ProductoColor.<ProductoColor>list(
                        "stock <= 2 and producto.active = true order by stock asc, producto.code asc")
                .stream()
                .limit(12)
                .map(c -> new DashboardDTO.LowStock(c.producto.slug, c.producto.code, c.producto.name, c.name, c.stock))
                .toList();

        return new DashboardDTO(
                Orden.count("createdAt >= ?1 and status <> ?2", today, OrderStatus.CANCELLED),
                salesSince(today, sold),
                salesSince(month, sold),
                Orden.count("status", OrderStatus.PENDING_PAYMENT),
                Orden.count("status", OrderStatus.PAID),
                Orden.count("createdAt >= ?1 and channel = ?2 and status <> ?3", today, SalesChannel.TIKTOK_LIVE, OrderStatus.CANCELLED),
                LiveEstado.current().active,
                lowStock,
                Orden.search(null, null, null, 0, 6).list().stream().map(OrderSummaryDTO::from).toList());
    }

    /** Ventas confirmadas (pagadas, enviadas o entregadas) desde una fecha. */
    private static BigDecimal salesSince(LocalDateTime from, Set<OrderStatus> sold) {
        BigDecimal total = Orden.getEntityManager()
                .createQuery("select sum(o.total) from Orden o where o.createdAt >= :from and o.status in :sold", BigDecimal.class)
                .setParameter("from", from)
                .setParameter("sold", sold)
                .getSingleResult();
        return total == null ? BigDecimal.ZERO : total;
    }

    // ------------------------------------------------------------------ Productos

    @GET
    @Path("/products")
    @Transactional
    public List<ProductDTO> products() {
        return Producto.listAllForAdmin().stream().map(ProductDTO::from).toList();
    }

    @GET
    @Path("/products/{id}")
    @Transactional
    public ProductDTO product(@PathParam("id") UUID id) {
        return ProductDTO.from(catalogService.get(id));
    }

    @POST
    @Path("/products")
    @Consumes(MediaType.APPLICATION_JSON)
    @Transactional
    public Response createProduct(@Valid @NotNull ProductRequest request) {
        ProductDTO dto = ProductDTO.from(catalogService.create(request));
        return Response.status(Response.Status.CREATED).entity(dto).build();
    }

    @PUT
    @Path("/products/{id}")
    @Consumes(MediaType.APPLICATION_JSON)
    @Transactional
    public ProductDTO updateProduct(@PathParam("id") UUID id, @Valid @NotNull ProductRequest request) {
        return ProductDTO.from(catalogService.update(id, request));
    }

    /** Publicar u ocultar en la tienda. */
    @PATCH
    @Path("/products/{id}/active")
    @Consumes(MediaType.APPLICATION_JSON)
    @Transactional
    public ProductDTO setActive(@PathParam("id") UUID id, @NotNull ActiveRequest request) {
        return ProductDTO.from(catalogService.setActive(id, request.active()));
    }

    /** Mostrar u ocultar en la sección "En el live ahora". */
    @PATCH
    @Path("/products/{id}/live")
    @Consumes(MediaType.APPLICATION_JSON)
    @Transactional
    public ProductDTO setLive(@PathParam("id") UUID id, @NotNull PinRequest request) {
        return ProductDTO.from(catalogService.setLivePinned(id, request.pinned()));
    }

    /** Sube una foto ya comprimida por el navegador. */
    @POST
    @Path("/media")
    @Consumes({"image/webp", "image/jpeg", "image/png"})
    @Transactional
    public Response upload(byte[] body, @HeaderParam("Content-Type") String contentType) {
        String type = contentType == null ? "" : contentType.split(";")[0].trim().toLowerCase();
        if (!IMAGE_TYPES.contains(type)) {
            throw new BusinessValidationException("Solo se aceptan fotos WebP, JPEG o PNG.");
        }
        if (body == null || body.length == 0) {
            throw new BusinessValidationException("La foto está vacía.");
        }
        if (body.length > MAX_IMAGE_BYTES) {
            throw new BusinessValidationException("La foto pesa más de 3 MB.");
        }
        Media m = new Media();
        m.id = UUID.randomUUID();
        m.contentType = type;
        m.sizeBytes = body.length;
        m.data = body;
        m.createdAt = LocalDateTime.now(LIMA);
        m.persist();
        return Response.status(Response.Status.CREATED).entity(new MediaDTO(m.id, "/api/media/" + m.id)).build();
    }

    // ------------------------------------------------------------------ Órdenes

    @GET
    @Path("/orders")
    @Transactional
    public PageDTO<OrderSummaryDTO> orders(
            @QueryParam("status") String status,
            @QueryParam("channel") String channel,
            @QueryParam("q") String q,
            @QueryParam("page") @DefaultValue("0") int page,
            @QueryParam("size") @DefaultValue("20") int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        PanacheQuery<Orden> query = Orden.search(
                parseEnum(OrderStatus.class, status, "estado"),
                parseEnum(SalesChannel.class, channel, "canal"),
                q, safePage, safeSize);
        return new PageDTO<>(query.list().stream().map(OrderSummaryDTO::from).toList(),
                safePage, safeSize, query.count(), query.pageCount());
    }

    @GET
    @Path("/orders/{code}")
    @Transactional
    public OrderDTO order(@PathParam("code") String code) {
        return Orden.findByCode(code).map(OrderDTO::from)
                .orElseThrow(() -> new NotFoundException("La orden " + code + " no existe."));
    }

    /** Pedido registrado por la vendedora (por defecto, del live de TikTok). */
    @POST
    @Path("/orders")
    @Consumes(MediaType.APPLICATION_JSON)
    @Transactional
    public Response createOrder(@Valid @NotNull OrderRequest request) {
        SalesChannel channel = request.channel() == null ? SalesChannel.TIKTOK_LIVE : request.channel();
        OrderDTO dto = OrderDTO.from(orderService.create(request, channel));
        return Response.status(Response.Status.CREATED).entity(dto).build();
    }

    @PATCH
    @Path("/orders/{code}/status")
    @Consumes(MediaType.APPLICATION_JSON)
    @Transactional
    public OrderDTO changeStatus(@PathParam("code") String code, @Valid @NotNull StatusRequest request) {
        return OrderDTO.from(orderService.changeStatus(code, request.status()));
    }

    // ------------------------------------------------------------------ Live

    @PUT
    @Path("/live")
    @Consumes(MediaType.APPLICATION_JSON)
    @Transactional
    public LiveDTO updateLive(@Valid @NotNull LiveRequest request) {
        LiveEstado live = LiveEstado.current();
        if (request.active() && !live.active) {
            live.startedAt = LocalDateTime.now(LIMA);
        }
        if (!request.active() && live.active) {
            catalogService.unpinAll();
            live.startedAt = null;
        }
        live.active = request.active();
        live.title = request.title() == null || request.title().isBlank() ? null : request.title().trim();
        live.tiktokUser = request.tiktokUser().trim();
        live.updatedAt = LocalDateTime.now(LIMA);
        return LiveDTO.from(live, live.active ? Producto.listLive() : List.of());
    }

    private static <E extends Enum<E>> E parseEnum(Class<E> type, String value, String label) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Enum.valueOf(type, value);
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("El " + label + " '" + value + "' no existe. Valores válidos: "
                    + Arrays.toString(type.getEnumConstants()) + ".");
        }
    }
}
