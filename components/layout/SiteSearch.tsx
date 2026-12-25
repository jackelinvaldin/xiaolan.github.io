"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react";

const loadDialog = () => import("@/components/layout/SearchDialog");
const SearchDialog = dynamic(loadDialog, { ssr: false });

export function SiteSearch() {
  const [open, setOpen] = useState(false);

  // Ctrl / Cmd + K 打开搜索
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label="搜索"
        title="搜索（Ctrl + K）"
        className="icon-btn"
        onPointerEnter={() => void loadDialog()}
        onClick={() => setOpen(true)}
      >
        <MagnifyingGlass size={19} />
      </button>
      {open ? <SearchDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
}
