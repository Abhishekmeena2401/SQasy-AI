import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  Code2,
  Copy,
  Database,
  History,
  Link2,
  Loader2,
  Menu,
  Plus,
  Sparkles,
  Table2,
  Trash2,
  X,
} from "lucide-react";

// const API_BASE = "http://localhost:5000";
// const API_BASE = "https://s-qasy-ai.vercel.app/api";

const API_BASE = "https://s-qasy-ai.vercel.app";


// Tool configuration kept in one simple array
const TOOLS = [
  {
    id: "schema",
    name: "Schema Generator",
    shortName: "Schema",
    description:
      "Describe your project in plain English to generate tables, keys, relationships, and SQL CREATE statements.",
    placeholder:
      "Example: An online bookstore with users, books, authors, orders, and order items.",
    icon: Table2,
  },
  {
    id: "sql",
    name: "SQL Generator",
    shortName: "SQL",
    description:
      "Turn English instructions into clean SQL queries. Include your table structure in the same box if you have one.",
    placeholder:
      "Example: Tables: users(id, name), orders(id, user_id, total). Get the top 5 users by total spending.",
    icon: Code2,
  },
  {
    id: "explain",
    name: "SQL Explainer",
    shortName: "Explain",
    description:
      "Paste any existing SQL query to get its overall purpose and a step-by-step breakdown in simple English.",
    placeholder:
      "Example: SELECT u.name, COUNT(o.id) FROM users u LEFT JOIN orders o ON u.id = o.user_id GROUP BY u.name;",
    icon: BookOpen,
  },
];

// Helper to get a tool object by id
function getToolInfo(toolId) {
  return TOOLS.find((t) => t.id === toolId) || null;
}

// Helper to shorten history text for the sidebar
function shortenText(text, maxLength = 42) {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLength) {
    return clean;
  }
  return clean.slice(0, maxLength) + "...";
}

function App() {
  // Basic React state only (useState)
  const [activeTool, setActiveTool] = useState(null); // null = dashboard cards
  const [input, setInput] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentTool = getToolInfo(activeTool);

  // Load saved history once when the app starts
  useEffect(() => {
    loadHistory();
  }, []);

  async function loadHistory() {
    setHistoryLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/history`);
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        setHistory(data);
      }
    } catch (err) {
      // Keep UI usable even if backend is not started yet
      console.error("Could not load history:", err.message);
    } finally {
      setHistoryLoading(false);
    }
  }

  // Switch between tools using simple React state
  function handleSelectTool(toolId) {
    setActiveTool(toolId);
    setInput("");
    setResult(null);
    setError("");
    setSelectedHistoryId(null);
    setCopied(false);
    setSidebarOpen(false);
  }

  // Reset current workspace back to the main dashboard
  function handleNewSession() {
    setActiveTool(null);
    setInput("");
    setResult(null);
    setError("");
    setSelectedHistoryId(null);
    setCopied(false);
    setSidebarOpen(false);
  }

  // Clear only the current input and response
  function handleClear() {
    setInput("");
    setResult(null);
    setError("");
    setSelectedHistoryId(null);
    setCopied(false);
  }

  // Load a saved history item without calling Gemini again
  function handleSelectHistory(item) {
    setActiveTool(item.tool);
    setInput(item.input);
    setResult(item.response);
    setSelectedHistoryId(item._id);
    setError("");
    setCopied(false);
    setSidebarOpen(false);
  }

  // Copy text to clipboard and show brief feedback
  async function handleCopy(text) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setError("Could not copy to clipboard. Please copy manually.");
    }
  }

  // Build plain text for the Copy button depending on active tool
  function getCopyText() {
    if (!result) return "";
    if (activeTool === "schema" || activeTool === "sql") {
      return result.sql || "";
    }
    if (activeTool === "explain") {
      const steps = Array.isArray(result.clauses)
        ? result.clauses
            .map((c) => `${c.clause}\n${c.explanation}`)
            .join("\n\n")
        : "";
      return `${result.purpose || ""}\n\n${steps}`.trim();
    }
    return "";
  }

  // Send request to backend POST /api/generate
  async function handleGenerate() {
    if (!input.trim()) {
      setError("Please enter your requirements or SQL query before generating.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setCopied(false);

    try {
      const res = await fetch(`${API_BASE}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tool: activeTool,
          input: input.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong while generating.");
        return;
      }

      // Show AI output and prepend the saved record to local history
      setResult(data.response);
      setSelectedHistoryId(data._id);
      setHistory((prev) => [data, ...prev]);
    } catch (err) {
      setError(
        "Cannot connect to backend server. Make sure backend is running on port 5000."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-[#111113] text-zinc-100">
      {/* Mobile backdrop when sidebar is open */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-20 bg-black/60 lg:hidden"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-zinc-800 bg-[#18181B] transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Branding */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <button
            onClick={handleNewSession}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F97316] text-white shadow-sm">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold tracking-tight text-white">
                SQasy AI
              </div>
              <div className="text-xs text-zinc-400">SQL & Schema Assistant</div>
            </div>
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* New Session Button */}
        <div className="p-4">
          <button
            onClick={handleNewSession}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-[#202024] px-4 py-2.5 text-sm font-medium text-white transition hover:border-[#F97316] hover:text-[#F97316]"
          >
            <Plus className="h-4 w-4" />
            New Session
          </button>
        </div>

        {/* Recent History */}
        <div className="flex items-center gap-2 px-5 pb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <History className="h-3.5 w-3.5" />
          Recent History
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-4">
          {historyLoading ? (
            <div className="flex items-center gap-2 px-3 py-4 text-xs text-zinc-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Loading history...
            </div>
          ) : history.length === 0 ? (
            <p className="px-3 py-4 text-xs leading-relaxed text-zinc-500">
              No saved sessions yet. Generate a schema, query, or explanation to
              see it here.
            </p>
          ) : (
            <div className="space-y-1">
              {history.map((item) => {
                const toolMeta = getToolInfo(item.tool);
                const isSelected = selectedHistoryId === item._id;

                return (
                  <button
                    key={item._id}
                    onClick={() => handleSelectHistory(item)}
                    className={`w-full rounded-lg border px-3 py-2.5 text-left transition ${
                      isSelected
                        ? "border-[#F97316]/60 bg-[#202024] text-white"
                        : "border-transparent text-zinc-300 hover:bg-[#202024] hover:text-white"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#F97316]">
                        {toolMeta ? toolMeta.shortName : item.tool}
                      </span>
                    </div>
                    <p className="truncate text-xs text-zinc-300">
                      {shortenText(item.input)}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navbar */}
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-zinc-800 bg-[#111113]/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-zinc-800 bg-[#18181B] p-2 text-zinc-300 hover:text-white lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              onClick={handleNewSession}
              className="flex items-center gap-2 text-sm font-semibold text-white lg:hidden"
            >
              <Database className="h-4 w-4 text-[#F97316]" />
              SQasy AI
            </button>
            <span className="hidden text-sm font-medium text-zinc-400 lg:inline">
              Database Design &amp; SQL Assistant
            </span>
          </div>

          <nav className="flex items-center gap-1 sm:gap-2">
            {TOOLS.map((tool) => {
              const isActive = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  onClick={() => handleSelectTool(tool.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition sm:px-3.5 sm:py-2 sm:text-sm ${
                    isActive
                      ? "bg-[#F97316] text-white shadow-sm"
                      : "text-zinc-300 hover:bg-[#202024] hover:text-white"
                  }`}
                >
                  <span className="hidden sm:inline">{tool.name}</span>
                  <span className="sm:hidden">{tool.shortName}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-8 sm:py-10">
          {!currentTool ? (
            /* Initial Dashboard View */
            <div>
              <div className="mb-10 max-w-2xl">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-[#18181B] px-3 py-1 text-xs font-medium text-[#F97316]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Powered by Google Gemini
                </div>
                <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  SQasy AI
                </h1>
                <p className="mt-3 text-base leading-relaxed text-zinc-400">
                  Design relational database schemas, generate SQL queries from
                  plain English, and break down complex SQL statements step by
                  step. Select a tool below to begin.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {TOOLS.map((tool) => {
                  const Icon = tool.icon;
                  return (
                    <button
                      key={tool.id}
                      onClick={() => handleSelectTool(tool.id)}
                      className="group flex h-full flex-col rounded-xl border border-zinc-800 bg-[#202024] p-6 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#F97316] hover:shadow-lg hover:shadow-black/30"
                    >
                      <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-700 bg-[#18181B] text-[#F97316] transition group-hover:border-[#F97316]/50 group-hover:bg-[#F97316]/10">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h2 className="text-lg font-semibold text-white">
                        {tool.name}
                      </h2>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-400">
                        {tool.description}
                      </p>
                      <div className="mt-6 text-xs font-medium text-[#F97316]">
                        Open tool
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Selected Tool Interface */
            <div className="space-y-6">
              {/* Tool Heading */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mb-2 flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#202024] text-[#F97316] border border-zinc-800">
                      <currentTool.icon className="h-4 w-4" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-white">
                      {currentTool.name}
                    </h1>
                  </div>
                  <p className="text-sm text-zinc-400">
                    {currentTool.description}
                  </p>
                </div>
              </div>

              {/* Input Card */}
              <div className="rounded-xl border border-zinc-800 bg-[#202024] p-5 shadow-sm">
                <label
                  htmlFor="tool-input"
                  className="mb-2 block text-xs font-medium uppercase tracking-wider text-zinc-400"
                >
                  {activeTool === "explain" ? "SQL Query" : "Your Prompt"}
                </label>
                <textarea
                  id="tool-input"
                  rows={6}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={currentTool.placeholder}
                  className={`w-full resize-y rounded-lg border border-zinc-700 bg-[#18181B] p-4 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-[#F97316] ${
                    activeTool === "explain" ? "font-mono" : ""
                  }`}
                />

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={handleGenerate}
                      disabled={loading}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#F97316] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          Generate
                        </>
                      )}
                    </button>

                    <button
                      onClick={handleClear}
                      disabled={loading}
                      className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-[#18181B] px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-500 hover:text-white disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                      Clear
                    </button>
                  </div>

                  {selectedHistoryId && (
                    <span className="text-xs text-zinc-500">
                      Loaded from local history
                    </span>
                  )}
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <p>{error}</p>
                </div>
              )}

              {/* AI-Generated Output */}
              {result && (
                <div className="space-y-5 rounded-xl border border-zinc-800 bg-[#202024] p-6 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                    <h2 className="text-lg font-semibold text-white">
                      Generated Output
                    </h2>
                    <button
                      onClick={() => handleCopy(getCopyText())}
                      className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-[#18181B] px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:border-[#F97316] hover:text-[#F97316]"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#F97316]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          {activeTool === "explain"
                            ? "Copy Explanation"
                            : "Copy SQL"}
                        </>
                      )}
                    </button>
                  </div>

                  {/* Output 1: Schema Generator */}
                  {activeTool === "schema" && (
                    <div className="space-y-6">
                      {result.summary && (
                        <p className="text-sm leading-relaxed text-zinc-300">
                          {result.summary}
                        </p>
                      )}

                      {/* Tables List */}
                      {Array.isArray(result.tables) && result.tables.length > 0 && (
                        <div className="space-y-4">
                          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                            Tables
                          </h3>
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            {result.tables.map((table, index) => (
                              <div
                                key={`${table.name}-${index}`}
                                className="overflow-hidden rounded-lg border border-zinc-800 bg-[#18181B]"
                              >
                                <div className="border-b border-zinc-800 bg-zinc-900/70 px-4 py-2.5 font-mono text-sm font-medium text-[#F97316]">
                                  {table.name}
                                </div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-xs">
                                    <thead>
                                      <tr className="border-b border-zinc-800 text-zinc-400">
                                        <th className="px-4 py-2 font-medium">
                                          Column
                                        </th>
                                        <th className="px-4 py-2 font-medium">
                                          Type
                                        </th>
                                        <th className="px-4 py-2 font-medium">
                                          Key
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {(table.columns || []).map((col, i) => (
                                        <tr
                                          key={`${col.name}-${i}`}
                                          className="border-b border-zinc-800/60 last:border-b-0"
                                        >
                                          <td className="px-4 py-2 font-mono text-zinc-100">
                                            {col.name}
                                          </td>
                                          <td className="px-4 py-2 font-mono text-zinc-400">
                                            {col.type}
                                          </td>
                                          <td className="px-4 py-2">
                                            {col.key ? (
                                              <span className="rounded bg-[#F97316]/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#F97316]">
                                                {col.key}
                                              </span>
                                            ) : (
                                              <span className="text-zinc-600">
                                                -
                                              </span>
                                            )}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Relationships */}
                      {Array.isArray(result.relationships) &&
                        result.relationships.length > 0 && (
                          <div className="space-y-3">
                            <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-zinc-400">
                              <Link2 className="h-4 w-4" />
                              Relationships
                            </h3>
                            <ul className="space-y-2 rounded-lg border border-zinc-800 bg-[#18181B] p-4">
                              {result.relationships.map((rel, index) => (
                                <li
                                  key={index}
                                  className="text-sm text-zinc-300"
                                >
                                  {rel}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                      {/* CREATE TABLE SQL */}
                      {result.sql && (
                        <div className="space-y-2">
                          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                            CREATE TABLE SQL
                          </h3>
                          <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-[#111113] p-4 text-xs leading-relaxed text-zinc-100">
                            <code>{result.sql}</code>
                          </pre>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Output 2: SQL Generator */}
                  {activeTool === "sql" && (
                    <div className="space-y-5">
                      {result.sql && (
                        <div className="space-y-2">
                          <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                            Generated SQL Query
                          </h3>
                          <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-[#111113] p-4 text-sm leading-relaxed text-zinc-100">
                            <code>{result.sql}</code>
                          </pre>
                        </div>
                      )}
                      {result.explanation && (
                        <div className="rounded-lg border border-zinc-800 bg-[#18181B] p-4">
                          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#F97316]">
                            Explanation
                          </h3>
                          <p className="text-sm leading-relaxed text-zinc-300">
                            {result.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Output 3: SQL Explainer */}
                  {activeTool === "explain" && (
                    <div className="space-y-5">
                      {result.purpose && (
                        <div className="rounded-lg border border-zinc-800 bg-[#18181B] p-4">
                          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#F97316]">
                            Query Purpose
                          </h3>
                          <p className="text-sm leading-relaxed text-zinc-200">
                            {result.purpose}
                          </p>
                        </div>
                      )}

                      {Array.isArray(result.clauses) &&
                        result.clauses.length > 0 && (
                          <div className="space-y-3">
                            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">
                              Step-by-Step Breakdown
                            </h3>
                            <div className="space-y-3">
                              {result.clauses.map((item, index) => (
                                <div
                                  key={index}
                                  className="rounded-lg border border-zinc-800 bg-[#18181B] p-4"
                                >
                                  <div className="mb-2 flex items-center gap-2">
                                    <span className="flex h-5 w-5 items-center justify-center rounded bg-[#F97316]/15 text-[11px] font-semibold text-[#F97316]">
                                      {index + 1}
                                    </span>
                                    <code className="break-all rounded bg-[#111113] px-2 py-1 text-xs text-zinc-100">
                                      {item.clause}
                                    </code>
                                  </div>
                                  <p className="pl-7 text-sm leading-relaxed text-zinc-300">
                                    {item.explanation}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
