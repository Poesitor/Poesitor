import { highlight } from "@/lib/highlight";

const LANGUAGE_NAMES: Record<string, string> = {
  ts: "TypeScript",
  typescript: "TypeScript",
  tsx: "TSX",
  js: "JavaScript",
  javascript: "JavaScript",
  jsx: "JSX",
  py: "Python",
  python: "Python",
  bash: "Bash",
  sh: "Shell",
  shell: "Shell",
  json: "JSON",
  css: "CSS",
  html: "HTML",
  sql: "SQL",
  yaml: "YAML",
  go: "Go",
  rust: "Rust",
};

export default async function CodeBlock({ code, language }: { code: string; language: string }) {
  const html = await highlight(code, language);
  const label = LANGUAGE_NAMES[language] ?? (language || null);
  return (
    <div className="code-block">
      {label && <span className="code-block-language">{label}</span>}
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
