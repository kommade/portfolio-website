"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HeaderComponent, FooterComponent } from "@/components/index";

export interface ExplorationItemData { slug: string; name: string; url: string; category: string; year: string; desc: string; tools: string; process: string[]; embed?: string; provider?: string }
export interface ExplorationNeighbor { slug: string; name: string; url: string }

const isVideo = (url: string) => /\.(mp4|webm)$/i.test(url);

export const ExplorationItem = ({ item, categoryLabel, prev, next, counter }: {
    item: ExplorationItemData;
    categoryLabel: string;
    prev: ExplorationNeighbor | null;
    next: ExplorationNeighbor | null;
    counter: { current: number; total: number };
}) => {
    const router = useRouter();
    const stageRef = useRef<HTMLDivElement>(null);
    // Photography items use the minimal viewer (image + caption only); other categories show About / Made With.
    const showContext = item.category !== "photography" && !!(item.desc || item.tools);

    useEffect(() => {
        const handler = (event: KeyboardEvent) => {
            if (event.key === "Escape") router.push("/explorations");
            if (event.key === "ArrowUp" && prev) router.push(`/explorations/${prev.slug}`);
            if (event.key === "ArrowDown" && next) router.push(`/explorations/${next.slug}`);
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, [prev, next, router]);

    return <main className="flex flex-col items-center justify-between overflow-x-clip">
        <div className="w-screen relative flex flex-col">
            <HeaderComponent />
            <section className="exploration-viewer">
                <button className="exploration-viewer-close" aria-label="Close and return to explorations" onClick={() => router.push("/explorations")}>
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                </button>
                <div className={`exploration-viewer-main${showContext ? "" : " is-minimal"}`}>
                    <div className="exploration-viewer-media-col">
                        <div ref={stageRef} className="exploration-item-stage" style={{ viewTransitionName: `exploration-${item.slug}` }}>
                            {item.embed
                                ? <iframe className="exploration-viewer-embed" src={item.embed} title={item.name} allowFullScreen />
                                : isVideo(item.url)
                                    ? <video src={item.url} controls autoPlay muted loop playsInline aria-label={item.name} />
                                    : item.category === "interaction" && !/\.(jpe?g|png|gif|webp|avif)$/i.test(item.url)
                                        ? <iframe src={item.url} title={item.name} allowFullScreen />
                                        : <Image src={item.url} alt={item.name} width={892} height={594} sizes="(max-width:1024px) 92vw, 892px" priority unoptimized={/\.gif(\?|$)/i.test(item.url)} className="exploration-viewer-image" />}
                            <button className="exploration-item-fullscreen s-regular" onClick={() => {
                                const stage = stageRef.current;
                                if (!stage) return;
                                if (document.fullscreenElement) document.exitFullscreen();
                                else stage.requestFullscreen?.();
                            }} aria-label="Open full screen">⛶ Full screen</button>
                        </div>
                        <p className="exploration-viewer-caption s-regular">{item.name}</p>
                    </div>
                    {showContext && <aside className="exploration-item-context">
                        {item.desc && <>
                            <h4 className="h6">About</h4>
                            <p className="s-regular">{item.desc}</p>
                        </>}
                        {item.tools && <>
                            <h4 className="h6">Made With</h4>
                            <p className="s-regular">{item.tools}</p>
                        </>}
                    </aside>}
                </div>
                <nav className="exploration-viewer-nav" aria-label="Item navigation">
                    <button aria-label="Previous item" disabled={!prev} onClick={() => prev && router.push(`/explorations/${prev.slug}`)}>
                        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                    <div className="exploration-viewer-count">
                        <h4 className="exploration-viewer-count-current">{String(counter.current).padStart(2, "0")}</h4>
                        <hr />
                        <h4 className="exploration-viewer-count-total">{String(counter.total).padStart(2, "0")}</h4>
                    </div>
                    <button aria-label="Next item" disabled={!next} onClick={() => next && router.push(`/explorations/${next.slug}`)}>
                        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                </nav>
            </section>
            <FooterComponent />
        </div>
    </main>;
};
