"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { HeaderComponent, FooterComponent } from "@/components/index";

export interface ExplorationItemData { slug: string; name: string; url: string; category: string; year: string; desc: string; tools: string; process: string[] }
export interface ExplorationNeighbor { slug: string; name: string; url: string }

const isVideo = (url: string) => /\.(mp4|webm)$/i.test(url);
const isGif = (url: string) => /\.gif$/i.test(url);

export const ExplorationItem = ({ item, categoryLabel, prev, next }: {
    item: ExplorationItemData;
    categoryLabel: string;
    prev: ExplorationNeighbor | null;
    next: ExplorationNeighbor | null;
}) => {
    const router = useRouter();
    const stageRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handler = (event: KeyboardEvent) => {
            if (event.key === "Escape") router.push("/explorations");
            if (event.key === "ArrowLeft" && prev) router.push(`/explorations/${prev.slug}`);
            if (event.key === "ArrowRight" && next) router.push(`/explorations/${next.slug}`);
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, [prev, next, router]);

    const badge = isVideo(item.url) ? "Video" : item.category === "interaction" ? "Interactive" : null;

    return <main className="flex flex-col items-center justify-between overflow-x-clip">
        <div className="w-screen relative flex flex-col">
            <HeaderComponent />
            <section className="exploration-item">
                <Link className="exploration-item-return m-regular" href="/explorations">← All explorations</Link>
                <div className="exploration-item-grid">
                    <div className="exploration-item-main">
                        <h2 className="exploration-item-title">{item.name}</h2>
                        <p className="exploration-item-category s-regular">{categoryLabel}{item.year ? ` — ${item.year}` : ""}</p>
                        <div ref={stageRef} className="exploration-item-stage" style={{ viewTransitionName: `exploration-${item.slug}` }}>
                            {badge && <span className={`exploration-badge exploration-stage-badge s-regular${badge === "Interactive" ? " is-interactive" : ""}`}>{badge}</span>}
                            {isVideo(item.url)
                                ? <video src={item.url} controls autoPlay muted loop playsInline aria-label={item.name} />
                                : item.category === "interaction" && !/\.(jpe?g|png|gif|webp|avif)$/i.test(item.url)
                                    ? <iframe src={item.url} title={item.name} allowFullScreen />
                                    : <Image src={item.url} alt={item.name} width={860} height={520} sizes="(max-width:800px) 92vw, 860px" priority unoptimized={isGif(item.url)} />}
                            <button className="exploration-item-fullscreen s-regular" onClick={() => {
                                const stage = stageRef.current;
                                if (!stage) return;
                                if (document.fullscreenElement) document.exitFullscreen();
                                else stage.requestFullscreen?.();
                            }} aria-label="Open full screen">⛶ Full screen</button>
                        </div>
                    </div>
                    {(item.desc || item.tools || item.process.length > 0) && <aside className="exploration-item-context">
                        {item.desc && <>
                            <h4 className="h6">About</h4>
                            <p className="s-regular">{item.desc}</p>
                        </>}
                        {item.tools && <>
                            <h4 className="h6">Made with</h4>
                            <p className="s-regular">{item.tools}</p>
                        </>}
                        {item.process.length > 0 && <>
                            <h4 className="h6">Process</h4>
                            <div className="exploration-item-process">
                                {item.process.map((url, i) => <span key={url} className="exploration-item-process-thumb">
                                    <Image src={url} alt={`${item.name} process ${i + 1}`} fill sizes="116px" />
                                </span>)}
                            </div>
                        </>}
                    </aside>}
                </div>
                <nav className="exploration-item-nav" aria-label="Item navigation">
                    {prev
                        ? <Link className="exploration-item-nav-link m-regular" href={`/explorations/${prev.slug}`} aria-label={`Previous: ${prev.name}`}>← Previous</Link>
                        : <span />}
                    {next && <Link className="exploration-item-nav-next" href={`/explorations/${next.slug}`} aria-label={`Next: ${next.name}`}>
                        <span className="m-regular">Next</span>
                        <span className="exploration-item-nav-thumb"><Image src={next.url} alt="" fill sizes="40px" /></span>
                        <span className="m-regular">{next.name} →</span>
                    </Link>}
                </nav>
            </section>
            <FooterComponent />
        </div>
    </main>;
};
