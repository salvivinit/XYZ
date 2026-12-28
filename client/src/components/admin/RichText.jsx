import { useRef } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { uploadImage } from './Uploaders';
import { useUI } from '../../context/UIContext';

export default function RichText({ value, onChange }) {
  const { toast } = useUI();
  const file = useRef(null);
  const latest = useRef(onChange);
  latest.current = onChange; // the editor keeps its first callback, so read the newest through a ref
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3, 4] } }), Link.configure({ openOnClick: false }), Image],
    content: value || '',
    editorProps: { attributes: { class: 'prose-body min-h-64 px-4 py-3 outline-none', 'aria-label': 'Article body' } },
    onUpdate: ({ editor: e }) => latest.current(e.getHTML()),
  });
  if (!editor) return null;
  const run = () => editor.chain().focus();
  const tools = [
    ['H2', () => run().toggleHeading({ level: 2 }).run()], ['H3', () => run().toggleHeading({ level: 3 }).run()],
    ['Bold', () => run().toggleBold().run()], ['Italic', () => run().toggleItalic().run()],
    ['List', () => run().toggleBulletList().run()], ['Numbered', () => run().toggleOrderedList().run()],
    ['Quote', () => run().toggleBlockquote().run()],
    ['Link', () => { const href = window.prompt('Link address (https://…). Leave empty to remove.'); if (href === null) return; href ? run().setLink({ href }).run() : run().unsetLink().run(); }],
    ['Image', () => file.current.click()], ['Undo', () => run().undo().run()], ['Redo', () => run().redo().run()],
  ];
  const addImage = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { run().setImage({ src: await uploadImage(f), alt: f.name.replace(/\.[^.]+$/, '') }).run(); } catch { toast('Image upload failed', 'error'); }
  };
  return (
    <div className="rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap gap-1 border-b border-line p-2">{tools.map(([label, fn]) => <button type="button" key={label} onClick={fn} className="rounded-md px-2 py-1 text-xs hover:bg-line">{label}</button>)}</div>
      <input ref={file} type="file" accept="image/*" hidden onChange={addImage} />
      <EditorContent editor={editor} />
    </div>
  );
}
