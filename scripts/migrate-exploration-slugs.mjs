// One-time migration: give every exploration item a URL slug and a slug -> key mapping.
// Run with: bun run scripts/migrate-exploration-slugs.mjs   (reads .env.local)
import { readFileSync } from "node:fs";
import { Redis } from "@upstash/redis";

const env = Object.fromEntries(
    readFileSync(new URL("../.env.local", import.meta.url), "utf8")
        .split(/\r?\n/)
        .filter(line => line && !line.startsWith("#"))
        .map(line => { const i = line.indexOf("="); return [line.slice(0, i), line.slice(i + 1)]; })
);
const redis = Redis.fromEnv({
    url: env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL,
    token: env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN,
});

const slugify = name => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80) || "exploration";

const taken = new Set((await redis.keys("exploration:*")).map(key => key.slice("exploration:".length)));
const categories = ["sketchbook", "photography", "craft", "interaction"];
let migrated = 0;

for (const category of categories) {
    for (const key of await redis.keys(`${category}:*`)) {
        const data = await redis.hgetall(key);
        if (!data || !data.name) continue;
        if (data.slug) { taken.add(data.slug); continue; }
        let slug = slugify(String(data.name));
        for (let i = 2; taken.has(slug); i++) slug = `${slugify(String(data.name)).slice(0, 78)}-${i}`;
        taken.add(slug);
        await redis.hset(key, { slug });
        await redis.set(`exploration:${slug}`, key);
        migrated++;
        console.log(`${key} -> ${slug}`);
    }
}
console.log(`Done. ${migrated} item(s) migrated.`);
