"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HeaderComponent, FooterComponent } from "@/components/index";

export interface ExplorationItemData { slug: string; name: string; url: string; category: string }

const isVideo = (url: string) => /\.(mp4|webm)$/i.test(url);

export const ExplorationItem = ({ item, categoryLabel, prev, next, counter }: {
    item: ExplorationItemData;
    categoryLabel: string;
    prev: ExplorationItemData | null;
    next: ExplorationItemData | null;
    counter: { current: number; total: number };
}) => {
    const router = useRouter();

    useEffect(() => {
        const handler = (event: KeyboardEvent) => {
            if (event.key === "ArrowLeft" && prev) router.push(`/fun-stuff/${prev.slug}`);
            if (event.key === "ArrowRight" && next) router.push(`/fun-stuff/${next.slug}`);
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, [prev, next, router]);

    const badge = isVideo(item.url) ? "Video" : item.category === "interaction" ? "Interactive" : null;

    return <main className="flex flex-col items-center justify-between overflow-x-clip">
        <div className="w-screen relative flex flex-col">
            <HeaderComponent />
            <section className="exploration-item">
                <div className="exploration-item-stage" style={{ viewTransitionName: `exploration-${item.slug}` }}>
                    {isVideo(item.url)
                        ? <video src={item.url} controls autoPlay muted loop playsInline aria-label={item.name} />
                        : item.category === "interaction" && !/\.(jpe?g|png|gif|webp|avif)$/i.test(item.url)
                            ? <iframe src={item.url} title={item.name} allowFullScreen />
                            : <Image src={item.url} alt={item.name} width={1200} height={1600} sizes="(max-width:800px) 92vw, 900px" priority unoptimized={item.category === "interaction"} />}
                </div>
                <div className="exploration-item-meta">
                    <div>
                        {badge && <span className={`exploration-badge s-regular${badge === "Interactive" ? " is-interactive" : ""}`}>{badge}</span>}
                        <h2 className="exploration-item-title">{item.name}</h2>
                        <p className="exploration-item-category s-regular">{categoryLabel}</p>
                    </div>
                    <nav className="exploration-item-nav" aria-label="Item navigation">
                        {prev
                            ? <Link className="exploration-item-nav-link m-regular" href={`/fun-stuff/${prev.slug}`} aria-label="Previous item">← Previous</Link>
                            : <span />}
                        <span className="photo-count"><h5>{String(counter.current).padStart(2, "0")}</h5><h5>{String(counter.total).padStart(2, "0")}</h5></span>
                        {next
                            ? <Link className="exploration-item-nav-link m-regular" href={`/fun-stuff/${next.slug}`} aria-label="Next item">Next →</Link>
                            : <span />}
                    </nav>
                </div>
            </section>
            <FooterComponent />
        </div>
    </main>;
};
