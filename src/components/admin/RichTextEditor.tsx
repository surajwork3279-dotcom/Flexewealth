"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";
import Placeholder from "@tiptap/extension-placeholder";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  onUploadMessage?: (type: "success" | "error", text: string) => void;
}

export function RichTextEditor({
  value,
  onChange,
  onUploadMessage,
}: RichTextEditorProps) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const uploadInlineImage = async (file: File): Promise<string | null> => {
    if (!file.type.startsWith("image/")) {
      onUploadMessage?.("error", "Only image files can be dropped into the editor.");
      return null;
    }
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Failed to upload inline image.");
      }
      onUploadMessage?.("success", "Inline image compressed to WebP and inserted.");
      return data.url;
    } catch (err) {
      onUploadMessage?.(
        "error",
        err instanceof Error ? err.message : "Inline image upload failed."
      );
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Image.configure({
        HTMLAttributes: {
          class: "rounded-md border border-light-outline-variant",
        },
      }),
      Table.configure({
        resizable: false,
      }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({
        placeholder:
          "Write institutional insights here… You can format H2/H3 headings, lists, blockquotes, comparison tables, or drag-and-drop images directly into the canvas.",
      }),
    ],
    content: value || "<p></p>",
    editorProps: {
      attributes: {
        class: "blog-prose p-5 min-h-[340px] focus:outline-none",
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const files = event.dataTransfer?.files;
        if (!files || files.length === 0) return false;
        const imageFile = Array.from(files).find((f) =>
          f.type.startsWith("image/")
        );
        if (!imageFile) return false;

        event.preventDefault();
        const coords = view.posAtCoords({
          left: event.clientX,
          top: event.clientY,
        });

        void uploadInlineImage(imageFile).then((url) => {
          if (!url) return;
          const node = view.state.schema.nodes.image?.create({
            src: url,
            alt: imageFile.name.replace(/\.[^.]+$/, ""),
          });
          if (!node) return;
          const tr = view.state.tr.insert(
            coords?.pos ?? view.state.selection.from,
            node
          );
          view.dispatch(tr);
        });
        return true;
      },
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        const imageItem = Array.from(items).find((item) =>
          item.type.startsWith("image/")
        );
        if (!imageItem) return false;
        const file = imageItem.getAsFile();
        if (!file) return false;

        event.preventDefault();
        void uploadInlineImage(file).then((url) => {
          if (!url) return;
          const node = view.state.schema.nodes.image?.create({
            src: url,
            alt: "Uploaded figure",
          });
          if (!node) return;
          const tr = view.state.tr.replaceSelectionWith(node);
          view.dispatch(tr);
        });
        return true;
      },
    },
    onUpdate: ({ editor: activeEditor }) => {
      onChange(activeEditor.getHTML());
    },
  });

  // Sync external resets (e.g. Discard Changes or switching posts)
  useEffect(() => {
    if (!editor) return;
    if (editor.getHTML() !== value) {
      editor.commands.setContent(value || "<p></p>", { emitUpdate: false });
    }
  }, [editor, value]);

  const handleImageFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !editor) return;
    const url = await uploadInlineImage(file);
    if (url) {
      editor
        .chain()
        .focus()
        .setImage({ src: url, alt: file.name.replace(/\.[^.]+$/, "") })
        .run();
    }
  };

  if (!editor) {
    return (
      <div className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-6 font-body text-body-sm text-light-on-surface-variant">
        Loading editorial canvas...
      </div>
    );
  }

  const inTable = editor.isActive("table");

  const toolbarBtnClass = (active: boolean) =>
    `inline-flex items-center justify-center gap-1 rounded px-2.5 py-1.5 font-label text-label-md border transition-colors duration-state-change ${
      active
        ? "bg-light-primary-container text-light-on-primary-container border-light-primary"
        : "bg-light-surface text-light-on-surface-variant border-transparent hover:bg-light-surface-container hover:text-light-on-surface"
    }`;

  return (
    <div className="rounded-md border border-light-outline-variant bg-light-surface overflow-hidden">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageFileSelect}
        className="hidden"
      />

      {/* Formatting Toolbar */}
      <div className="bg-light-surface-container-low border-b border-light-outline-variant px-3 py-2 flex flex-wrap items-center gap-1">
        <button
          type="button"
          title="Heading 2"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={toolbarBtnClass(editor.isActive("heading", { level: 2 }))}
        >
          H2
        </button>
        <button
          type="button"
          title="Heading 3"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={toolbarBtnClass(editor.isActive("heading", { level: 3 }))}
        >
          H3
        </button>
        <button
          type="button"
          title="Paragraph"
          onClick={() => editor.chain().focus().setParagraph().run()}
          className={toolbarBtnClass(editor.isActive("paragraph"))}
        >
          P
        </button>

        <span className="w-px h-5 bg-light-outline-variant mx-1" aria-hidden="true" />

        <button
          type="button"
          title="Bold"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={toolbarBtnClass(editor.isActive("bold"))}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            format_bold
          </span>
        </button>
        <button
          type="button"
          title="Italic"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={toolbarBtnClass(editor.isActive("italic"))}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            format_italic
          </span>
        </button>

        <span className="w-px h-5 bg-light-outline-variant mx-1" aria-hidden="true" />

        <button
          type="button"
          title="Bulleted List"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={toolbarBtnClass(editor.isActive("bulletList"))}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            format_list_bulleted
          </span>
        </button>
        <button
          type="button"
          title="Numbered List"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={toolbarBtnClass(editor.isActive("orderedList"))}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            format_list_numbered
          </span>
        </button>
        <button
          type="button"
          title="Blockquote"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={toolbarBtnClass(editor.isActive("blockquote"))}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            format_quote
          </span>
        </button>

        <span className="w-px h-5 bg-light-outline-variant mx-1" aria-hidden="true" />

        <button
          type="button"
          title="Insert Comparison Table (3×3)"
          onClick={() =>
            editor
              .chain()
              .focus()
              .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
              .run()
          }
          className={toolbarBtnClass(inTable)}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            table_chart
          </span>
          <span>Table</span>
        </button>

        {inTable && (
          <>
            <button
              type="button"
              title="Add Row"
              onClick={() => editor.chain().focus().addRowAfter().run()}
              className={toolbarBtnClass(false)}
            >
              +Row
            </button>
            <button
              type="button"
              title="Add Column"
              onClick={() => editor.chain().focus().addColumnAfter().run()}
              className={toolbarBtnClass(false)}
            >
              +Col
            </button>
            <button
              type="button"
              title="Delete Row"
              onClick={() => editor.chain().focus().deleteRow().run()}
              className={toolbarBtnClass(false)}
            >
              -Row
            </button>
            <button
              type="button"
              title="Delete Column"
              onClick={() => editor.chain().focus().deleteColumn().run()}
              className={toolbarBtnClass(false)}
            >
              -Col
            </button>
            <button
              type="button"
              title="Delete Table"
              onClick={() => editor.chain().focus().deleteTable().run()}
              className="inline-flex items-center rounded px-2 py-1.5 font-label text-label-md text-light-error hover:bg-light-error-container transition-colors duration-state-change"
            >
              Del Table
            </button>
          </>
        )}

        <button
          type="button"
          title="Insert Inline Image (auto WebP)"
          disabled={uploadingImage}
          onClick={() => imageInputRef.current?.click()}
          className={toolbarBtnClass(false)}
        >
          <span
            className={`material-symbols-outlined text-[18px] ${
              uploadingImage ? "animate-spin" : ""
            }`}
            aria-hidden="true"
          >
            {uploadingImage ? "progress_activity" : "add_photo_alternate"}
          </span>
          <span>{uploadingImage ? "Uploading..." : "Image"}</span>
        </button>

        <span className="w-px h-5 bg-light-outline-variant mx-1 ml-auto" aria-hidden="true" />

        <button
          type="button"
          title="Undo"
          disabled={!editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
          className={`${toolbarBtnClass(false)} disabled:opacity-40`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            undo
          </span>
        </button>
        <button
          type="button"
          title="Redo"
          disabled={!editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
          className={`${toolbarBtnClass(false)} disabled:opacity-40`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            redo
          </span>
        </button>
      </div>

      {/* TipTap Editable Canvas */}
      <EditorContent editor={editor} />

      <div className="bg-light-surface-container-low border-t border-light-outline-variant px-4 py-2 flex items-center justify-between gap-3">
        <span className="font-body text-body-sm text-light-on-surface-variant">
          Tip: Drag &amp; drop or paste images directly into the editor — they
          are automatically compressed to WebP (max 1400px).
        </span>
      </div>
    </div>
  );
}
