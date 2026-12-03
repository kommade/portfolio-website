// Dev helper: mint a local admin JWT to test admin-only UI. NEVER run in production.
import { readFileSync, writeFileSync } from "node:fs";
import jwt from "jsonwebtoken";

const env = Object.fromEntries(
    readFileSync(new URL("../.env.local", import.meta.url), "utf8")
        .split(/\r?\n/)
        .filter(line => line && !line.startsWith("#"))
        .map(line => { const i = line.indexOf("="); let v = line.slice(i + 1); if (v.startsWith("\"") && v.endsWith("\"")) v = v.slice(1, -1); return [line.slice(0, i), v]; })
);
const token = jwt.sign({ userId: "test-admin", role: "admin" }, env.SECRET_KEY, { expiresIn: "7d" });
writeFileSync(new URL("../.admin-token.txt", import.meta.url), token);
console.log("written", token.length);
