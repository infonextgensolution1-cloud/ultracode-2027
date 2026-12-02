let raw = "";
for await (const c of process.stdin) raw += c;
const { tool_name, tool_input = {} } = JSON.parse(raw);
const out = (permissionDecision, permissionDecisionReason) => {
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision, permissionDecisionReason } }));
  process.exit(0);
};
if (tool_name === "Bash") {
  const c = tool_input.command || "";
  if (/\bgit\b[^;&|]*\b(push|merge)\b|\bgh\s+pr\s+merge\b/.test(c)) out("ask", "Push or merge needs your approval.");
  if (/db:migrate|migrate\.mjs/.test(c)) out("ask", "Database migration needs your approval. Back up first.");
} else {
  const name = (tool_input.file_path || "").split("/").pop();
  if (name === "package-lock.json") out("deny", "Don't hand-edit the lock file; use npm.");
  if (name.startsWith(".env") && name !== ".env.example") out("deny", "Environment files hold secrets.");
}
