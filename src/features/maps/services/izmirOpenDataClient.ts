import {IzmirAPI} from "izmir-open-data-js";

export const DEFAULT_API_TIMEOUT_MS = 12_000;

export const izmirOpenDataClient = new IzmirAPI({
    timeoutMs: DEFAULT_API_TIMEOUT_MS,
    retry: {
        retries: 2,
        baseDelayMs: 400,
    },
    browserTransport: "fetch-first",
});
