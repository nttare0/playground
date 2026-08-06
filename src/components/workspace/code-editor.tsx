"use client";

import { useMemo } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { markdown } from "@codemirror/lang-markdown";
import { oneDark } from "@codemirror/theme-one-dark";

export function CodeEditor({
  value,
  path,
  onChange,
}: {
  value: string;
  path: string;
  onChange?: (value: string) => void;
}) {
  const extensions = useMemo(() => {
    const ext = path.split(".").pop()?.toLowerCase();
    const lang = [];
    if (ext === "tsx" || ext === "jsx") lang.push(javascript({ jsx: true }));
    else if (ext === "ts") lang.push(javascript({ typescript: true }));
    else if (ext === "js" || ext === "mjs" || ext === "cjs")
      lang.push(javascript());
    else if (ext === "py") lang.push(python());
    else if (ext === "md") lang.push(markdown());
    else lang.push(javascript());
    return [...lang, oneDark];
  }, [path]);

  return (
    <CodeMirror
      value={value}
      extensions={extensions}
      onChange={(v) => onChange?.(v)}
      height="100%"
      style={{ height: "100%" }}
      basicSetup={{
        lineNumbers: true,
        highlightActiveLine: true,
        highlightActiveLineGutter: true,
        foldGutter: true,
        autocompletion: true,
        bracketMatching: true,
        closeBrackets: true,
      }}
    />
  );
}
