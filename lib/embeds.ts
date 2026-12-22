export type EmbedProvider = "figma";

export interface ResolvedEmbed {
    provider: EmbedProvider;
    embedUrl: string;
    sourceUrl: string;
    title?: string;
    posterUrl?: string;
    width?: number;
    height?: number;
}

export type EmbedResult = { success: true; data: ResolvedEmbed } | { success: false; message: string };

function decodeHtml(value: string) {
    return value
        .replace(/&#x2F;|&#47;/gi, "/")
        .replace(/&amp;/g, "&")
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&#x27;/g, "'")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">");
}

function isFigmaHost(hostname: string) {
    return hostname === "figma.com" || hostname.endsWith(".figma.com");
}

const embedFrameHosts = new Set(["embed.figma.com", "www.figma.com"]);

/** Hosts currently allowed to render inside the case-story/exploration iframe. */
export function safeEmbedUrl(value: string) {
    try {
        const url = new URL(value);
        return url.protocol === "https:" && embedFrameHosts.has(url.hostname);
    } catch {
        return false;
    }
}

function parseFigmaLink(input: string): { url: URL } | { message: string } {
    let url: URL;
    try {
        url = new URL(input.trim());
    } catch {
        return { message: "Enter a valid Figma link." };
    }
    if (url.protocol !== "https:") return { message: "Figma links must use https." };
    if (!isFigmaHost(url.hostname)) return { message: "Only Figma links are supported right now." };
    const kind = url.pathname.split("/")[1];
    if (kind !== "proto" && kind !== "slides" && kind !== "deck") {
        return { message: "Use a Figma prototype or Slides link (/proto/, /slides/ or /deck/), not a design-file link." };
    }
    return { url };
}

async function resolveFigma(input: string): Promise<EmbedResult> {
    const parsed = parseFigmaLink(input);
    if ("message" in parsed) return { success: false, message: parsed.message };

    // Drop presentation-only params (share token, viewport, sidebar) so the embed is stable.
    const source = new URL(parsed.url.toString());
    for (const key of ["t", "p", "viewport", "show-proto-sidebar"]) source.searchParams.delete(key);
    // Figma serves Slides embeds in presentation view at /deck; oEmbed follows the URL path.
    const embedSource = new URL(source.toString());
    if (embedSource.pathname.startsWith("/slides/")) embedSource.pathname = embedSource.pathname.replace(/^\/slides\//, "/deck/");
    const isSlides = embedSource.pathname.startsWith("/deck/");
    const directEmbed = (): EmbedResult => {
        const embed = new URL(embedSource.toString());
        embed.hostname = "embed.figma.com";
        embed.searchParams.set("embed-host", "oembed");
        embed.searchParams.set("theme", "light");
        const slug = embedSource.pathname.split("/")[3] || "";
        let title = slug.replace(/-+/g, " ").trim();
        try { title = decodeURIComponent(title); } catch { /* keep the slug text */ }
        return {
            success: true,
            data: {
                provider: "figma",
                embedUrl: embed.toString(),
                sourceUrl: source.toString(),
                title: title || undefined,
                width: 800,
                height: 450,
            },
        };
    };

    try {
        const endpoint = new URL("https://www.figma.com/api/oembed");
        endpoint.searchParams.set("url", embedSource.toString());
        const response = await fetch(endpoint, {
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) {
            if (isSlides) return directEmbed();
            return { success: false, message: "Figma did not return a preview for this link. Check that the link is public." };
        }
        const data = await response.json() as {
            title?: unknown;
            html?: unknown;
            thumbnail_url?: unknown;
            width?: unknown;
            height?: unknown;
        };
        const html = typeof data.html === "string" ? data.html : "";
        const src = html.match(/src\s*=\s*["']([^"']+)["']/i)?.[1];
        if (!src) return isSlides ? directEmbed() : { success: false, message: "Figma did not return an embed for this link." };

        let embed: URL;
        try {
            embed = new URL(decodeHtml(src));
        } catch {
            return isSlides ? directEmbed() : { success: false, message: "Figma returned an invalid embed URL." };
        }
        if (embed.protocol !== "https:" || !embedFrameHosts.has(embed.hostname)) {
            return isSlides ? directEmbed() : { success: false, message: "Figma returned an unexpected embed URL." };
        }

        let posterUrl: string | undefined;
        if (typeof data.thumbnail_url === "string") {
            try {
                const poster = new URL(data.thumbnail_url);
                if (poster.protocol === "https:" && isFigmaHost(poster.hostname)) posterUrl = poster.toString();
            } catch {
                // Missing thumbnails are fine; the gallery has a fallback tile.
            }
        }

        return {
            success: true,
            data: {
                provider: "figma",
                embedUrl: embed.toString(),
                sourceUrl: source.toString(),
                title: typeof data.title === "string" ? data.title : undefined,
                posterUrl,
                width: typeof data.width === "number" ? data.width : undefined,
                height: typeof data.height === "number" ? data.height : undefined,
            },
        };
    } catch {
        if (isSlides) return directEmbed();
        return { success: false, message: "Could not reach Figma to resolve that link." };
    }
}

/**
 * Resolve a Figma prototype or Slides link into an iframe URL plus optional metadata.
 * Additional tools can be added as provider branches here and to the CSP frame-src list.
 */
export async function resolveEmbed(input: string): Promise<EmbedResult> {
    const trimmed = input.trim();
    if (!trimmed) return { success: false, message: "Paste a Figma link." };

    let url: URL;
    try {
        url = new URL(trimmed);
    } catch {
        return { success: false, message: "Enter a valid Figma link." };
    }
    if (isFigmaHost(url.hostname)) return resolveFigma(trimmed);
    return { success: false, message: "This link is not supported yet. Figma prototype and Slides links are supported now." };
}
