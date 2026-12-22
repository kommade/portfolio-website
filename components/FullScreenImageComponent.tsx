import Image from "next/image"
import React from 'react'

export type LightboxItem = {
    url: string;
    name: string;
    category?: string;
    year?: string;
    desc?: string;
    tools?: string;
    embed?: string;
    provider?: string;
};

// Explorations lightbox — full-screen vertical viewer per Figma nodes 1199-818 (photography)
// and 1446-561 (non-photography, with the About / Made With column beside the media).
const FullScreenImageComponent =
    ({ items, index, close }:
        {
            items: LightboxItem[],
            index: number,
            close: () => void
        }
    ) => {
        const scrollRef = React.useRef<HTMLDivElement>(null);
        const [current, setCurrent] = React.useState(index);
        const [settled, setSettled] = React.useState(false);
        const closeRef = React.useRef(close);
        closeRef.current = close;

        React.useEffect(() => {
            const overflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";
            return () => { document.body.style.overflow = overflow; };
        }, []);

        React.useEffect(() => {
            const element = scrollRef.current;
            if (!element) return;
            const target = element.children[index] as HTMLElement | undefined;
            if (target) element.scrollTop = target.offsetTop - element.offsetTop;
            const observer = new IntersectionObserver(entries => {
                for (const entry of entries) if (entry.isIntersecting) setCurrent(Number((entry.target as HTMLElement).dataset.index));
            }, { root: element, threshold: .5 });
            Array.from(element.children).forEach(child => observer.observe(child));
            setSettled(true);
            return () => observer.disconnect();
        }, [index]);

        React.useEffect(() => {
            const handler = (e: KeyboardEvent) => {
                if (e.key === "Escape") closeRef.current();
                if (e.key === "ArrowUp") scrollRef.current?.children[Math.max(0, current - 1)]?.scrollIntoView({ behavior: "smooth" });
                if (e.key === "ArrowDown") scrollRef.current?.children[Math.min(items.length - 1, current + 1)]?.scrollIntoView({ behavior: "smooth" });
            };
            window.addEventListener("keydown", handler);
            return () => window.removeEventListener("keydown", handler);
        }, [current, items.length]);

        const go = (next: number) => {
            const element = scrollRef.current;
            const target = element?.children[Math.max(0, Math.min(items.length - 1, next))] as HTMLElement | undefined;
            target?.scrollIntoView({ behavior: "smooth" });
        };

        return (
            <div className="lightbox" role="dialog" aria-modal="true" aria-label="Exploration viewer">
                <button className="lightbox-close" aria-label="Close viewer" onClick={close}>
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                </button>
                <div className="lightbox-scroll" ref={scrollRef}>
                    {items.map((item, i) => {
                        const showContext = item.category !== "photography" && !!(item.desc || item.tools);
                        return (
                            <div className="lightbox-slide" key={`${item.url}-${i}`} data-index={i}>
                                <div className={`lightbox-slide-body${showContext ? " has-context" : ""}`}>
                                    <div className="lightbox-media-col">
                                        <div className={`lightbox-media${item.embed ? " is-embed" : ""}`}>
                                            {item.embed
                                                ? <iframe className="lightbox-embed" src={item.embed} title={item.name} allowFullScreen loading={Math.abs(i - index) <= 1 ? "eager" : "lazy"} />
                                                : /\.(mp4|webm)(\?|$)/i.test(item.url)
                                                    ? <video src={item.url} controls autoPlay muted loop playsInline aria-label={item.name} />
                                                    : <Image src={item.url} alt={item.name} width={892} height={594} sizes="(max-width:1024px) 92vw, 892px" className="lightbox-image" priority={Math.abs(i - index) <= 1} unoptimized={/\.gif(\?|$)/i.test(item.url)} onContextMenu={(e) => e.preventDefault()} />}
                                        </div>
                                        {item.name && <p className="lightbox-caption">{item.name}{item.year ? ` — ${item.year}` : ""}</p>}
                                        {item.embed && <a className="lightbox-embed-link s-regular" href={item.url} target="_blank" rel="noreferrer">Open prototype ↗</a>}
                                    </div>
                                    {showContext && <aside className="lightbox-context">
                                        {item.desc && <>
                                            <h4>About</h4>
                                            <p>{item.desc}</p>
                                        </>}
                                        {item.tools && <>
                                            <h4>Made With</h4>
                                            <p>{item.tools}</p>
                                        </>}
                                    </aside>}
                                </div>
                            </div>
                        );
                    })}
                </div>
                <nav className="lightbox-nav" aria-label="Item navigation">
                    <button aria-label="Previous item" disabled={!settled || current === 0} onClick={() => go(current - 1)}>
                        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                    <div className="lightbox-count">
                        <h4 className="lightbox-count-current">{String(current + 1).padStart(2, "0")}</h4>
                        <hr />
                        <h4 className="lightbox-count-total">{String(items.length).padStart(2, "0")}</h4>
                    </div>
                    <button aria-label="Next item" disabled={!settled || current === items.length - 1} onClick={() => go(current + 1)}>
                        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                </nav>
            </div>
        )
}

export default FullScreenImageComponent
