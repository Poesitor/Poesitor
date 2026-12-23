"use client";

import { NodeSelection } from "@tiptap/pm/state";
import { EditorContent, type Editor, type JSONContent, useEditor } from "@tiptap/react";
import { useState } from "react";
import { fetchLinkCardAction } from "@/app/admin/_actions/media";
import type { DocNode } from "@/lib/doc/types";
import { youtubeEmbedUrl } from "@/lib/doc/urls";
import { editorExtensions } from "./extensions";
import { pickImages, uploadImage } from "./upload";

/**
 * ProseMirror builds attrs as objects with a null prototype, and server actions
 * drop those, which loses heading levels, link addresses and image sources on
 * save. A JSON round trip makes the document plain data.
 */
function plainDoc(editor: Editor): DocNode {
  return JSON.parse(JSON.stringify(editor.getJSON())) as DocNode;
}

const LANGUAGES = ["", "ts", "tsx", "js", "jsx", "python", "bash", "json", "css", "html", "sql", "yaml", "go", "rust"];

type Props = {
  initialContent: DocNode;
  onChange: (doc: DocNode) => void;
  placeholder?: string;
  label: string;
};

export default function RichEditor({ initialContent, onChange, placeholder = "Start writing…", label }: Props) {
  const editor = useEditor({
    extensions: editorExtensions(placeholder),
    content: initialContent,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: {
        class: "prose prose-neutral max-w-none dark:prose-invert sm:prose-lg editor-surface",
        "aria-label": label,
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate: ({ editor: current }) => onChange(plainDoc(current)),
  });

  if (!editor) {
    return <div className="editor-surface editor-loading">Loading the editor…</div>;
  }

  return (
    <div className="flex flex-col gap-3">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const [status, setStatus] = useState<string | null>(null);
  const chain = () => editor.chain().focus();

  const button = (label: string, run: () => void, active = false, title?: string) => (
    <button
      type="button"
      onMouseDown={(event) => event.preventDefault()}
      onClick={run}
      aria-pressed={active}
      title={title ?? label}
      className="toolbar-button"
    >
      {label}
    </button>
  );

  const setLink = () => {
    const current = editor.getAttributes("link").href as string | undefined;
    const href = window.prompt("Link address (leave empty to remove the link)", current ?? "https://");
    if (href === null) return;
    if (href.trim() === "" || href.trim() === "https://") chain().extendMarkRange("link").unsetLink().run();
    else chain().extendMarkRange("link").setLink({ href: href.trim() }).run();
  };

  // A new block goes after a selected block (an image just added, say)
  // instead of replacing it, which is what a plain insert would do.
  const insertBlock = (content: JSONContent) => {
    const { selection } = editor.state;
    if (selection instanceof NodeSelection) chain().insertContentAt(selection.to, content).run();
    else chain().insertContent(content).run();
  };

  const addImage = async () => {
    const [file] = await pickImages(false);
    if (!file) return;
    setStatus("Uploading the image…");
    try {
      const image = await uploadImage(file);
      insertBlock({ type: "image", attrs: image });
      setStatus("Image added. Give it alt text below the picture.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The upload failed.");
    }
  };

  const addYoutube = () => {
    const url = window.prompt("YouTube link");
    if (!url) return;
    const embed = youtubeEmbedUrl(url);
    if (!embed) {
      setStatus("That isn't a YouTube link.");
      return;
    }
    insertBlock({ type: "youtube", attrs: { src: embed } });
    setStatus(null);
  };

  const addLinkCard = async () => {
    const url = window.prompt("Link to preview (https://…)");
    if (!url) return;
    setStatus("Reading the page…");
    const result = await fetchLinkCardAction(url);
    if (!result.ok) {
      setStatus(result.error);
      return;
    }
    insertBlock({ type: "linkCard", attrs: result.card });
    setStatus(null);
  };

  const inCodeBlock = editor.isActive("codeBlock");

  return (
    <div className="editor-toolbar" role="toolbar" aria-label="Formatting">
      <div className="toolbar-group">
        {button("H2", () => chain().toggleHeading({ level: 2 }).run(), editor.isActive("heading", { level: 2 }), "Section heading")}
        {button("H3", () => chain().toggleHeading({ level: 3 }).run(), editor.isActive("heading", { level: 3 }), "Sub-heading")}
        {button("B", () => chain().toggleBold().run(), editor.isActive("bold"), "Bold")}
        {button("I", () => chain().toggleItalic().run(), editor.isActive("italic"), "Italic")}
        {button("S", () => chain().toggleStrike().run(), editor.isActive("strike"), "Strikethrough")}
        {button("Code", () => chain().toggleCode().run(), editor.isActive("code"), "Inline code")}
        {button("Link", setLink, editor.isActive("link"))}
      </div>
      <div className="toolbar-group">
        {button("• List", () => chain().toggleBulletList().run(), editor.isActive("bulletList"), "Bulleted list")}
        {button("1. List", () => chain().toggleOrderedList().run(), editor.isActive("orderedList"), "Numbered list")}
        {button("Quote", () => chain().toggleBlockquote().run(), editor.isActive("blockquote"))}
        {button("Code block", () => chain().toggleCodeBlock().run(), inCodeBlock)}
        {inCodeBlock && (
          <select
            aria-label="Code language"
            className="toolbar-button"
            value={(editor.getAttributes("codeBlock").language as string | null) ?? ""}
            onChange={(event) => chain().updateAttributes("codeBlock", { language: event.target.value || null }).run()}
          >
            {LANGUAGES.map((language) => (
              <option key={language} value={language}>
                {language || "Plain text"}
              </option>
            ))}
          </select>
        )}
        {button("Divider", () => chain().setHorizontalRule().run(), false, "Horizontal divider")}
      </div>
      <div className="toolbar-group">
        {button("Image", addImage)}
        {button("Gallery", () => insertBlock({ type: "gallery", attrs: { images: [] } }))}
        {button("YouTube", addYoutube)}
        {button("Link card", addLinkCard)}
      </div>
      <div className="toolbar-group">
        {button("Undo", () => chain().undo().run())}
        {button("Redo", () => chain().redo().run())}
      </div>
      {status && (
        <p role="status" className="editor-status">
          {status}
        </p>
      )}
    </div>
  );
}
