import HeaderComponent from "@/components/HeaderComponent";
import FooterComponent from "@/components/FooterComponent";
import MessageDisplayComponent from "@/components/MessageDisplayComponent";
import { getFunStuff } from "@/functions/db";
import { ExplorationItem } from "./page-client";
import { notFound } from "next/navigation";

const getData = async () => {
    "use cache";
    const dataRes = await getFunStuff();
    return dataRes;
}

const ExplorationItemWrapper = async ({ params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const dataRes = await getData();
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
    let categoryKey: string | null = null;
    let flat: { id: string; name: string; url: string; category: string }[] = [];
    for (const key of categories) {
        for (const item of dataRes.data[key] || []) {
            if (!item?.url) continue;
            if (item.id === id && !categoryKey) categoryKey = key;
            flat.push({ id: item.id, name: item.name, url: item.url, category: key });
        }
    }
    if (!categoryKey) notFound();
    const index = flat.findIndex(item => item.id === id);
    return <ExplorationItem
        item={flat[index]}
        categoryLabel={categoryKey.charAt(0).toUpperCase() + categoryKey.slice(1)}
        prev={index > 0 ? flat[index - 1] : null}
        next={index < flat.length - 1 ? flat[index + 1] : null}
        counter={{ current: index + 1, total: flat.length }}
    />;
}

export default ExplorationItemWrapper;
