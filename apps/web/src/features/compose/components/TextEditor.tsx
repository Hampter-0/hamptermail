import { EditorContent, useEditor } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { FormatToolbar } from "./FormatToolbar.js";

interface TextEditorProps {
  startHtml: string;
  autoFocus: boolean;
  onChange: (html: string) => void;
}

const extensions = [
  StarterKit.configure({
    // Clicking a link while you write should put the cursor there.
    link: { openOnClick: false, HTMLAttributes: { target: null, rel: null, class: null } },
  }),
];

export function TextEditor({ startHtml, autoFocus, onChange }: TextEditorProps) {
  const editor = useEditor({
    extensions,
    content: startHtml,
    autofocus: autoFocus && "start",
    editorProps: {
      attributes: {
        "aria-label": "Message text",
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
      <FormatToolbar editor={editor} />
      <EditorContent editor={editor} className="flex flex-1 flex-col" />
    </div>
  );
}
