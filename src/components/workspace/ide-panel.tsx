"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "motion/react";
import {
  ChevronRight,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
  Terminal,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useChat } from "@/store/chat";
import { WorkspaceFile } from "@/lib/types";
import { cn } from "@/lib/utils";

// CodeMirror loads client-only to avoid SSR hydration cost.
const CodeEditor = dynamic(
  () => import("./code-editor").then((m) => m.CodeEditor),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full place-items-center text-xs text-muted-foreground">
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
  const [openFolders, setOpenFolders] = useState<Set<string>>(
    new Set(["src"]),
  );

  const toggleFolder = (path: string) =>
    setOpenFolders((prev) => {
      const next = new Set(prev);
      next.has(path) ? next.delete(path) : next.add(path);
      return next;
    });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Terminal className="h-4 w-4 text-emerald-400" />
          IDE
        </div>
        {activeFile && (
          <Badge variant="secondary" className="text-[10px]">
            {lineCount(activeFile.content)} lines
          </Badge>
        )}
      </div>

      <div className="flex min-h-0 flex-1">
        {/* File tree */}
        <aside className="w-48 shrink-0 overflow-y-auto border-r border-border bg-background/40 p-2 scrollbar-thin">
          <p className="px-2 py-1 text-[10px] uppercase tracking-wide text-muted-foreground">
            Explorer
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

        {/* Editor */}
        <div className="min-w-0 flex-1 bg-[#282c34]">
          {activeFile ? (
            <div className="flex h-full flex-col">
              <div className="flex items-center gap-2 border-b border-border bg-background/40 px-3 py-1.5">
                <FileIcon name={activeFile.path} />
                <span className="font-mono text-xs">{activeFile.path}</span>
                <span className="ml-auto text-[10px] uppercase text-muted-foreground">
                  {activeFile.language}
                </span>
              </div>
              <div className="min-h-0 flex-1">
                <CodeEditor
                  value={activeFile.content}
                  path={activeFile.path}
                  onChange={(v) => editFile(activeFile.path, v)}
                />
              </div>
            </div>
          ) : (
            <div className="grid h-full place-items-center text-sm text-muted-foreground">
              No file open
            </div>
          )}
        </div>
      </div>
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
          className="flex w-full items-center gap-1 rounded-md px-2 py-1 text-left text-xs text-foreground/80 hover:bg-secondary/60"
          style={{ paddingLeft: depth * 12 + 8 }}
        >
          <motion.span animate={{ rotate: open ? 90 : 0 }}>
            <ChevronRight className="h-3 w-3 text-muted-foreground" />
          </motion.span>
          {open ? (
            <FolderOpen className="h-3.5 w-3.5 text-primary" />
          ) : (
            <Folder className="h-3.5 w-3.5 text-primary" />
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
        "flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-left text-xs",
        active
          ? "bg-primary/15 text-primary"
          : "text-foreground/80 hover:bg-secondary/60",
      )}
      style={{ paddingLeft: depth * 12 + 22 }}
    >
      <FileIcon name={node.name} small />
      <span className="truncate">{node.name}</span>
    </button>
  );
}

function order(node: TreeNode) {
  return node.children.size > 0 || !node.file ? 0 : 1;
}

function FileIcon({ name, small }: { name: string; small?: boolean }) {
  const size = small ? "h-3.5 w-3.5" : "h-4 w-4";
  if (name.endsWith(".md"))
    return <FileText className={`${size} text-sky-400`} />;
  return <FileCode2 className={`${size} text-emerald-400`} />;
}

function lineCount(s: string) {
  return s ? s.split("\n").length : 0;
}
