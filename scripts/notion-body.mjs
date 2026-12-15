// Notion の本文ブロックと Markdown の変換、本文の節の範囲を扱う。
// Notion の API を呼ばない計算だけを置き、トークンなしでテストできるようにする（notion-body.test.mjs）。

export const plain = (rich) => (rich || []).map((r) => r.plain_text).join("");

// Notion は Markdown 記法を解釈しない。`#` を含む行をそのまま渡すと、
// 見出しにならず `#` が本文へ残る。ブロック種別へ変換してから渡す。

// **太字** と `コード` と、リンク [文字](URL) と、ページメンション @{<pageId>|タイトル} だけをインラインで扱う。
// リンクは body-get が書き出す形と同じなので、読んだ本文を書き戻してもリンクが消えない。
// メンションのタイトルは読みやすさのためだけにあり、Notion は今のページ名を表示する。
const MENTION = /^@\{([0-9a-f-]{32,36})(?:\|[^}]*)?\}$/i;
const LINK = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/;

export function richText(text) {
  const parts = [];
  const pattern = /(\[[^\]]+\]\(https?:\/\/[^)\s]+\)|\*\*[^*]+\*\*|`[^`]+`|@\{[0-9a-f-]{32,36}(?:\|[^}]*)?\})/gi;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > last) parts.push({ text: { content: text.slice(last, match.index) } });
    const token = match[0];
    const mention = token.match(MENTION);
    const link = token.match(LINK);
    if (link) {
      parts.push({ text: { content: link[1], link: { url: link[2] } } });
    } else if (mention) {
      parts.push({ type: "mention", mention: { type: "page", page: { id: mention[1] } } });
    } else if (token.startsWith("**")) {
      parts.push({ text: { content: token.slice(2, -2) }, annotations: { bold: true } });
    } else {
      parts.push({ text: { content: token.slice(1, -1) }, annotations: { code: true } });
    }
    last = match.index + token.length;
  }
  if (last < text.length) parts.push({ text: { content: text.slice(last) } });
  if (!parts.length) parts.push({ text: { content: text } });
  return parts.map((p) => (p.text ? { ...p, text: { ...p.text, content: p.text.content.slice(0, 2000) } } : p));
}

const block = (type, payload) => ({ object: "block", type, [type]: payload });

function tableRow(cells) {
  return { object: "block", type: "table_row", table_row: { cells: cells.map((c) => richText(c)) } };
}

export function bodyBlocks(text) {
  const lines = text.split("\n");
  const blocks = [];

  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) continue;

    // コードブロックは閉じフェンスまでまとめる。
    const fence = line.match(/^```(\w*)/);
    if (fence) {
      const body = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        body.push(lines[i]);
        i += 1;
      }
      const languages = ["javascript", "typescript", "python", "bash", "shell", "json", "sql", "yaml", "markdown"];
      blocks.push(
        block("code", {
          rich_text: [{ text: { content: body.join("\n").slice(0, 2000) } }],
          language: languages.includes(fence[1]) ? fence[1] : "plain text",
        }),
      );
      continue;
    }

    // 表は連続する行をまとめて 1 つのブロックにする。区切り行は捨てる。
    if (line.startsWith("|") && line.endsWith("|")) {
      const rows = [];
      while (i < lines.length) {
        const row = lines[i].trim();
        if (!row.startsWith("|") || !row.endsWith("|")) break;
        const cells = row.slice(1, -1).split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i += 1;
      }
      i -= 1;
      const width = Math.max(...rows.map((r) => r.length));
      blocks.push(
        block("table", {
          table_width: width,
          has_column_header: true,
          has_row_header: false,
          children: rows.map((r) => tableRow([...r, ...Array(width - r.length).fill("")])),
        }),
      );
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      blocks.push(block(`heading_${heading[1].length}`, { rich_text: richText(heading[2]) }));
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line)) {
      blocks.push(block("divider", {}));
      continue;
    }
    if (line.startsWith("> ")) {
      blocks.push(block("quote", { rich_text: richText(line.slice(2)) }));
      continue;
    }
    const bullet = line.match(/^[-*]\s+(.*)$/);
    if (bullet) {
      blocks.push(block("bulleted_list_item", { rich_text: richText(bullet[1]) }));
      continue;
    }
    const numbered = line.match(/^\d+\.\s+(.*)$/);
    if (numbered) {
      blocks.push(block("numbered_list_item", { rich_text: richText(numbered[1]) }));
      continue;
    }
    blocks.push(block("paragraph", { rich_text: richText(line) }));
  }

  return blocks;
}

// body-set が消して書き直してよいブロックの種類。本文の文章から作り直せるものだけにする。
// 子ページ、データベース、画像やファイルなどは、消すとページごとゴミ箱へ移るか中身が失われるので残す。
export const REWRITABLE_TYPES = new Set([
  "paragraph",
  "heading_1",
  "heading_2",
  "heading_3",
  "bulleted_list_item",
  "numbered_list_item",
  "to_do",
  "toggle",
  "quote",
  "callout",
  "code",
  "divider",
  "table",
  "table_row",
]);

// 本文を読むときの、Markdown に近い形への変換。
// ページメンションは @{<pageId>|タイトル} にし、そのまま body-section へ書き戻せるようにする。それ以外のメンションは `@名前` になる。
export function richToMarkdown(rich) {
  return (rich || [])
    .map((r) => {
      if (r.type === "mention" && r.mention?.type === "page") {
        return `@{${r.mention.page.id}|${r.plain_text.replace(/[{}|]/g, "")}}`;
      }
      if (r.type === "mention") return `@${r.plain_text}`;
      let text = r.plain_text;
      if (r.annotations?.code) text = `\`${text}\``;
      if (r.annotations?.bold) text = `**${text}**`;
      if (r.href) text = `[${text}](${r.href})`;
      return text;
    })
    .join("");
}

export const headingLevel = (b) => (/^heading_[123]$/.test(b.type) ? Number(b.type.slice(-1)) : 0);

// 「現在地（2026-11-24）」のように後ろに括弧書きが付いた見出しも、「現在地」で一致させる。
export function isSameHeading(text, name) {
  return text === name || (text.startsWith(name) && /^[（(]/.test(text.slice(name.length)));
}

// 見出しが name の節を探す。節は、その見出しの次から、同じか上の段の次の見出しの手前まで。
// 一致が 1 つでなければ、件数だけを返す。
// stopAt を渡すと、その見出しより後ろは探さない。プロジェクトの本文の後ろに入れた案件資料の原文に、
// 同じ名前の見出し（「工数」など）があっても、プロジェクトの節だけを選べるようにするため。
export function findSection(blocks, name, { stopAt } = {}) {
  const textOf = (b) => plain(b[b.type].rich_text).trim();
  const stop = stopAt && name !== stopAt ? blocks.findIndex((b) => headingLevel(b) && textOf(b) === stopAt) : -1;
  const searched = stop >= 0 ? blocks.slice(0, stop) : blocks;
  const matches = searched
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => headingLevel(b) && isSameHeading(textOf(b), name));
  if (matches.length !== 1) return { count: matches.length };
  const { b: heading, i: start } = matches[0];
  const level = headingLevel(heading);
  let end = start + 1;
  while (end < blocks.length && !(headingLevel(blocks[end]) && headingLevel(blocks[end]) <= level)) end += 1;
  return { count: 1, heading, section: blocks.slice(start + 1, end) };
}
