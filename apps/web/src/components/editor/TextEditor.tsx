import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import type { ReactNode } from "react";
import { FormatToolbar } from "./FormatToolbar.js";

interface TextEditorProps {
  label: string;
  startHtml: string;
  autoFocus: boolean;
  onChange: (html: string) => void;
  // Extra buttons next to the text styles.
  renderTools?: (editor: Editor) => ReactNode;
}

const extensions = [
  StarterKit.configure({
    // Clicking a link while you write should put the cursor there.
    link: { openOnClick: false, HTMLAttributes: { target: null, rel: null, class: null } },
  }),
];

export function TextEditor({
  label,
  startHtml,
  autoFocus,
  onChange,
  renderTools,
}: TextEditorProps) {
  const editor = useEditor({
    extensions,
    content: startHtml,
    autofocus: autoFocus && "start",
    editorProps: {
      attributes: {
        "aria-label": label,
        class: "message-text min-h-48 flex-1 text-sm/6 wrap-anywhere outline-none",
      },
    },
    onUpdate: ({ editor: { isEmpty }, editor: current }) => {
      if (isEmpty) {
        onChange("");
        return;
      }
      onChange(current.getHTML());
    },
  });

  return (
    <div className="flex flex-1 flex-col gap-3">
      <FormatToolbar editor={editor}>{renderTools?.(editor)}</FormatToolbar>
      <EditorContent editor={editor} className="flex flex-1 flex-col" />
    </div>
  );
}
