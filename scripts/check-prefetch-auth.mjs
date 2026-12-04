// Dev check: does an internal member token render a protected story's media?
import { readFileSync } from "node:fs";
import jwt from "jsonwebtoken";

const env = Object.fromEntries(
    readFileSync(new URL("../.env.local", import.meta.url), "utf8")
        .split(/\r?\n/).filter(l => l && !l.startsWith("#"))
        .map(l => { const i = l.indexOf("="); let v = l.slice(i + 1); if (v.startsWith("\"") && v.endsWith("\"")) v = v.slice(1, -1); return [l.slice(0, i), v]; })
);
const token = jwt.sign({ userId: "prefetch", role: "member" }, env.SECRET_KEY, { expiresIn: "2m" });
const res = await fetch("http://127.0.0.1:3111/case-stories/bcwc", { headers: { cookie: `token=${token}` } });
const body = await res.text();
console.log("status", res.status, "imgs", (body.match(/<img/g) || []).length, "videos", (body.match(/<video/g) || []).length, "magic-form", /magic key|Enter magic/i.test(body));
