/** Generic paginated response wrapper */
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

/** Standard API error payload */
export interface ApiError {
  message: string;
  code?: string;
  statusCode: number;
}

/** Extract data type from a paginated response */
export type PaginatedData<T> = T extends PaginatedResponse<infer U> ? U : never;
