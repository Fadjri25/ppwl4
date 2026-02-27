import { Elysia, t } from "elysia";
import { openapi } from "@elysiajs/openapi";

const app = new Elysia()
  .use(openapi())

  // --- PRAKTIKUM 7: onError (Global Error Handler) ---
  // Ditaruh di atas agar bisa menangkap error dari semua route di bawahnya
  .onError(({ code, error, set }) => {
    // Menangani error validasi (TypeBox)
    if (code === "VALIDATION") {
      set.status = 400; // Ubah status menjadi 400 Bad Request
      return {
        success: false,
        message: "Validation Error",
        detail: error.message // Menampilkan detail field mana yang salah
      };
    }

    // Menangani error jika URL tidak ditemukan
    if (code === "NOT_FOUND") {
      set.status = 404;
      return { message: "Route not found" };
    }

    // Menangani error tak terduga lainnya
    set.status = 500;
    return { message: "Internal Server Error" };
  })

  // --- PRAKTIKUM 4: Middleware (Logger) ---
  // Berjalan paling awal untuk semua request
  .onRequest(({ request }) => {
    console.log("📥", request.method, request.url);
    console.log("🕒", new Date().toISOString());
  })

  // --- PRAKTIKUM 1: Validasi Request Body ---
  .post("/request", 
    ({ body }) => ({ message: "Success", data: body }), 
    {
      body: t.Object({
        name: t.String({ minLength: 3 }),
        email: t.String({ format: "email" }),
        age: t.Number({ minimum: 18 })
      })
    }
  )

  // --- PRAKTIKUM 2: Validasi Params & Query ---
  .get("/products/:id", 
    ({ params, query }) => ({
      message: "Data produk ditemukan",
      productId: params.id,
      sortOrder: query.sort
    }), 
    {
      params: t.Object({ id: t.Number() }),
      query: t.Object({ sort: t.String({ pattern: "^(asc|desc)$" }) })
    }
  )

  // --- PRAKTIKUM 3: Validasi Response ---
  .get("/stats", 
    () => ({ total: 100, active: 85 }), 
    {
      response: t.Object({
        total: t.Number(),
        active: t.Number()
      })
    }
  )

  // --- PRAKTIKUM 4: Endpoint Blocker ---
  .get("/hello", ({ request, set }) => {
    // Pengecekan Header untuk Blocker (Short-circuit)
    if (request.headers.get("x-test") === "block") {
      set.status = 403; // Forbidden
      return { message: "Akses Ditolak!" };
    }
    return { message: "Halo, akses diterima!" };
  })

  // --- PRAKTIKUM 5: beforeHandle (Authentication) ---
  .get("/admin", 
    () => {
      // Ini adalah Handler utama. Hanya berjalan jika beforeHandle lolos.
      return { stats: 99 };
    }, 
    {
      beforeHandle({ headers, set }) {
        // Mengecek apakah header authorization sesuai 
        if (headers.authorization !== "Bearer 123") {
          set.status = 401; // 401 Unauthorized
          return {
            success: false,
            message: "Unauthorized"
          }; // Menghentikan request (short-circuit)
        }
      }
    }
  )

  // --- PRAKTIKUM 6: afterHandle (Wrap Response) ---
  .get("/product", 
    () => {
      // Return data awal dari handler
      return { id: 1, name: "Laptop" };
    }, 
    {
      afterHandle({ response }) {
        // Memodifikasi atau membungkus response sebelum dikirim
        return {
          success: true,
          data: response // Berisi { id: 1, name: "Laptop" } 
        };
      }
    }
  )

  // --- ENDPOINT TEST UNTUK PRAKTIKUM 7 ---
  .post("/login", 
    ({ body }) => {
      return { message: "Login Berhasil", email: body.email };
    }, 
    {
      body: t.Object({
        email: t.String({ format: "email" }),
        password: t.String({ minLength: 6 }) // Password minimal 6 karakter
      })
    }
  )

  .listen(3000);

console.log(`🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`);