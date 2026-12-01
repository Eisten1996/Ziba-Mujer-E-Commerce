package com.ziba.resource;

import com.ziba.dto.LiveDTO;
import com.ziba.dto.OrderDTO;
import com.ziba.dto.OrderRequest;
import com.ziba.dto.ProductDTO;
import com.ziba.model.LiveEstado;
import com.ziba.model.Media;
import com.ziba.model.Producto;
import com.ziba.model.SalesChannel;
import com.ziba.service.OrderService;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.NotFoundException;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.net.URI;
import java.util.List;
import java.util.UUID;

/** Endpoints públicos de la tienda: catálogo, live, fotos y creación de pedidos. */
@Path("/api")
@Produces(MediaType.APPLICATION_JSON)
public class StoreResource {

    @Inject
    OrderService orderService;

    /** Productos publicados; el catálogo es pequeño y la tienda filtra en el navegador. */
    @GET
    @Path("/products")
    @Transactional
    public List<ProductDTO> products() {
        return Producto.listActive().stream().map(ProductDTO::from).toList();
    }

    /** Ficha de un producto. Si está oculto se devuelve igual con {@code active = false}. */
    @GET
    @Path("/products/{slug}")
    @Transactional
    public ProductDTO product(@PathParam("slug") String slug) {
        return Producto.findBySlug(slug)
                .map(ProductDTO::from)
                .orElseThrow(() -> new NotFoundException("El producto no existe."));
    }

    /** ¿Estamos en vivo? y qué productos se están mostrando. */
    @GET
    @Path("/live")
    @Transactional
    public LiveDTO live() {
        LiveEstado live = LiveEstado.current();
        return LiveDTO.from(live, live.active ? Producto.listLive() : List.of());
    }

    /** Pedido desde el carrito de la tienda (siempre canal WEB). */
    @POST
    @Path("/orders")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response createOrder(@Valid @NotNull OrderRequest request) {
        OrderDTO dto = OrderDTO.from(orderService.create(request, SalesChannel.WEB));
        return Response.created(URI.create("/api/orders/" + dto.orderCode())).entity(dto).build();
    }

    /** Foto subida desde el panel. El contenido no cambia nunca: caché de un año. */
    @GET
    @Path("/media/{id}")
    @Produces("image/*")
    @Transactional
    public Response media(@PathParam("id") UUID id) {
        Media m = Media.findById(id);
        if (m == null) {
            throw new NotFoundException("La foto no existe.");
        }
        return Response.ok(m.data, m.contentType)
                .header("Cache-Control", "public, max-age=31536000, immutable")
                .build();
    }
}
