"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { Heart } from "lucide-react";
import { toast } from "react-hot-toast";

const SavedContext = createContext(null);
const key = "kebbimart:saved:v1";
export const useSaved = () => useContext(SavedContext);

export function SavedProvider({ children }) {
    const [ids, setIds] = useState(null);
    useEffect(() => {
        function sync() {
            try {
                const list = JSON.parse(localStorage.getItem(key) || "[]");
                setIds(Array.isArray(list) ? list.filter(id => typeof id === "string").slice(0, 100) : []);
            } catch { setIds([]); }
        }
        sync();
        const listener = e => { if (e.key === key || e.key === null) sync(); };
        window.addEventListener("storage", listener);
        return () => window.removeEventListener("storage", listener);
    }, []);
    function toggle(id) {
        if (!ids) return;
        const removing = ids.includes(id);
        if (!removing && ids.length >= 100) return toast.error("Remove a saved item to make room.");
        const next = removing ? ids.filter(item => item !== id) : [id, ...ids];
        setIds(next);
        try { localStorage.setItem(key, JSON.stringify(next)); }
        catch { toast.error("Your browser can only save these items for this visit."); }
    }
    return <SavedContext.Provider value={{ ids, toggle }}>{children}</SavedContext.Provider>;
}

export function SaveButton({ product }) {
    const saved = useSaved();
    if (!saved) return null;
    const on = saved.ids?.includes(product.id) || false;
    return <button type="button" className="km-save" aria-pressed={on} disabled={!saved.ids}
        aria-label={(on ? "Unsave " : "Save ") + product.name} onClick={() => saved.toggle(product.id)}>
        <Heart size={18} fill={on ? "currentColor" : "none"} />
    </button>;
}
