import { useEffect, useRef, type ChangeEvent } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { common, createLowlight } from 'lowlight';
import { supabase } from '../lib/supabaseClient';

const lowlight = createLowlight(common);
const MEDIA_BUCKET = 'media';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  onMediaUploaded?: () => void;
}

export function RichTextEditor({
  value,
  onChange,
  onMediaUploaded,
}: RichTextEditorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3],
        },
        codeBlock: false,
        code: {
          HTMLAttributes: {
            class:
              'bg-surface-container text-primary border border-tertiary px-1.5 py-0.5 font-mono text-sm no-corners',
          },
        },
        blockquote: {
          HTMLAttributes: {
            class:
              'border-l-2 border-tertiary pl-4 my-4 italic text-primary',
          },
        },
      }),
      CodeBlockLowlight.configure({
        lowlight,
        defaultLanguage: 'typescript',
        HTMLAttributes: {
          class:
            'border border-tertiary p-4 my-6 font-mono text-sm overflow-x-auto no-corners',
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: 'max-w-full h-auto border border-tertiary my-6 mx-auto block no-corners',
        },
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          'min-h-[400px] w-full bg-transparent font-body-md text-body-md text-on-surface focus:outline-none',
      },
      handleDrop: (_view, event, _slice, moved) => {
        if (!moved && event.dataTransfer?.files?.length) {
          const file = event.dataTransfer.files[0];
          if (file.type.startsWith('image/')) {
            event.preventDefault();
            void insertImageFile(file);
            return true;
          }
        }
        return false;
      },
      handlePaste: (_view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;

        for (const item of Array.from(items)) {
          if (item.type.startsWith('image/')) {
            const file = item.getAsFile();
            if (file) {
              event.preventDefault();
              void insertImageFile(file);
              return true;
            }
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [value, editor]);

  const insertImageFile = async (file: File) => {
    if (!editor) return;

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      window.alert('No hay sesión activa. Inicia sesión nuevamente para subir imágenes.');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const safeName = file.name
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9-_]/g, '-')
      .toLowerCase();
    const filePath = `articles/${Date.now()}-${safeName || 'image'}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      window.alert(`Error al subir la imagen: ${uploadError.message}`);
      return;
    }

    const { data: publicUrlData } = supabase.storage
      .from(MEDIA_BUCKET)
      .getPublicUrl(filePath);

    const publicUrl = publicUrlData.publicUrl;

    const { error: assetError } = await supabase.from('media_assets').insert({
      file_name: file.name,
      storage_path: filePath,
      public_url: publicUrl,
      mime_type: file.type,
      size_bytes: file.size,
      alt_text: file.name,
    });

    if (assetError) {
      console.error('No se pudo registrar en media_assets:', assetError.message);
    } else {
      onMediaUploaded?.();
    }

    editor
      .chain()
      .focus()
      .setImage({ src: publicUrl, alt: file.name })
      .run();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void insertImageFile(file);
    }
    e.target.value = '';
  };

  const handleAddImageByUrl = () => {
    const url = window.prompt('Pega la URL de la imagen:');
    if (!url || !editor) return;

    const alt = window.prompt('Texto alternativo (alt):') || 'Imagen del post';
    editor
      .chain()
      .focus()
      .setImage({ src: url.trim(), alt })
      .run();
  };

  const handleSetLink = () => {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href || 'https://';
    const url = window.prompt('URL del enlace:', previousUrl);

    if (url === null) return;
    if (url.trim() === '') {
      editor.chain().focus().unsetLink().run();
      return;
    }

    editor
      .chain()
      .focus()
      .extendMarkRange('link')
      .setLink({ href: url.trim() })
      .run();
  };

  const handleToggleCodeBlock = () => {
    if (!editor) return;
    if (editor.isActive('codeBlock')) {
      editor.chain().focus().toggleCodeBlock().run();
      return;
    }
    const lang =
      window.prompt(
        'Lenguaje (typescript, javascript, html, css, json, sql, bash):',
        'typescript'
      ) || 'typescript';
    editor
      .chain()
      .focus()
      .toggleCodeBlock()
      .updateAttributes('codeBlock', { language: lang })
      .run();
  };

  const handleFormatCode = () => {
    if (!editor || !editor.isActive('codeBlock')) return;

    const { state } = editor;
    const { $from } = state.selection;
    let codeBlockPos = -1;
    let codeBlockNode = null;

    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d);
      if (node.type.name === 'codeBlock') {
        codeBlockPos = $from.before(d);
        codeBlockNode = node;
        break;
      }
    }

    if (!codeBlockNode || codeBlockPos === -1) return;

    const raw = codeBlockNode.textContent;
    let indent = 0;
    const formatted = raw
      .replace(/;\s*/g, ';\n')
      .replace(/\{\s*/g, ' {\n')
      .replace(/\}\s*/g, '\n}\n')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        if (line.startsWith('}')) {
          indent = Math.max(0, indent - 1);
        }
        const indented = `${'  '.repeat(indent)}${line}`;
        if (line.endsWith('{')) {
          indent += 1;
        }
        return indented;
      })
      .join('\n');

    const start = codeBlockPos + 1;
    const end = codeBlockPos + codeBlockNode.nodeSize - 1;

    editor
      .chain()
      .focus()
      .insertContentAt({ from: start, to: end }, formatted)
      .run();
  };

  if (!editor) return null;

  const buttonClass = (isActive: boolean) =>
    `px-2.5 py-1.5 border border-tertiary no-corners font-label-caps text-label-caps transition-colors flex items-center gap-1 ${
      isActive
        ? 'bg-primary text-on-primary'
        : 'bg-transparent text-primary hover:bg-primary hover:text-on-primary'
    }`;

  return (
    <div className="w-full">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex flex-wrap items-center gap-1.5 border-b border-tertiary pb-3 mb-4">
        <button
          type="button"
          title="Negrita"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`${buttonClass(editor.isActive('bold'))} font-bold`}
        >
          B
        </button>

        <button
          type="button"
          title="Cursiva"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`${buttonClass(editor.isActive('italic'))} italic`}
        >
          I
        </button>

        <button
          type="button"
          title="Título H2"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={buttonClass(editor.isActive('heading', { level: 2 }))}
        >
          H2
        </button>

        <button
          type="button"
          title="Código en línea"
          onClick={() => editor.chain().focus().toggleCode().run()}
          className={`${buttonClass(editor.isActive('code'))} font-mono text-xs`}
        >
          <span className="material-symbols-outlined text-[16px]">code</span>
          Inline
        </button>

        <button
          type="button"
          title="Bloque de código"
          onClick={handleToggleCodeBlock}
          className={buttonClass(editor.isActive('codeBlock'))}
        >
          <span className="material-symbols-outlined text-[16px]">data_object</span>
          Code Block
        </button>

        {editor.isActive('codeBlock') && (
          <button
            type="button"
            title="Formatear código con saltos de línea e indentación"
            onClick={handleFormatCode}
            className={buttonClass(false)}
          >
            <span className="material-symbols-outlined text-[16px]">auto_fix_high</span>
            Format
          </button>
        )}

        <button
          type="button"
          title="Cita"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={buttonClass(editor.isActive('blockquote'))}
        >
          <span className="material-symbols-outlined text-[16px]">format_quote</span>
          Quote
        </button>

        <button
          type="button"
          title="Enlace"
          onClick={handleSetLink}
          className={buttonClass(editor.isActive('link'))}
        >
          <span className="material-symbols-outlined text-[16px]">link</span>
          Link
        </button>

        <button
          type="button"
          title="Insertar imagen por URL"
          onClick={handleAddImageByUrl}
          className={buttonClass(false)}
        >
          <span className="material-symbols-outlined text-[16px]">add_photo_alternate</span>
          URL Image
        </button>

        <button
          type="button"
          title="Subir imagen desde tu computadora"
          onClick={() => fileInputRef.current?.click()}
          className={buttonClass(false)}
        >
          <span className="material-symbols-outlined text-[16px]">upload</span>
          Upload Image
        </button>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}