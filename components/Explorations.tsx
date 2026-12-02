"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { FunStuffData } from "@/app/explorations/page-client";
import PortfolioShell from "./PortfolioShell";

export type GalleryImage = { url: string; name: string; id: string; slug?: string };

type CategoryKey = "all" | "photography" | "interaction" | "craft" | "sketchbook";

const categories: { key: CategoryKey; label: string; helper?: string }[] = [
    { key: "all", label: "All" },
    { key: "photography", label: "Photography" },
    { key: "interaction", label: "Interaction" },
    { key: "craft", label: "Finished Objects", helper: "Crochet and other makes" },
    { key: "sketchbook", label: "Sketchbook" },
];

function tileContent(item: GalleryImage, index: number) {
    return <>
        {/\.mp4$/i.test(item.url)
            ? <video className="exploration-media" src={item.url} autoPlay muted loop playsInline aria-label={item.name} />
            : <Image className="exploration-media" src={item.url} alt={item.name} fill sizes="(max-width:800px) 45vw, 400px" priority={index < 5} />}
        <span className="exploration-shade" aria-hidden="true" />
        <span className="exploration-caption">
            <span className="exploration-caption-title m-regular">{item.name}</span>
        </span>
    </>;
}

export default function Explorations({ data, admin }: { data: FunStuffData; admin: boolean }) {
    const [category, setCategory] = useState<CategoryKey>("all");
    // const [view, setView] = useState<"grid" | "index">("grid"); // Index view hidden per review — design exists but no mockup

    const images = useMemo(() => {
        const keys = category === "all" ? ["photography", "interaction", "craft", "sketchbook"] : [category];
        return keys.flatMap(key => (data[key as keyof FunStuffData] || []).filter((item): item is GalleryImage => !!item?.url));
    }, [data, category]);

    const hrefFor = (item: GalleryImage) => item.slug ? `/explorations/${item.slug}` : null;

    const categoryOf = useMemo(() => {
        const map = new Map<string, string>();
        for (const { key, label } of categories.filter(item => item.key !== "all")) {
            for (const item of data[key as keyof FunStuffData] || []) if (item?.id) map.set(item.id, label);
        }
        return map;
    }, [data]);

    return <PortfolioShell title="Explorations" tools={admin && <Link className="m-regular" href="/explorations?edit=true">Edit explorations</Link>}>
        <div className="exploration-layout">
            {images.length ? <div className="exploration-scroll">
                <div className="exploration-grid" id="exploration-gallery" aria-label={categories.find(item => item.key === category)?.label}>
                    {images.map((item, index) => {
                        const href = hrefFor(item);
                        return href
                            ? <Link className="exploration-tile" key={item.id} href={href} aria-label={`View ${item.name}`} style={{ viewTransitionName: `exploration-${item.slug}` }}>
                                {tileContent(item, index)}
                            </Link>
                            : <div className="exploration-tile" key={item.id}>
                                {tileContent(item, index)}
                            </div>;
                    })}
                </div>
            </div> : <p className="exploration-empty l-regular" id="exploration-gallery" role="status">New explorations are on their way.</p>}
            {/* Index view (commented out per review — no Figma mockup yet):
            <ol className="exploration-index" id="exploration-gallery">
                {images.map((item, index) => <li key={item.id}>
                    <Link className="exploration-index-row h5" href={hrefFor(item) || "#"}>
                        <span className="exploration-index-number">{String(index + 1).padStart(2, "0")}</span>
                        <span className="exploration-index-name">{item.name}</span>
                        <span className="exploration-caption-meta s-regular">{categoryOf.get(item.id)}</span>
                    </Link>
                </li>)}
            </ol>
            */}
            <aside className="exploration-sidebar">
                <nav className="exploration-filters" aria-label="Exploration categories">
                    {categories.map(item => <button
                        className="exploration-filter h5"
                        key={item.key}
                        aria-pressed={category === item.key}
                        onClick={() => setCategory(item.key)}
                    >
                        <span className="exploration-filter-label">{item.label}</span>
                        {item.helper && <span className="exploration-filter-helper s-regular">{item.helper}</span>}
                    </button>)}
                </nav>
            </aside>
        </div>
    </PortfolioShell>;
}
