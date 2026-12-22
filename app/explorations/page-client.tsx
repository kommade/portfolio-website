"use client";

import { HeaderComponent, FooterComponent, PopUpComponent, usePopUp } from "@/components/index";
import { useSearchParams } from "next/navigation";
import Explorations from "@/components/Explorations";
import ExplorationsEditor from "@/components/ExplorationsEditor";

export interface FunStuffItem {
    id: string;
    name: string;
    url: string;
    slug?: string;
    year?: string;
    desc?: string;
    tools?: string;
    embed?: string;
    poster?: string;
    provider?: string;
}

export interface FunStuffData {
    interaction: (FunStuffItem | null)[];
    sketchbook: (FunStuffItem | null)[];
    photography: (FunStuffItem | null)[];
    craft: (FunStuffItem | null)[];
}

export const FunStuff = ({ data, role }: { data: FunStuffData, role: "none" | "member" | "admin" | "expired" }) => {
    const searchParams = useSearchParams();
    if (role === "admin" && searchParams.get("edit") === "true") return <ExplorationsEditor data={data} />;
    return <Explorations data={data} admin={role === "admin"} />;
};