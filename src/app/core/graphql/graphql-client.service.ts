import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, retry, timeout } from 'rxjs/operators';

export interface GraphQLResponse<T> {
  data?: T;
  errors?: { message: string }[];
}

/**
 * Thin, reusable GraphQL request wrapper around HttpClient.
 * Centralizes retry/timeout/error-normalization so every feature service
 * gets the same resilience behavior for free (see DEVELOPER_GUIDE §5).
 */
@Injectable({ providedIn: 'root' })
export class GraphqlClientService {
  constructor(private readonly http: HttpClient) {}

  /**
   * Executes a GraphQL query/mutation against the given endpoint.
   * Retries transient network failures with a fixed delay, then surfaces
   * a normalized Error to the caller so UI layers can render it consistently.
   */
  request<T>(
    endpoint: string,
    query: string,
    variables: Record<string, unknown> = {},
    options: { retryCount?: number; retryDelayMs?: number; timeoutMs?: number } = {},
  ): Observable<T> {
    const { retryCount = 2, retryDelayMs = 800, timeoutMs = 10000 } = options;

    return this.http.post<GraphQLResponse<T>>(endpoint, { query, variables }).pipe(
      timeout(timeoutMs),
      retry({ count: retryCount, delay: retryDelayMs }),
      map((res) => {
        if (res.errors?.length) {
          throw new Error(res.errors.map((e) => e.message).join('; '));
        }
        if (!res.data) {
          throw new Error('No data returned from GraphQL endpoint.');
        }
        return res.data;
      }),
    );
  }
}
