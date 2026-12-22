"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FunStuffData } from "@/app/explorations/page-client";
import PortfolioShell from "./PortfolioShell";
import { PopUpComponent, usePopUp } from "./PopUpComponent";
import { deleteItem, moveFunStuff, updateFunStuffMeta } from "@/functions/legacy-editor-actions";

const categories = [
    { key: "photography", label: "Photography" },
    { key: "interaction", label: "Interaction" },
    { key: "craft", label: "Finished Objects" },
    { key: "sketchbook", label: "Sketchbook" },
] as const;

type Item = { id: string; name: string; url: string; slug?: string; year?: string; desc?: string; tools?: string; embed?: string; poster?: string; provider?: string };

export default function ExplorationsEditor({ data }: { data: FunStuffData }) {
    const router = useRouter();
    const [popUp, setPopUp] = usePopUp();
    const [busy, setBusy] = useState(false);
    const [expanded, setExpanded] = useState<string | null>(null);

    const save = async (id: string, fields: Record<string, string>, okMessage: string) => {
        setBusy(true);
        const res = await updateFunStuffMeta(id, fields);
        setBusy(false);
        setPopUp({ message: res.success ? okMessage : (res as { message?: string }).message || "Update failed.", type: res.success ? "success" : "warning", duration: 1500 });
        if (res.success) router.refresh();
        return res;
    };

    const handleDelete = async (id: string, name: string) => {
        if (!window.confirm(`Delete "${name}"? This also removes the file from storage.`)) return;
        setBusy(true);
        const res = await deleteItem(id);
        setBusy(false);
        setPopUp({ message: res.success ? "Deleted." : res.message || "Delete failed.", type: res.success ? "success" : "warning", duration: 1500 });
        if (res.success) router.refresh();
    };

    return <PortfolioShell title="Edit explorations" tools={<Link className="m-regular" href="/explorations">Done</Link>}>
        <div className="exploration-editor">
            <p className="exploration-editor-hint s-regular">Click a title, year, or the details button to edit. Or <Link className="m-regular" href="/new?type=funstuff">upload a new exploration</Link>.</p>
            {categories.map(category => {
                const items = (data[category.key] || []).filter((item): item is NonNullable<typeof item> => !!item?.url);
                if (!items.length) return null;
                return <section key={category.key} className="exploration-editor-group">
                    <h3 className="h5">{category.label}</h3>
                    <ul className="exploration-editor-list">
                        {items.map((item: Item, index: number) => <li className="exploration-editor-row" key={item.id}>
                            <span className="exploration-editor-thumb">
                                {item.embed && !item.poster
                                    ? <span className="exploration-editor-thumb-fallback s-regular">Live</span>
                                    : <Image src={item.poster || item.url} alt="" fill sizes="80px" />}
                            </span>
                            <EditableText
                                value={item.name}
                                disabled={busy}
                                onSave={name => name && save(item.id, { name }, "Renamed.")}
                                className="exploration-editor-name m-regular"
                            />
                            <EditableText
                                value={item.year || ""}
                                disabled={busy}
                                onSave={year => save(item.id, { year }, "Year saved.")}
                                className="exploration-editor-year s-regular"
                                placeholder="Year"
                            />
                            {expanded === item.id
                                ? <div className="exploration-editor-details">
                                    <label className="s-regular">About<textarea defaultValue={item.desc || ""} disabled={busy} id={`${item.id}-desc`} rows={3} /></label>
                                    <label className="s-regular">Made with<textarea defaultValue={item.tools || ""} disabled={busy} id={`${item.id}-tools`} rows={2} /></label>
                                    <button
                                        className="exploration-editor-save s-regular"
                                        disabled={busy}
                                        onClick={async () => {
                                            const desc = (document.getElementById(`${item.id}-desc`) as HTMLTextAreaElement).value;
                                            const tools = (document.getElementById(`${item.id}-tools`) as HTMLTextAreaElement).value;
                                            await save(item.id, { desc, tools }, "Details saved.");
                                            setExpanded(null);
                                        }}
                                    >Save details</button>
                                </div>
                                : <button className="exploration-editor-toggle s-regular" onClick={() => setExpanded(item.id)} disabled={busy}>Details…</button>}
                                <span className="exploration-editor-move">
                                <button className="exploration-editor-move-button s-regular" aria-label={`Move ${item.name} up`} disabled={busy || index === 0} onClick={async () => { setBusy(true); await moveFunStuff(item.id, "up"); setBusy(false); router.refresh(); }}>Up</button>
                                <button className="exploration-editor-move-button s-regular" aria-label={`Move ${item.name} down`} disabled={busy || index === items.length - 1} onClick={async () => { setBusy(true); await moveFunStuff(item.id, "down"); setBusy(false); router.refresh(); }}>Down</button>
                            </span>
                            {/* View link disabled while /explorations/[slug] is commented out */}
                            <button className="exploration-editor-delete s-regular" onClick={() => handleDelete(item.id, item.name)} disabled={busy}>Delete</button>
                        </li>)}
                    </ul>
                </section>;
            })}
        </div>
        <PopUpComponent popUpProps={popUp} />
    </PortfolioShell>;
}

function EditableText({ value, onSave, disabled, className, placeholder }: {
    value: string; onSave: (next: string) => void; disabled?: boolean; className?: string; placeholder?: string;
}) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(value);
    if (editing) return (
        <form onSubmit={event => { event.preventDefault(); setEditing(false); if (draft.trim() !== value) onSave(draft.trim()); }}>
            <input
                className={`${className} exploration-editor-input`}
                autoFocus
                value={draft}
                placeholder={placeholder}
                disabled={disabled}
                onChange={event => setDraft(event.target.value)}
                onBlur={() => { setEditing(false); if (draft.trim() !== value) onSave(draft.trim()); }}
            />
        </form>
    );
    return <button className={`${className} exploration-editor-text`} onClick={() => { setDraft(value); setEditing(true); }} disabled={disabled} title="Click to edit">
        {value || <span className="exploration-editor-placeholder">{placeholder}</span>}
    </button>;
}
