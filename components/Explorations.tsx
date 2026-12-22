"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { FunStuffData } from "@/app/explorations/page-client";
import PortfolioShell from "./PortfolioShell";
import FullScreenImageComponent, { type LightboxItem } from "./FullScreenImageComponent";
import { AdminIcon } from "./AdminControls";

export type GalleryImage = { url: string; name: string; id: string; slug?: string; year?: string; desc?: string; tools?: string; embed?: string; poster?: string; provider?: string };

type CategoryKey = "photography" | "interaction" | "craft" | "sketchbook";

const categories: { key: CategoryKey; label: string }[] = [
    { key: "photography", label: "Photography" },
    { key: "interaction", label: "Interaction" },
    { key: "craft", label: "Textiles" },
    { key: "sketchbook", label: "Sketchbook" },
];

export default function Explorations({ data, admin }: { data: FunStuffData; admin: boolean }) {
    const [category, setCategory] = useState<CategoryKey>(() => (categories.find(({ key }) => (data[key]?.length ?? 0) > 0))?.key ?? "photography");
    const [filtersOpen, setFiltersOpen] = useState(true);
    const [viewer, setViewer] = useState<number | null>(null);

    const images = useMemo(() => (data[category] || []).filter((item): item is GalleryImage => !!item?.url), [data, category]);

    return <PortfolioShell>
        <div className="exploration-layout">
            {admin && <div className="case-admin-toolbar exploration-admin-toolbar">
                <Link className="l-regular admin-button admin-primary" href="/new?type=funstuff">New Exploration<AdminIcon name="new-page" /></Link>
                <Link className="l-regular admin-button" href="/explorations?edit=true">Edit<AdminIcon name="edit" /></Link>
            </div>}
            <div className="exploration-header">
                <h2 className="portfolio-title exploration-heading">Explorations</h2>
                <button
                    className="exploration-filter-button"
                    aria-expanded={filtersOpen}
                    aria-controls="exploration-filter-list"
                    aria-label="Toggle category filters"
                    onClick={() => setFiltersOpen(open => !open)}
                >
                    <svg className="exploration-filter-icon" width="14" height="10" viewBox="0 0 14 10" aria-hidden="true" focusable="false">
                        <path d="M0 1h14M2.5 5h9M5 9h4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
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
                    const isEmbed = !!item.embed;
                    const media = isEmbed
                        ? item.poster
                            ? <span className="exploration-tile-embed-preview">
                                <Image className="exploration-embed-poster" src={item.poster} alt="" width={640} height={1386} sizes="(max-width:1024px) 92vw, 419px" priority={index < 3} />
                            </span>
                            : <span className="exploration-tile-placeholder" aria-hidden="true">
                                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2.5" width="14" height="19" rx="3" /><path d="M9 7h6M9 11h6" /></svg>
                            </span>
                        : /\.(mp4|webm)(\?|$)/i.test(item.url)
                            ? <video className="exploration-media" src={item.url} autoPlay muted loop playsInline aria-label={item.name} />
                            : <Image className="exploration-media" src={item.url} alt={item.name} width={840} height={1120} sizes="(max-width:1024px) 92vw, 419px" priority={index < 3} style={{ width: "100%", height: "auto" }} unoptimized={/\.gif(\?|$)/i.test(item.url)} />;
                    return <button className={`exploration-tile${isEmbed ? " is-interactive" : ""}`} key={item.id} onClick={() => setViewer(index)} aria-label={isEmbed ? `View interactive prototype ${item.name}` : `View ${item.name}`}>
                        {media}
                        {isEmbed && <span className="exploration-tile-badge s-regular"><svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1l8 5-8 5V1z" fill="currentColor" /></svg>Interactive</span>}
                    </button>;
                })}
            </div> : <p className="exploration-empty l-regular" id="exploration-gallery" role="status">New explorations are on their way.</p>}
            {viewer !== null && <FullScreenImageComponent items={images.map(item => ({ url: item.url, name: item.name, year: item.year, category, desc: item.desc, tools: item.tools, embed: item.embed, provider: item.provider })) as LightboxItem[]} index={viewer} close={() => setViewer(null)} />}
        </div>
    </PortfolioShell>;
}
