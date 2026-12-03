"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { FunStuffData } from "@/app/explorations/page-client";
import PortfolioShell from "./PortfolioShell";
import FullScreenImageComponent from "./FullScreenImageComponent";

export type GalleryImage = { url: string; name: string; id: string; slug?: string };

type CategoryKey = "photography" | "interaction" | "craft" | "sketchbook";

const categories: { key: CategoryKey; label: string }[] = [
    { key: "photography", label: "Photography" },
    { key: "interaction", label: "Interaction" },
    { key: "craft", label: "Textiles" },
    { key: "sketchbook", label: "Sketchbook" },
];

export default function Explorations({ data, admin }: { data: FunStuffData; admin: boolean }) {
    const [category, setCategory] = useState<CategoryKey>("photography");
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [viewer, setViewer] = useState<number | null>(null);

    const images = useMemo(() => (data[category] || []).filter((item): item is GalleryImage => !!item?.url), [data, category]);

    return <PortfolioShell tools={admin && <Link className="m-regular" href="/explorations?edit=true">Edit explorations</Link>}>
        <div className="exploration-layout">
            <div className="exploration-header">
                <h2 className="portfolio-title exploration-heading">Explorations</h2>
                <button
                    className="exploration-filter-button"
                    aria-expanded={filtersOpen}
                    aria-controls="exploration-filter-list"
                    aria-label="Toggle category filters"
                    onClick={() => setFiltersOpen(open => !open)}
                >
                    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                        <path d="M2 5h16M4.5 10h11M7 15h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                    </svg>
                </button>
            </div>
            {filtersOpen && <nav className="exploration-filter-tags" id="exploration-filter-list" aria-label="Exploration categories">
                {categories.map(item => <button
                    className={`exploration-filter-tag s-regular${category === item.key ? " is-selected" : ""}`}
                    key={item.key}
                    aria-pressed={category === item.key}
                    onClick={() => setCategory(item.key)}
                >{item.label}</button>)}
            </nav>}
            {images.length ? <div className="exploration-masonry" id="exploration-gallery" aria-label={categories.find(item => item.key === category)?.label}>
                {images.map((item, index) => {
                    const media = /\.mp4$/i.test(item.url)
                        ? <video className="exploration-media" src={item.url} autoPlay muted loop playsInline aria-label={item.name} />
                        : <Image className="exploration-media" src={item.url} alt={item.name} width={840} height={1120} sizes="(max-width:1024px) 92vw, 419px" priority={index < 3} style={{ width: "100%", height: "auto" }} unoptimized={/\.gif$/i.test(item.url)} />;
                    return <button className="exploration-tile" key={item.id} onClick={() => setViewer(index)} aria-label={`View ${item.name}`}>{media}</button>;
                })}
            </div> : <p className="exploration-empty l-regular" id="exploration-gallery" role="status">New explorations are on their way.</p>}
            {viewer !== null && <FullScreenImageComponent images={images.map(item => item.url)} index={viewer} close={() => setViewer(null)} />}
        </div>
    </PortfolioShell>;
}
