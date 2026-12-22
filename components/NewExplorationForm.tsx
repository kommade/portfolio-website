"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import PortfolioShell from "./PortfolioShell";
import { submitNewFunStuff } from "@/functions/actions";
import { createMediaUpload } from "@/functions/media-actions";
import { validateMedia, type MediaKind } from "@/lib/media";

const categories = [
    { key: "photography", label: "Photography" },
    { key: "interaction", label: "Interaction" },
    { key: "craft", label: "Textiles" },
    { key: "sketchbook", label: "Sketchbook" },
];

const uploadKind = (file: File): MediaKind => file.type.startsWith("video/") ? "video" : "image";

export default function NewExplorationForm() {
    const router = useRouter();
    const [category, setCategory] = useState(categories[3].key);
    const [source, setSource] = useState<"file" | "link">("file");
    const [link, setLink] = useState("");
    const [name, setName] = useState("");
    const [year, setYear] = useState("");
    const [desc, setDesc] = useState("");
    const [tools, setTools] = useState("");
    const [mediaUrl, setMediaUrl] = useState("");
    const [mediaName, setMediaName] = useState("");
    const [progress, setProgress] = useState<number | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const request = useRef<XMLHttpRequest | null>(null);
    const usesLink = category === "interaction" && source === "link";

    // Files upload straight to S3 with a signed policy, so large videos do not hit
    // the server-action request-body limit.
    const uploadFile = async (file: File) => {
        setError("");
        setMediaUrl("");
        const kind = uploadKind(file);
        try { validateMedia(kind, file.type, file.size); } catch (err) { setError((err as Error).message); return; }
        setMediaName(file.name);
        setProgress(0);
        try {
            const signed = await createMediaUpload(kind, file.type, file.size);
            if (!signed.success) throw new Error(signed.message);
            const form = new FormData();
            Object.entries(signed.fields).forEach(([key, value]) => form.append(key, value));
            form.append("file", file);
            await new Promise<void>((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                request.current = xhr;
                xhr.open("POST", signed.url);
                xhr.upload.onprogress = event => { if (event.lengthComputable) setProgress(Math.round(event.loaded / event.total * 100)); };
                xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error("Upload failed. Check the file and try again."));
                xhr.onerror = () => reject(new Error("Upload could not connect. Try again."));
                xhr.onabort = () => reject(new Error("Upload cancelled."));
                xhr.send(form);
            });
            setMediaUrl(signed.publicUrl);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Upload failed.");
            setMediaName("");
        } finally {
            request.current = null;
            setProgress(null);
        }
    };

    const submit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");
        if (usesLink ? !link.trim() : !mediaUrl) {
            setError(usesLink ? "Paste a Figma link first." : "Wait for the media upload to finish first.");
            return;
        }
        setBusy(true);
        const formData = new FormData();
        formData.append("type", category);
        formData.append("name", name);
        formData.append("year", year);
        formData.append("desc", desc);
        formData.append("tools", tools);
        if (usesLink) formData.append("link", link.trim());
        else formData.append("url", mediaUrl);
        const result = await submitNewFunStuff(formData);
        setBusy(false);
        if (result.success) {
            router.push("/explorations?edit=true");
        } else {
            setError(result.message || "Save failed.");
        }
    };

    return <PortfolioShell>
        <div className="exploration-form">
            <h1 className="portfolio-title exploration-form-title">New Exploration</h1>
            <form className="exploration-form-fields" onSubmit={submit}>
                <label className="s-regular">Name
                    <input value={name} onChange={event => setName(event.target.value)} required maxLength={120} />
                </label>
                <div className="exploration-form-row">
                    <label className="s-regular">Year
                        <input value={year} onChange={event => setYear(event.target.value)} inputMode="numeric" pattern="\d{4}" title="4-digit year, e.g. 2024" placeholder="2024" />
                    </label>
                    <label className="s-regular">Category
                        <select value={category} onChange={event => { setCategory(event.target.value); setError(""); if (event.target.value !== "interaction") setSource("file"); }}>
                            {categories.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
                        </select>
                    </label>
                </div>
                <label className="s-regular">About
                    <textarea value={desc} onChange={event => setDesc(event.target.value)} rows={4} placeholder="A short note on what this is, why you made it and what you learnt along the way." />
                </label>
                <label className="s-regular">Made with
                    <textarea value={tools} onChange={event => setTools(event.target.value)} rows={2} placeholder="Tools or materials" />
                </label>
                {category === "interaction" && <div className="s-regular exploration-form-source">
                    <span>Interaction source</span>
                    <div className="exploration-form-toggle" role="group" aria-label="Interaction source">
                        <button type="button" className={source === "file" ? "is-active" : ""} aria-pressed={source === "file"} onClick={() => setSource("file")}>Upload file</button>
                        <button type="button" className={source === "link" ? "is-active" : ""} aria-pressed={source === "link"} onClick={() => setSource("link")}>Figma link</button>
                    </div>
                </div>}
                {usesLink ? <label className="s-regular">Figma link
                    <input type="url" value={link} onChange={event => setLink(event.target.value)} placeholder="https://www.figma.com/proto/... or .../slides/..." required />
                    <span className="exploration-form-hint">Paste a Figma prototype or Slides link (Share &gt; Copy link). The first frame becomes the preview image.</span>
                </label> : <div className="s-regular">Media
                    <span className="exploration-form-file">
                        <label className="admin-button">
                            {progress === null ? (mediaUrl ? "Replace file" : "Choose file") : `Uploading ${progress}%`}
                            <input type="file" disabled={progress !== null} accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm" onChange={event => { const file = event.target.files?.[0]; if (file) void uploadFile(file); event.target.value = ""; }} />
                        </label>
                        {progress !== null && <progress value={progress} max={100} aria-label="Upload progress" />}
                        <span className="exploration-form-filename">{mediaUrl ? mediaName : "JPG, PNG, WebP, GIF, AVIF, MP4 or WebM"}</span>
                    </span>
                </div>}
                {error && <p className="m-regular exploration-form-error" role="alert">{error}</p>}
                <div className="exploration-form-actions">
                    <button className="l-regular admin-button admin-primary" type="submit" disabled={busy || (usesLink ? !link.trim() : !mediaUrl)}>{busy ? "Saving…" : usesLink ? "Save exploration" : "Upload exploration"}</button>
                </div>
            </form>
        </div>
    </PortfolioShell>;
}
