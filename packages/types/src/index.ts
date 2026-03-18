// ─────────────────────────────────────────────────────────
// @stagepass/types — Shared TypeScript interfaces
// Consumed by: API, web, admin, partner, mobile
// ─────────────────────────────────────────────────────────

// ── API Response Envelope ───────────────────────────────

export type ApiResponse<T> = {
  success: true;
  data: T;
  meta?: PaginationMeta;
};

export type ApiError = {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
};

export type ApiResult<T> = ApiResponse<T> | ApiError;

// ── Pagination ──────────────────────────────────────────

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type PaginationQuery = {
  page?: number;
  limit?: number;
};

export type SortQuery = {
  sortBy?: string;
  sortOrder?: "asc" | "desc";
};

// ── Auth ────────────────────────────────────────────────

export type JwtPayload = {
  userId: string;
  role: string;
  sessionId: string;
};

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
};

export type AuthResponse = {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    isVerified: boolean;
  };
  tokens: TokenPair;
};

// ── User ────────────────────────────────────────────────

export type UserRole = "USER" | "ADMIN" | "PARTNER" | "ADVERTISER";

export type UserPublic = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  role: UserRole;
  isVerified: boolean;
  createdAt: string;
};

// ── Common ──────────────────────────────────────────────

/** UUID param — for route params like /users/:id */
export type IdParam = {
  id: string;
};

/** Standard timestamp fields on most models */
export type Timestamps = {
  createdAt: string;
  updatedAt: string;
};
