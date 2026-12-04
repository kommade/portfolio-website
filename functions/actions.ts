"use server";

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import bcrypt from 'bcryptjs';
import jwt, { TokenExpiredError } from "jsonwebtoken";
import { Redis } from "@upstash/redis";
import { cookies, headers } from "next/headers";
import { createHash } from "node:crypto";
import { logger } from "./activity";
import type { ProjectData } from "@/lib/project-content";
import { Resend } from "resend";
import emailTemplate from "./emailTemplate";
import sizeOf from "image-size";

const redis = Redis.fromEnv()

interface User {
    id: string,
    role: string,
    hash: string,
    last: string,
    [key: string]: unknown;
}

const Bucket = process.env.AMPLIFY_BUCKET as string;
const s3 = new S3Client({
    region: process.env.AWS_REGION as string,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string
    }
});

export const login = async (formdata: FormData) => {
    const username = formdata.get("username") as string;
    const password = formdata.get("password") as string;
    if (!username || !password) {
        return { success: false, message: "Please fill in the required blanks" };
    }
    const users = await redis.lrange("users", 0, -1);
    if (!users.includes(username)) {
        return { success: false, message: "Unknown username" };
    }
    const user = (await redis.hgetall(username)) as User;
    user.id = username;
    if (!user || typeof user.hash !== "string" || !bcrypt.compareSync(password, user.hash)) {
        return { success: false, message: "Incorrect password" };
    }
    logger('login', 'HSET', user.id)
    redis.hset(user.id, { "last": new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Singapore', timeStyle: "medium", dateStyle: "medium" }).format(Date.now())})
    const token = jwt.sign({ userId: user.id, role: user.role }, process.env.SECRET_KEY as string, { expiresIn: '1h' });
    (await cookies()).set('token', token, {
        maxAge: 3600,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict"
    })
    return { success: true }
}

export const logout = async () => {
    (await cookies()).delete('token');
    return { success: true }
}

export const getRole = async () => {
    const token = (await cookies()).get('token');
    if (!token) {
        return "none";
    }
    try {
        const decoded = jwt.verify(token.value, process.env.SECRET_KEY as string) as { userId: string, role: string };
        return decoded.role as "member" | "admin";
    } catch (error) {
        if (error instanceof TokenExpiredError) {
            return "expired";
        }
        return "none";
    }
}

export const submitNewFunStuff = async (formData: FormData) => {
    if (await getRole() !== "admin") return { success: false, message: "Admin access required." };
    const year = String(formData.get("year") || "").trim();
    const desc = String(formData.get("desc") || "").trim();
    const tools = String(formData.get("tools") || "").trim();
    const category = formData.get("type")!;
    const keys = await redis.keys(`${category}:*`);
    const nextId = keys.reduce((max, key) => Math.max(max, parseInt(key.split(":")[1] || "0", 10) + 1), 0);
    const image = formData.get('image') as File;
    const imageBuffer = await image.arrayBuffer();
    const isMediaFile = /video\/|image\/gif/i.test(image.type);
    const imageBody = Buffer.from(imageBuffer);
    let sizeof: { width?: number, height?: number } = {};
    if (!isMediaFile) {
        sizeof = sizeOf(new Uint8Array(imageBuffer));
        if (!sizeof.width || !sizeof.height) {
            return { success: false, message: "Unable to confirm aspect ratio of image" }
        }
        if ((sizeof.width / sizeof.height) < (5 / 7) || (sizeof.width / sizeof.height) > (3 / 2)) {
            return { success: false, message: "Image aspect ratio too small/large" }
        }
    }
    try {
        const res = await s3.send(new PutObjectCommand({
            Bucket: Bucket,
            Key: `funstuff/${category}/${image.name}`,
            Body: imageBody,
            ContentType: image.type,
            ContentLength: image.size
        }));
        const { slugifyName } = await import("@/functions/db");
        const base = slugifyName(String(formData.get("name") || "exploration"));
        let slug = base;
        for (let i = 2; await redis.exists(`exploration:${slug}`); i++) slug = `${base.slice(0, 78)}-${i}`;
        logger('submitNewFunStuff', 'HSET', `${category}:${nextId}`);
        await redis.hset(`${category}:${nextId}`, {
            name: formData.get("name"),
            slug,
            ...(year ? { year } : {}),
            ...(desc ? { desc } : {}),
            ...(tools ? { tools } : {}),
            url: `https://juliette-portfolio-website.s3.ap-southeast-2.amazonaws.com/funstuff/${category}/${image.name}?versionID=${res.VersionId}`
        });
        await redis.set(`exploration:${slug}`, `${category}:${nextId}`);
    } catch (error) { 
        return { success: false, message: "Failed to upload image" }
    }
    return { success: true }
};

export const uploadNewProjectThumbnail = async (formData: FormData) => {
    if (await getRole() !== "admin") return { success: false, message: "Admin access required." };
    const id = formData.get("id") as string;
    const image = formData.get('image') as File;
    const imageBuffer = await image.arrayBuffer();
    const imageBody = Buffer.from(imageBuffer);
    try {
        const res = await s3.send(new PutObjectCommand({
            Bucket: Bucket,
            Key: `projects/${id}/${image.name}`,
            Body: imageBody,
            ContentType: image.type,
            ContentLength: image.size
        }));
        const versionId = res.VersionId;
        return { success: true, data: `https://juliette-portfolio-website.s3.ap-southeast-2.amazonaws.com/projects/${id}/${image.name}?versionID=${versionId}` };
    } catch (error) {
        return { success: false, message: "Failed to upload image", error: (error as Error).message }
    }
}

export const uploadNewProjectImage = async (formData: FormData) => {
    if (await getRole() !== "admin") return { success: false, message: "Admin access required." };
    const id = formData.get("id") as string;
    const image = formData.get('image') as File;
    const imageBuffer = await image.arrayBuffer();
    const imageBody = Buffer.from(imageBuffer);
    try {
        const res = await s3.send(new PutObjectCommand({
            Bucket: Bucket,
            Key: `projects/${id}/${image.name}`,
            Body: imageBody,
            ContentType: image.type,
            ContentLength: image.size
        }));
        const versionId = res.VersionId;
        return { success: true, data: `https://juliette-portfolio-website.s3.ap-southeast-2.amazonaws.com/projects/${id}/${image.name}?versionID=${versionId}` };
    } catch (error) {
        return { success: false, message: "Failed to upload image", error: (error as Error).message }
    }
}
export const createNewProject = async (formData: FormData) => {
    if (await getRole() !== "admin") return { success: false, message: "Admin access required." };
    const keys = await redis.keys("project:*");
    const nextId = keys.length;
    const projectKey = `project:${nextId}`;
    const id = formData.get("id") as string;
    const image = formData.get('image') as File;
    const imageBuffer = await image.arrayBuffer();
    const imageBody = Buffer.from(imageBuffer);
    const grid = formData.get("grid") as string === "true" ? true : false;
    try {
        const data: ProjectData['data'] = {
            main: {
                cover: {
                    image: "https://via.placeholder.com/800x800",
                    text: ""
                },
                body: {
                    grid: {
                        use: grid,
                        header: "",
                        text: "",
                        images: Array(4).fill(grid ? "https://via.placeholder.com/800x800": ""),
                    },
                    normal: Array(parseInt(formData.get("normal") as string)).fill({
                        header: "",
                        text: "",
                        image: "https://via.placeholder.com/800x800"
                    })
                }
            },
            sidebar: {
                "project-type": ["placeholder"],
                team: ["placeholder"],
                skillset: ["placeholder"],
                approach: ["placeholder"],
            }
        }
        const res = await s3.send(new PutObjectCommand({
            Bucket: Bucket,
            Key: `projects/${id}/${image.name}`,
            Body: imageBody,
            ContentType: image.type,
            ContentLength: image.size
        }));
        logger('createNewProject', 'HMSET', projectKey);
        await redis.hmset(projectKey, {
            "name": formData.get("name"),
            "year": formData.get("year"),
            "desc": formData.get("desc"),
            "id": id,
            "image": `https://juliette-portfolio-website.s3.ap-southeast-2.amazonaws.com/projects/${id}/${image.name}?versionID=${res.VersionId}`,
            "access": formData.get("access"),
            "data": JSON.stringify(data).replaceAll("\"", "&quot")
        });
        await redis.set(id, projectKey);
        return { success: true, message: id };
    } catch (error) {
        return { success: false, message: "Failed to create new project" };
    }
}
export const submitContactForm = async (formData : FormData) => {
    const resend = new Resend(process.env.RESEND_API_KEY)
    const response = {
        name: formData.get("name") as string,
        email: formData.get("email") as string,
        message: formData.get("message") as string
    }
    if (!response.email.match(/^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/g)) {
        return { success: false, message: "email invalid"}
    }
    let fromEmail = "onboarding@resend.dev"
    if (process.env.NODE_ENV === "production") {
        fromEmail = "hi.juliette@alldigitalfuture.com"
    }
    try {
        await resend.emails.send({
            from: `Contact Form <${fromEmail}>`,
            to: [process.env.CONTACT_FORM_EMAIL_ENDPOINT!],
            subject: "Message from contact form",
            react: emailTemplate(response),
            text: ""
        });
    } catch (error) {
        return { success: false, message: "email failed to send"}
    }
    return { success: true };
}

function getHostname() {
    if (process.env.NODE_ENV === "development") {
        return "localhost:3000";
    }
    if (process.env.VERCEL_ENV === "production") {
        return process.env.VERCEL_PROJECT_PRODUCTION_URL;
    }
    return process.env.VERCEL_BRANCH_URL;
}

import { parseHTML } from "linkedom";

export const prefetchImagesForURL = async (href: string) => {
    const schema = process.env.NODE_ENV === "development" ? "http" : "https";
    const host = getHostname();
    if (!host) {
        return { ok: false, images: [] };
    }

    const images: { srcset: string | null, sizes: string | null, src: string, alt: string | null, loading: string | null, type?: string }[] = [];

    const cleanHref = href.startsWith("/") ? href : `/${href}`;
    // Only portfolio content pages may be prefetched.
    if (!/^\/(case-stories|explorations)(\/|$)/.test(cleanHref)) {
        return { ok: false, images: [] };
    }
    const url = `${schema}://${host}${cleanHref}`;
    // Render the target page as an internal member so media is present even when the
    // visitor has not signed in yet; only media URLs are returned, never page content.
    const internalToken = jwt.sign({ userId: "prefetch", role: "member" }, process.env.SECRET_KEY as string, { expiresIn: "2m" });
    const response = await fetch(url, { headers: { cookie: `token=${internalToken}` }, cache: "no-store" });
    if (!response.ok) {
        return { ok: false, images: [] };
    }
    const body = await response.text();
    const { document } = parseHTML(body);
    const imgs = Array.from(document.querySelectorAll("main img"))
        .map((img) => ({
            srcset: img.getAttribute("srcset") || img.getAttribute("srcSet"), // Linkedom is case-sensitive
            sizes: img.getAttribute("sizes"),
            src: img.getAttribute("src") as string,
            alt: img.getAttribute("alt"),
            loading: img.getAttribute("loading"),
        }))
        .filter((img) => img.src);
    images.push(...imgs);

    const videos = Array.from(document.querySelectorAll("main video[src]"))
        .map((video) => ({
            src: video.getAttribute("src") as string,
            srcset: null,
            sizes: null,
            alt: video.getAttribute("aria-label"),
            loading: null,
            type: "video",
        }))
        .filter((video) => video.src);
    images.push(...videos);

    // Videos render client-side after hydration; their placeholder anchors carry the URL.
    const placeholderVideos = Array.from(document.querySelectorAll("main .story-video-placeholder a[href]"))
        .map((anchor) => ({
            src: anchor.getAttribute("href") as string,
            srcset: null,
            sizes: null,
            alt: null,
            loading: null,
            type: "video",
        }))
        .filter((video) => video.src);
    images.push(...placeholderVideos);

    return {
        ok: true,
        images,
    }
}

// The magic-key field accepts member and administrator passwords.
export const loginWithMagicKey = async (formData: FormData) => {
    const password = formData.get("password");
    if (typeof password !== "string" || !password || password.length > 256) {
        return { success: false, message: "Please enter your magic key." };
    }
    const requestHeaders = await headers();
    const address = requestHeaders.get("x-vercel-forwarded-for") || requestHeaders.get("x-forwarded-for") || "local";
    const bucket = createHash("sha256").update(address.split(",")[0].trim()).digest("hex");
    const attemptKey = `magic-key-attempts:${bucket}`;
    const attempts = await redis.incr(attemptKey);
    if (attempts === 1) await redis.expire(attemptKey, 900);
    if (attempts > 10) return { success: false, message: "Too many attempts. Please try again in 15 minutes." };
    const users = await redis.lrange<string>("users", 0, -1);
    for (const username of users) {
        const user = await redis.hgetall<User>(username);
        if ((user?.role !== "member" && user?.role !== "admin") || typeof user.hash !== "string") continue;
        if (!(await bcrypt.compare(password, user.hash))) continue;
        const token = jwt.sign({ userId: username, role: user.role }, process.env.SECRET_KEY as string, { expiresIn: "1h" });
        (await cookies()).set("token", token, { maxAge: 3600, httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/" });
        await redis.del(attemptKey);
        return { success: true };
    }
    return { success: false, message: "That key didn’t work. Please try again." };
};
