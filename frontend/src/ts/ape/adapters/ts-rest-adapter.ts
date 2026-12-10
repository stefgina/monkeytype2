import {
  AppRouter,
  initClient,
  tsRestFetchApi,
  type ApiFetcherArgs,
} from "@ts-rest/core";
import { envConfig } from "virtual:env-config";
import { getIdToken } from "../../auth/system";
import { COMPATIBILITY_CHECK_HEADER } from "@monkeytype/contracts";

export let lastSeenServerCompatibility: number | undefined;

function timeoutSignal(ms: number): AbortSignal {
  const ctrl = new AbortController();
  setTimeout(() => ctrl.abort(new Error("request timed out")), ms);
  return ctrl.signal;
}

function buildApi(timeout: number): (args: ApiFetcherArgs) => Promise<{
  status: number;
  body: unknown;
  headers: Headers;
}> {
  return async (request: ApiFetcherArgs) => {
    // Standalone monkeytype2 mode: never call upstream api.monkeytype.com
    if (
      envConfig.backendUrl.trim().length === 0 ||
      request.path.includes("api.monkeytype.com")
    ) {
      if (request.path.endsWith("/psas")) {
        return {
          status: 200,
          body: { message: "ok", data: [] },
          headers: new Headers(),
        };
      }
      return {
        status: 503,
        body: { message: "Standalone mode" },
        headers: new Headers(),
      };
    }

    try {
      const token = await getIdToken();
      if (token !== null) {
        request.headers["Authorization"] = `Bearer ${token}`;
      }

      const usePolyfill = AbortSignal?.timeout === undefined;

      request.fetchOptions = {
        ...request.fetchOptions,
        signal: usePolyfill
          ? timeoutSignal(timeout)
          : AbortSignal.timeout(timeout),
      };
      const response = await tsRestFetchApi(request);
      if (response.status >= 400) {
        console.error(`${request.method} ${request.path} failed`, {
          status: response.status,
          ...(response.body as object),
        });
      }

      const compatibilityCheckHeader = response.headers.get(
        COMPATIBILITY_CHECK_HEADER,
      );

      if (compatibilityCheckHeader !== null) {
        lastSeenServerCompatibility = parseInt(compatibilityCheckHeader);
      }

      return response;
    } catch (e: Error | unknown) {
      let message = "Unknown error";

      if (e instanceof Error) {
        if (e.message.includes("timed out")) {
          message = "request took too long to complete";
        } else {
          message = e.message;
        }
      }

      return {
        status: 500,
        body: { message },
        headers: new Headers(),
      };
    }
  };
}

// oxlint-disable-next-line explicit-function-return-type
export function buildClient<T extends AppRouter>(
  contract: T,
  baseUrl: string,
  timeout: number = 10_000,
) {
  return initClient(contract, {
    baseUrl: baseUrl,
    jsonQuery: true,
    api: buildApi(timeout),
    baseHeaders: {
      Accept: "application/json",
      "X-Client-Version": envConfig.clientVersion,
    },
  });
}
