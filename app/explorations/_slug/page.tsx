import HeaderComponent from "@/components/HeaderComponent";
import FooterComponent from "@/components/FooterComponent";
import MessageDisplayComponent from "@/components/MessageDisplayComponent";
import { getFunStuff, getFunStuffData, getFunStuffKeyBySlug } from "@/functions/db";
import { ExplorationItem } from "./page-client";
import { notFound } from "next/navigation";

const getData = async () => {
    "use cache";
    const dataRes = await getFunStuff();
    return dataRes;
}

const ExplorationItemWrapper = async ({ params }: { params: Promise<{ slug: string }> }) => {
    const { slug } = await params;
    const keyRes = await getFunStuffKeyBySlug(slug);
    if (!keyRes.success) notFound();
    const key = keyRes.data!;
    const [dataRes, detailRes] = await Promise.all([getData(), getFunStuffData(key)]);
    if (!dataRes.success) {
        return (
            <main className="flex flex-col items-center justify-between overflow-x-clip">
                <div className="w-screen relative flex flex-col">
                    <HeaderComponent />
                    <MessageDisplayComponent text="Whoops! Something went wrong." />
                    <FooterComponent />
                </div>
            </main>
        );
    }

    const categories = ["photography", "interaction", "craft", "sketchbook"] as const;
    let flat: { slug: string; name: string; url: string; category: string; embed?: string; provider?: string }[] = [];
    for (const cat of categories) {
        for (const item of dataRes.data[cat] || []) {
            if (!item?.url || !item?.slug) continue;
            flat.push({ slug: item.slug, name: item.name, url: item.url, category: cat, embed: item.embed, provider: item.provider });
        }
    }
    const index = flat.findIndex(item => item.slug === slug);
    if (index === -1 || !detailRes.success || !detailRes.data) notFound();
    const detail = detailRes.data as Record<string, string>;
    const label = (key: string) => key === "craft" ? "Finished Objects" : key.charAt(0).toUpperCase() + key.slice(1);
    return <ExplorationItem
        item={{ ...flat[index], year: typeof detail.year === "string" ? detail.year : "", desc: typeof detail.desc === "string" ? detail.desc : "", tools: typeof detail.tools === "string" ? detail.tools : "", process: [detail.process1, detail.process2, detail.process3].filter((url): url is string => typeof url === "string" && url.length > 0) }}
        categoryLabel={label(flat[index].category)}
        prev={index > 0 ? flat[index - 1] : null}
        next={index < flat.length - 1 ? flat[index + 1] : null}
        counter={{ current: index + 1, total: flat.length }}
    />;
}

export default ExplorationItemWrapper;
