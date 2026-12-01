
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Health check
    if (url.pathname === "/api/health" && request.method === "GET") {
      return Response.json({
        status: "online",
        server: "awan-penyimpanan",
        database: "connected"
      });
    }

    // Get all products
    if (url.pathname === "/api/products" && request.method === "GET") {
      const { results } = await env.DB
        .prepare("SELECT * FROM products ORDER BY id DESC")
        .all();

      return Response.json(results);
    }

    // Add product
    if (url.pathname === "/api/products" && request.method === "POST") {
      try {
        const body = await request.json();

        if (!body.name || !Number.isFinite(Number(body.stock))) {
          return Response.json(
            { error: "Invalid product data" },
            { status: 400 }
          );
        }

        const result = await env.DB
          .prepare("INSERT INTO products (name, stock) VALUES (?, ?)")
          .bind(body.name, Number(body.stock))
          .run();

        return Response.json({
          success: true,
          id: result.meta.last_row_id
        }, { status: 201 });

      } catch {
        return Response.json(
          { error: "Invalid request" },
          { status: 400 }
        );
      }
    }

    
    // Update product
    if (url.pathname.startsWith("/api/products/") && request.method === "PUT") {
      try {
        const id = url.pathname.split("/").pop();

        if (!/^\d+$/.test(id)) {
          return Response.json({ error: "Invalid ID" }, { status: 400 });
        }

        const body = await request.json();

        if (
          body.stock === undefined ||
          !Number.isInteger(Number(body.stock)) ||
          Number(body.stock) < 0
        ) {
          return Response.json(
            { error: "Invalid stock value" },
            { status: 400 }
          );
        }

        const result = await env.DB
          .prepare("UPDATE products SET stock = ? WHERE id = ?")
          .bind(Number(body.stock), Number(id))
          .run();

        if (result.meta.changes === 0) {
          return Response.json(
            { error: "Product not found" },
            { status: 404 }
          );
        }

        return Response.json({
          success: true,
          message: "Product updated"
        });

      } catch {
        return Response.json(
          { error: "Invalid request" },
          { status: 400 }
        );
      }
    }
    

    // Delete product
    if (url.pathname.startsWith("/api/products/") && request.method === "DELETE") {
      const id = url.pathname.split("/").pop();

      if (!/^\d+$/.test(id)) {
        return Response.json({ error: "Invalid ID" }, { status: 400 });
      }

      const result = await env.DB
        .prepare("DELETE FROM products WHERE id = ?")
        .bind(Number(id))
        .run();

      return Response.json({
        success: result.meta.changes > 0
      });
    }

    return env.ASSETS.fetch(request);
  }
};
