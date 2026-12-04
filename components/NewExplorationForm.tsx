"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import PortfolioShell from "./PortfolioShell";
import { submitNewFunStuff } from "@/functions/actions";

const categories = [
    { key: "photography", label: "Photography" },
    { key: "interaction", label: "Interaction" },
    { key: "craft", label: "Textiles" },
    { key: "sketchbook", label: "Sketchbook" },
];

export default function NewExplorationForm() {
    const router = useRouter();
    const [category, setCategory] = useState(categories[3].key);
    const [file, setFile] = useState<File | null>(null);
    const [name, setName] = useState("");
    const [year, setYear] = useState("");
    const [desc, setDesc] = useState("");
    const [tools, setTools] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const submit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");
        if (!file) {
            setError("Choose a file to upload.");
            return;
        }
        setBusy(true);
        const formData = new FormData();
        formData.append("type", category);
        formData.append("name", name);
        formData.append("year", year);
        formData.append("desc", desc);
        formData.append("tools", tools);
        formData.append("image", file);
        const result = await submitNewFunStuff(formData);
        setBusy(false);
        if (result.success) {
            router.push("/explorations?edit=true");
        } else {
            setError(result.message || "Upload failed.");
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
                        <select value={category} onChange={event => setCategory(event.target.value)}>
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
                <label className="s-regular">Media
                    <span className="exploration-form-file">
                        <input type="file" accept="image/png,image/jpeg,image/gif,image/webp,video/mp4" onChange={event => setFile(event.target.files?.[0] ?? null)} required />
                    </span>
                </label>
                {error && <p className="m-regular exploration-form-error" role="alert">{error}</p>}
                <div className="exploration-form-actions">
                    <button className="l-regular admin-button admin-primary" type="submit" disabled={busy}>{busy ? "Uploading…" : "Upload exploration"}</button>
                </div>
            </form>
        </div>
    </PortfolioShell>;
}
