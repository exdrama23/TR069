import { useRef, useCallback, useEffect, useState } from 'react';
import Editor, { BeforeMount } from '@monaco-editor/react';
import { Maximize2 as Maximize2Icon, Minimize2 as Minimize2Icon, Sun as SunIcon, Moon as MoonIcon } from 'lucide-react';

interface ScriptEditorProps {
  value: string;
  onChange: (value: string) => void;
  language?: 'javascript' | 'python' | 'go' | 'json' | 'xml';
  readOnly?: boolean;
  height?: string;
}

const LANGUAGE_MAP: Record<string, string> = {
  javascript: 'javascript',
  python: 'python',
  go: 'go',
  json: 'json',
  xml: 'xml',
};

const STORAGE_KEY = 'script_editor_theme';

function getInitialTheme(): 'vs-dark' | 'vs-light' {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'vs-dark' || saved === 'vs-light') return saved;
  } catch { /* noop */ }
  return 'vs-dark';
}

export default function ScriptEditor({
  value,
  onChange,
  language = 'javascript',
  readOnly = false,
  height = '250px',
}: ScriptEditorProps) {
  const editorRef = useRef<unknown>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [fs, setFs] = useState(false);
  const [theme, setTheme] = useState<'vs-dark' | 'vs-light'>(getInitialTheme);

  const handleEditorWillMount: BeforeMount = useCallback((monaco) => {
    for (const lang of ['javascript', 'python', 'go', 'json', 'xml']) {
      monaco.languages.registerCompletionItemProvider(lang, {
        provideCompletionItems: (model: { getWordUntilPosition: (pos: { lineNumber: number; column: number }) => { startColumn: number; endColumn: number; word: string } }, position: { lineNumber: number; column: number }) => {
          const word = model.getWordUntilPosition(position);
          const range = {
            startLineNumber: position.lineNumber,
            endLineNumber: position.lineNumber,
            startColumn: word.startColumn,
            endColumn: word.endColumn,
          };
          return {
            suggestions: [{
              label: 'set',
              kind: monaco.languages.CompletionItemKind.Function,
              documentation: 'Define um parâmetro TR-069 no dispositivo.',
              insertText: 'set("${1:path}", ${2:value})',
              insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
              range,
            }],
          };
        },
      });
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(prev => {
      const next = prev === 'vs-dark' ? 'vs-light' : 'vs-dark';
      try { localStorage.setItem(STORAGE_KEY, next); } catch { /* noop */ }
      return next;
    });
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }, []);

  useEffect(() => {
    const handler = () => {
      const active = !!document.fullscreenElement;
      setFs(active);
      requestAnimationFrame(() => (editorRef.current as { layout?: () => void })?.layout?.());
    };
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  const handleEditorChange = useCallback((val: string | undefined) => {
    onChange(val || '');
  }, [onChange]);

  const monacoLanguage = LANGUAGE_MAP[language] || 'javascript';
  const editorHeight = fs ? '100dvh' : height;
  const isDark = theme === 'vs-dark';
  const fsBg = isDark ? '#0f172a' : '#ffffff';

  return (
    <div
      ref={containerRef}
      className={`relative group overflow-hidden ${fs ? '' : 'rounded-2xl border border-slate-200'}`}
      style={fs ? {
        position: 'fixed', inset: 0, zIndex: 9999, background: fsBg,
        padding: 0, display: 'flex', flexDirection: 'column',
      } : undefined}
    >
      <div
        className={`absolute ${fs ? 'top-4' : 'top-3'} right-3 z-10 flex items-center gap-2 ${
          fs ? '' : 'opacity-0 group-hover:opacity-100 transition-opacity'
        }`}
      >
        <button
          onClick={toggleTheme}
          className="p-2 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg shadow-sm hover:bg-white text-slate-500 hover:text-slate-700 transition-all cursor-pointer"
          title={isDark ? 'Tema claro' : 'Tema escuro'}
        >
          {isDark ? <SunIcon size={14} /> : <MoonIcon size={14} />}
        </button>
        <button
          onClick={toggleFullscreen}
          className="p-2 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg shadow-sm hover:bg-white text-slate-500 hover:text-slate-700 transition-all cursor-pointer"
          title="Tela cheia (Ctrl+F)"
        >
          {fs ? <Minimize2Icon size={14} /> : <Maximize2Icon size={14} />}
        </button>
      </div>
      <div style={fs ? { flex: 1, minHeight: 0 } : undefined}>
        <Editor
          height={editorHeight}
          language={monacoLanguage}
          value={value}
          theme={theme}
          onChange={handleEditorChange}
          beforeMount={handleEditorWillMount}
          onMount={(editor, monaco) => {
            editorRef.current = editor;
            editor.addAction({
              id: 'toggle-fullscreen',
              label: 'Alternar Tela Cheia',
              keybindings: [monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyF],
              run: () => toggleFullscreen(),
            });
          }}
          options={{
            readOnly,
            minimap: { enabled: false },
            lineNumbers: 'on',
            folding: true,
            fontSize: 13,
            fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
            tabSize: 2,
            renderWhitespace: 'selection',
            bracketPairColorization: { enabled: true },
            autoClosingBrackets: 'always',
            autoClosingQuotes: 'always',
            formatOnPaste: true,
            scrollBeyondLastLine: false,
            smoothScrolling: true,
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            padding: { top: 16, bottom: 16 },
            wordWrap: 'on',
          }}
        />
      </div>
    </div>
  );
}
