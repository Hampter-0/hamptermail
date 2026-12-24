import { useEditorState, type Editor } from "@tiptap/react";
import { Bold, Italic, List, ListOrdered, TextQuote, Underline } from "lucide-react";
import type { ReactNode } from "react";
import { FormatButton } from "./FormatButton.js";
import { LinkButton } from "./LinkButton.js";

const FORMATS = [
  {
    name: "bold",
    label: "Bold",
    icon: <Bold />,
    run: (e: Editor) => e.chain().focus().toggleBold(),
  },
  {
    name: "italic",
    label: "Italic",
    icon: <Italic />,
    run: (e: Editor) => e.chain().focus().toggleItalic(),
  },
  {
    name: "underline",
    label: "Underline",
    icon: <Underline />,
    run: (e: Editor) => e.chain().focus().toggleUnderline(),
  },
  {
    name: "bulletList",
    label: "Bullet list",
    icon: <List />,
    run: (e: Editor) => e.chain().focus().toggleBulletList(),
  },
  {
    name: "orderedList",
    label: "Numbered list",
    icon: <ListOrdered />,
    run: (e: Editor) => e.chain().focus().toggleOrderedList(),
  },
  {
    name: "blockquote",
    label: "Quote",
    icon: <TextQuote />,
    run: (e: Editor) => e.chain().focus().toggleBlockquote(),
  },
];

export function FormatToolbar({ editor, children }: { editor: Editor; children?: ReactNode }) {
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) =>
      FORMATS.filter(({ name }) => current.isActive(name)).map(({ name }) => name),
  });
  return (
    <div role="toolbar" aria-label="Text style" className="-ml-2 flex flex-wrap items-center">
      {FORMATS.map(({ name, label, icon, run }) => (
        <FormatButton
          key={name}
          label={label}
          icon={icon}
          isActive={active.includes(name)}
          onClick={() => {
            run(editor).run();
          }}
        />
      ))}
      <LinkButton editor={editor} />
      {children}
    </div>
  );
}
