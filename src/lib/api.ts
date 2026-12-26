const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://wafiranbackend-1.onrender.com/api/v1";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    localStorage.getItem("wafiran_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("authToken") ||
    null
  );
}

export function setToken(token: string): void {
  if (typeof window !== "undefined") {
    localStorage.setItem("wafiran_token", token);
    localStorage.setItem("token", token);
  }
}

export function clearToken(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem("wafiran_token");
    localStorage.removeItem("token");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
  }
}

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  meta?: any;
}

export interface QueryOrOptions {
  cache?: RequestCache;
  query?: string | Record<string, string | number | boolean | undefined | null>;
}

function normalizeQueryAndOptions(
  queryOrOptions?: string | URLSearchParams | QueryOrOptions
): { queryString: string; cacheMode?: RequestCache } {
  if (!queryOrOptions) {
    return { queryString: "" };
  }

  if (typeof queryOrOptions === "string") {
    const trimmed = queryOrOptions.trim().replace(/^\?+/, "");
    return { queryString: trimmed };
  }

  if (queryOrOptions instanceof URLSearchParams) {
    return { queryString: queryOrOptions.toString() };
  }

  const cacheMode = queryOrOptions.cache;
  const rawQuery = queryOrOptions.query;

  if (!rawQuery) {
    return { queryString: "", cacheMode };
  }

  if (typeof rawQuery === "string") {
    return { queryString: rawQuery.trim().replace(/^\?+/, ""), cacheMode };
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(rawQuery)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      params.set(key, String(value));
    }
  }

  return { queryString: params.toString(), cacheMode };
}

export async function apiFetch<T = any>(
  endpoint: string,
  options: RequestInit = {},
  auth = false
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  // Strictly attach Authorization only when auth === true (never leak stale tokens on guest calls)
  if (auth) {
    const token = getToken();
    if (token && !headers["Authorization"]) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
    cache: options.cache ?? "no-store",
  });

  const rawText = await res.text();
  let json: ApiResponse<T>;

  try {
    json = rawText
      ? JSON.parse(rawText)
      : { success: res.ok, message: "", data: null as T };
  } catch {
    throw new Error(
      res.ok ? "সার্ভারের রেসপন্স পড়া যায়নি" : `সার্ভার এরর (${res.status})`
    );
  }

  if (res.status === 401 && auth) {
    clearToken();
  }

  if (!res.ok) {
    throw new Error(json?.message || "কিছু একটা সমস্যা হয়েছে");
  }

  return json;
}

export const api = {
  // Auth (Admin / Staff)
  register: (body: any) =>
    apiFetch("/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  login: (body: any) =>
    apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  me: () => apiFetch("/auth/me", {}, true),

  // Storefront (Public / Guest accessible)
  getCategories: (options?: string | URLSearchParams | QueryOrOptions) => {
    const { queryString, cacheMode } = normalizeQueryAndOptions(options);
    return apiFetch(
      queryString ? `/categories?${queryString}` : "/categories",
      cacheMode ? { cache: cacheMode } : {}
    );
  },

  getProducts: (options?: string | URLSearchParams | QueryOrOptions) => {
    const { queryString, cacheMode } = normalizeQueryAndOptions(options);
    return apiFetch(
      queryString ? `/products?${queryString}` : "/products",
      cacheMode ? { cache: cacheMode } : {}
    );
  },

  getProduct: (idOrSlug: string) => apiFetch(`/products/${idOrSlug}`),

  getBanners: () => apiFetch("/admin/banners"),

  getMarquee: () => apiFetch("/admin/marquee"),

  getSettings: () => apiFetch("/admin/settings"),

  trackVisit: (body: any) =>
    apiFetch("/admin/visits", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  aiChat: (body: any) =>
    apiFetch("/admin/ai-chat", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  // Orders (Guest / Customer checkout without mandatory login)
  createOrder: (body: any) =>
    apiFetch(
      "/orders",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
      false
    ),

  getMyOrders: (query = "") =>
    apiFetch(query ? `/orders/my?${query}` : "/orders/my", {}, false),

  trackOrder: (query = "") =>
    apiFetch(query ? `/orders/track?${query}` : "/orders/track", {}, false),

  // Admin Summary, Insights & Analytics
  getSummary: () => apiFetch("/admin/summary", {}, true),

  getInsights: () => apiFetch("/admin/insights", {}, true),

  getAnalytics: (days = 30) =>
    apiFetch(`/admin/analytics?days=${days}`, {}, true),

  // Expenses & Investments
  listExpenses: (page = 1, limit = 20) =>
    apiFetch(`/admin/expenses?page=${page}&limit=${limit}`, {}, true),

  addExpense: (body: any) =>
    apiFetch(
      "/admin/expenses",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
      true
    ),

  updateExpense: (id: string, body: any) =>
    apiFetch(
      `/admin/expenses/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
      true
    ),

  deleteExpense: (id: string) =>
    apiFetch(`/admin/expenses/${id}`, { method: "DELETE" }, true),

  listInvestments: (page = 1, limit = 20) =>
    apiFetch(`/admin/investments?page=${page}&limit=${limit}`, {}, true),

  addInvestment: (body: any) =>
    apiFetch(
      "/admin/investments",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
      true
    ),

  updateInvestment: (id: string, body: any) =>
    apiFetch(
      `/admin/investments/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
      true
    ),

  deleteInvestment: (id: string) =>
    apiFetch(`/admin/investments/${id}`, { method: "DELETE" }, true),

  // Categories, Products & Orders (Admin)
  createCategory: (body: any) =>
    apiFetch(
      "/categories",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
      true
    ),

  getAdminProducts: () => apiFetch("/products/admin/all", {}, true),

  createProduct: (body: any) =>
    apiFetch(
      "/products",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
      true
    ),

  updateProduct: (id: string, body: any) =>
    apiFetch(
      `/products/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
      true
    ),

  deleteProduct: (id: string) =>
    apiFetch(`/products/${id}`, { method: "DELETE" }, true),

  getAdminOrders: () => apiFetch("/orders/admin/all", {}, true),

  updateOrderStatus: (id: string, status: string) =>
    apiFetch(
      `/orders/admin/${id}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
      true
    ),

  // Users, Banners, Marquee & Settings (Admin)
  getUsers: (page = 1, limit = 20, search = "") =>
    apiFetch(
      `/admin/users?page=${page}&limit=${limit}${
        search ? `&search=${encodeURIComponent(search)}` : ""
      }`,
      {},
      true
    ),

  updateUserStatus: (id: string, status: "ACTIVE" | "BANNED") =>
    apiFetch(
      `/admin/users/${id}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
      true
    ),

  deleteUser: (id: string) =>
    apiFetch(`/admin/users/${id}`, { method: "DELETE" }, true),

  createBanner: (body: any) =>
    apiFetch(
      "/admin/banners",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
      true
    ),

  updateBanner: (id: string, body: any) =>
    apiFetch(
      `/admin/banners/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
      true
    ),

  deleteBanner: (id: string) =>
    apiFetch(`/admin/banners/${id}`, { method: "DELETE" }, true),

  createMarquee: (body: any) =>
    apiFetch(
      "/admin/marquee",
      {
        method: "POST",
        body: JSON.stringify(body),
      },
      true
    ),

  updateMarquee: (id: string, body: any) =>
    apiFetch(
      `/admin/marquee/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(body),
      },
      true
    ),

  deleteMarquee: (id: string) =>
    apiFetch(`/admin/marquee/${id}`, { method: "DELETE" }, true),

  upsertSetting: (body: any) =>
    apiFetch(
      "/admin/settings",
      {
        method: "PUT",
        body: JSON.stringify(body),
      },
      true
    ),
};