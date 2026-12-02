"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FunStuffData } from "@/app/fun-stuff/page-client";
import PortfolioShell from "./PortfolioShell";
import { PopUpComponent, usePopUp } from "./PopUpComponent";
import { deleteItem, updateFunStuffName } from "@/functions/legacy-editor-actions";

const categories = [
    { key: "photography", label: "Photography" },
    { key: "interaction", label: "Interaction" },
    { key: "craft", label: "Finished Objects" },
    { key: "sketchbook", label: "Sketchbook" },
] as const;

export default function ExplorationsEditor({ data }: { data: FunStuffData }) {
    const router = useRouter();
    const [popUp, setPopUp] = usePopUp();
    const [renaming, setRenaming] = useState<string | null>(null);
    const [nameDraft, setNameDraft] = useState("");
    const [busy, setBusy] = useState(false);

    const handleDelete = async (id: string, name: string) => {
        if (!window.confirm(`Delete "${name}"? This also removes the file from storage.`)) return;
        setBusy(true);
        const res = await deleteItem(id);
        setBusy(false);
        setPopUp({ message: res.success ? "Deleted." : res.message || "Delete failed.", type: res.success ? "success" : "warning", duration: 1500 });
        if (res.success) router.refresh();
    };

    const handleRename = async (id: string) => {
        const name = nameDraft.trim();
        setRenaming(null);
        if (!name) return;
        setBusy(true);
        const res = await updateFunStuffName(id, name);
        setBusy(false);
        setPopUp({ message: res.success ? "Renamed." : res.message || "Rename failed.", type: res.success ? "success" : "warning", duration: 1500 });
        if (res.success) router.refresh();
    };

    return <PortfolioShell title="Edit explorations" tools={<Link className="m-regular" href="/fun-stuff?edit=false">Done</Link>}>
        <div className="exploration-editor">
            <p className="exploration-editor-hint s-regular">Rename, delete, or <Link className="m-regular" href="/new?type=funstuff">upload a new exploration</Link>.</p>
            {categories.map(category => {
                const items = (data[category.key] || []).filter((item): item is NonNullable<typeof item> => !!item?.url);
                if (!items.length) return null;
                return <section key={category.key} className="exploration-editor-group">
                    <h3 className="h5">{category.label}</h3>
                    <ul className="exploration-editor-list">
                        {items.map(item => <li className="exploration-editor-row" key={item.id}>
                            <span className="exploration-editor-thumb">
                                <Image src={item.url} alt="" fill sizes="80px" />
                            </span>
                            {renaming === item.id
                                ? <form onSubmit={(event) => { event.preventDefault(); handleRename(item.id); }}>
                                    <input className="exploration-editor-input" autoFocus value={nameDraft} onChange={event => setNameDraft(event.target.value)} onBlur={() => handleRename(item.id)} />
                                </form>
                                : <button className="exploration-editor-name m-regular" onClick={() => { setRenaming(item.id); setNameDraft(item.name); }} disabled={busy} title="Click to rename">{item.name}</button>}
                            <a className="exploration-editor-link s-regular" href={`/fun-stuff/${item.slug || ""}`} target="_blank" rel="noopener noreferrer">View</a>
                            <button className="exploration-editor-delete s-regular" onClick={() => handleDelete(item.id, item.name)} disabled={busy}>Delete</button>
                        </li>)}
                    </ul>
                </section>;
            })}
        </div>
        <PopUpComponent popUpProps={popUp} />
    </PortfolioShell>;
}
