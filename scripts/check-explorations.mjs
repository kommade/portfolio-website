// Diagnostic: read explorations keys using the same env parsing as the app.
import { readFileSync } from "node:fs";
import { Redis } from "@upstash/redis";

const env = Object.fromEntries(
    readFileSync(new URL("../.env.local", import.meta.url), "utf8")
        .split(/\r?\n/)
        .filter(line => line && !line.startsWith("#"))
        .map(line => { const i = line.indexOf("="); let v = line.slice(i + 1); if (v.startsWith("\"") && v.endsWith("\"")) v = v.slice(1, -1); return [line.slice(0, i), v]; })
);
const redis = Redis.fromEnv({ url: env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL, token: env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN });
for (const c of ["photography", "interaction", "craft", "sketchbook"]) {
    console.log(c, (await redis.keys(`${c}:*`)).length);
}
