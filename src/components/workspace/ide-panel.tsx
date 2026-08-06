"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "motion/react";
import { ChevronRight, Folder, FolderOpen } from "lucide-react";
import { useChat } from "@/store/chat";
import { WorkspaceFile } from "@/lib/types";
import { cn } from "@/lib/utils";

// CodeMirror loads client-only.
const CodeEditor = dynamic(
  () => import("./code-editor").then((m) => m.CodeEditor),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full place-items-center text-xs text-white/40">
        Loading editor…
      </div>
    ),
  },
);

interface TreeNode {
  name: string;
  path: string;
  children: Map<string, TreeNode>;
  file?: WorkspaceFile;
}

function buildTree(files: WorkspaceFile[]): TreeNode {
  const root: TreeNode = { name: "", path: "", children: new Map() };
  for (const f of files) {
    const parts = f.path.split("/");
    let node = root;
    parts.forEach((part, i) => {
      const isLeaf = i === parts.length - 1;
      if (!node.children.has(part)) {
        node.children.set(part, {
          name: part,
          path: parts.slice(0, i + 1).join("/"),
          children: new Map(),
        });
      }
      node = node.children.get(part)!;
      if (isLeaf) node.file = f;
    });
  }
  return root;
}

export function IdePanel() {
  const files = useChat((s) => s.files);
  const activePath = useChat((s) => s.activeFilePath);
  const openFile = useChat((s) => s.openFile);
  const editFile = useChat((s) => s.editFile);

  const tree = useMemo(() => buildTree(files), [files]);
  const activeFile = files.find((f) => f.path === activePath) ?? files[0];
  const [openFolders, setOpenFolders] = useState<Set<string>>(new Set(["src"]));

  const toggleFolder = (path: string) =>
    setOpenFolders((prev) => {
      const next = new Set(prev);
      next.has(path) ? next.delete(path) : next.add(path);
      return next;
    });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-hairline px-4 py-2.5 sm:px-6">
        <h2 className="font-display text-sm font-semibold">Workspace</h2>
        {activeFile && (
          <span className="text-xs text-mute">{lineCount(activeFile.content)} lines</span>
        )}
      </div>

      <div className="flex min-h-0 flex-1">
        {/* File tree */}
        <aside className="hidden w-44 shrink-0 overflow-y-auto border-r border-hairline p-2 sm:block scrollbar-thin">
          <p className="px-2 py-1 text-[10px] uppercase tracking-wide text-mute">
            Files
          </p>
          <div className="space-y-0.5">
            {Array.from(tree.children.values())
              .sort((a, b) => order(a) - order(b))
              .map((node) => (
                <TreeItem
                  key={node.path}
                  node={node}
                  depth={0}
                  activePath={activePath}
                  openFolders={openFolders}
                  onToggle={toggleFolder}
                  onOpen={openFile}
                />
              ))}
          </div>
        </aside>

        {/* Terminal-card editor — the page's single inverted dark surface */}
        <div className="min-w-0 flex-1 p-2 sm:p-3">
          <div className="flex h-full flex-col overflow-hidden rounded-xl border border-white/10 surface-dark">
            <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
              <TrafficLights />
              <span className="ml-2 font-mono text-xs text-white/70">
                {activeFile?.path ?? "—"}
              </span>
              {activeFile && (
                <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white/60">
                  {activeFile.language}
                </span>
              )}
            </div>
            <div className="min-h-0 flex-1">
              {activeFile ? (
                <CodeEditor
                  value={activeFile.content}
                  path={activeFile.path}
                  onChange={(v) => editFile(activeFile.path, v)}
                />
              ) : (
                <div className="grid h-full place-items-center text-sm text-white/40">
                  No file open
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrafficLights() {
  return (
    <div className="flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--term-red)" }} />
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--term-yellow)" }} />
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--term-green)" }} />
    </div>
  );
}

function TreeItem({
  node,
  depth,
  activePath,
  openFolders,
  onToggle,
  onOpen,
}: {
  node: TreeNode;
  depth: number;
  activePath: string | null;
  openFolders: Set<string>;
  onToggle: (path: string) => void;
  onOpen: (path: string) => void;
}) {
  const isFolder = node.children.size > 0 || !node.file;
  const open = openFolders.has(node.path);

  if (isFolder) {
    return (
      <div>
        <button
          onClick={() => onToggle(node.path)}
          className="flex w-full items-center gap-1 rounded-md px-2 py-1 text-left text-xs text-charcoal hover:bg-surface-soft"
          style={{ paddingLeft: depth * 12 + 8 }}
        >
          <motion.span animate={{ rotate: open ? 90 : 0 }}>
            <ChevronRight className="h-3 w-3 text-mute" />
          </motion.span>
          {open ? (
            <FolderOpen className="h-3.5 w-3.5 text-charcoal" />
          ) : (
            <Folder className="h-3.5 w-3.5 text-charcoal" />
          )}
          <span className="truncate">{node.name}</span>
        </button>
        {open && (
          <div>
            {Array.from(node.children.values())
              .sort((a, b) => order(a) - order(b))
              .map((child) => (
                <TreeItem
                  key={child.path}
                  node={child}
                  depth={depth + 1}
                  activePath={activePath}
                  openFolders={openFolders}
                  onToggle={onToggle}
                  onOpen={onOpen}
                />
              ))}
          </div>
        )}
      </div>
    );
  }

  const active = node.path === activePath;
  return (
    <button
      onClick={() => onOpen(node.path)}
      className={cn(
        "flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-left font-mono text-xs",
        active ? "bg-surface-soft text-ink" : "text-charcoal hover:bg-surface-soft",
      )}
      style={{ paddingLeft: depth * 12 + 22 }}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-ink" : "bg-mute")} />
      <span className="truncate">{node.name}</span>
    </button>
  );
}

function order(node: TreeNode) {
  return node.children.size > 0 || !node.file ? 0 : 1;
}

function lineCount(s: string) {
  return s ? s.split("\n").length : 0;
}
