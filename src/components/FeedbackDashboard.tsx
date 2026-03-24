import { useState, useMemo } from "react";
import { motion, type Variants } from "motion/react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    Cell,
    PieChart,
    Pie,
} from "recharts";
import feedbackData from "../data/pr-feedback.json";
import analysisData from "../data/feedback-analysis.json";

/* ── types ──────────────────────────────────────────────────────── */

interface Comment {
    type: "review_comment" | "issue_comment" | "review";
    repo: string;
    pr_number: number;
    pr_title: string;
    id: number;
    author: string;
    body: string;
    created_at: string;
    updated_at?: string;
    path?: string;
    diff_hunk?: string;
    in_reply_to_id?: number;
    state?: string;
}

interface Insight {
    key: string;
    label: string;
    icon: string;
    description: string;
    count: number;
    reviewers: { name: string; count: number }[];
    quotes: { text: string; author: string; pr: string; file: string }[];
}

interface HotspotFile {
    path: string;
    comments: number;
    themes: string[];
}

interface KnowledgeRule {
    rule: string;
    source: string;
    detail: string;
    area: string;
}

interface TopPR {
    ref: string;
    title: string;
    comments: number;
    reviewers: number;
}

/* ── palette ────────────────────────────────────────────────────── */

const c = {
    bg: "#041f12",
    card: "#072e1b",
    border: "rgba(255,255,255,0.08)",
    text: "#e8f0ec",
    secondary: "#7fa893",
    tertiary: "#4e7a63",
    accent: "#1db954",
    accentMuted: "rgba(29,185,84,0.25)",
    brand: "#084625",
};

const font = "'DM Sans', system-ui, -apple-system, sans-serif";
const mono = "'DM Mono', 'Menlo', 'Consolas', monospace";

const BOTS = new Set(["Copilot", "copilot-pull-request-reviewer[bot]"]);

const reviewerColors: Record<string, string> = {
    aDepan: "#5cb8ff",
    sadzai: "#34d399",
    lrprice79q: "#f59e0b",
    "peter-qopla": "#a78bfa",
    sivakolli120: "#f97316",
    QoplaDima: "#ec4899",
    smastika: "#06b6d4",
    VanishaArora55: "#f43f5e",
    shivanipandey55: "#84cc16",
    aayushree12: "#e879f9",
};

const areaColors: Record<string, string> = {
    "React patterns": "#5cb8ff",
    Architecture: "#a78bfa",
    "Code quality": "#34d399",
    i18n: "#f59e0b",
    UI: "#ec4899",
    Performance: "#f97316",
    Process: "#06b6d4",
    "Business logic": "#84cc16",
};

/* ── motion ─────────────────────────────────────────────────────── */

const container: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: 0.07 } },
};

const fadeUp: Variants = {
    hidden: { opacity: 0, y: 20 },
    show: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
    },
};

/* ── helpers ────────────────────────────────────────────────────── */

const allComments = feedbackData.comments as Comment[];
const humanComments = allComments.filter((c) => !BOTS.has(c.author));
const botComments = allComments.filter((c) => BOTS.has(c.author));
const insights = analysisData.insights as Insight[];
const hotspots = analysisData.hotspot_files as HotspotFile[];
const knowledge = analysisData.codebase_knowledge as KnowledgeRule[];
const topPRs = analysisData.top_discussed_prs as TopPR[];

function getMonthlyData(comments: Comment[]) {
    const months: Record<string, number> = {};
    const order = [
        "2025-04", "2025-05", "2025-06", "2025-07", "2025-08", "2025-09",
        "2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03",
    ];
    for (const m of order) months[m] = 0;
    for (const c of comments) {
        const m = c.created_at?.slice(0, 7);
        if (m && m in months) months[m]++;
    }
    const labels: Record<string, string> = {
        "2025-04": "Apr", "2025-05": "May", "2025-06": "Jun",
        "2025-07": "Jul", "2025-08": "Aug", "2025-09": "Sep",
        "2025-10": "Oct", "2025-11": "Nov", "2025-12": "Dec",
        "2026-01": "Jan", "2026-02": "Feb", "2026-03": "Mar",
    };
    return order.map((m) => ({ month: labels[m], count: months[m] }));
}

function getReviewerStats(comments: Comment[]) {
    const map: Record<string, number> = {};
    for (const c of comments) {
        map[c.author] = (map[c.author] || 0) + 1;
    }
    return Object.entries(map)
        .sort((a, b) => b[1] - a[1])
        .map(([name, count]) => ({
            name,
            count,
            color: reviewerColors[name] || "#7fa893",
        }));
}

function getTypeBreakdown(comments: Comment[]) {
    const map: Record<string, number> = {};
    const labels: Record<string, string> = {
        review_comment: "Code review",
        issue_comment: "Discussion",
        review: "PR review",
    };
    for (const c of comments) {
        const label = labels[c.type] || c.type;
        map[label] = (map[label] || 0) + 1;
    }
    const colors: Record<string, string> = {
        "Code review": "#1db954",
        Discussion: "#5cb8ff",
        "PR review": "#f59e0b",
    };
    return Object.entries(map).map(([name, value]) => ({
        name,
        value,
        color: colors[name] || "#7fa893",
    }));
}

function truncate(str: string, len: number) {
    if (!str) return "";
    const clean = str.replace(/\r?\n/g, " ").replace(/\s+/g, " ").trim();
    return clean.length > len ? clean.slice(0, len) + "..." : clean;
}

function formatDate(iso: string) {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/* ── tooltip ────────────────────────────────────────────────────── */

interface TooltipPayloadItem {
    value: number;
}

function ChartTooltip({
    active,
    payload,
    label,
}: {
    active?: boolean;
    payload?: TooltipPayloadItem[];
    label?: string;
}) {
    if (!active || !payload?.length) return null;
    return (
        <div
            style={{
                background: "#0a3d22",
                border: `1px solid ${c.border}`,
                borderRadius: 8,
                padding: "8px 14px",
                fontFamily: font,
                fontSize: 13,
                color: c.text,
                boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
            }}
        >
            <span style={{ fontWeight: 600 }}>{payload[0].value}</span>{" "}
            <span style={{ color: c.secondary }}>comments in {label}</span>
        </div>
    );
}

/* ── sub-components ─────────────────────────────────────────────── */

function InsightCard({ insight, onSelect }: { insight: Insight; onSelect: () => void }) {
    const isPositive = insight.key === "positive";
    const actionable = insights.filter((i) => i.key !== "positive");
    const maxCount = Math.max(...actionable.map((i) => i.count), 1);

    return (
        <motion.div
            whileHover={{ scale: 1.01 }}
            onClick={onSelect}
            style={{
                background: c.card,
                border: `0.5px solid ${c.border}`,
                borderRadius: 14,
                padding: "18px 20px",
                cursor: "pointer",
                transition: "border-color 0.2s",
            }}
        >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                <span style={{ fontSize: 18 }}>{insight.icon}</span>
                <span style={{ fontSize: 14, fontWeight: 600, color: c.text, flex: 1 }}>
                    {insight.label}
                </span>
                <span
                    style={{
                        fontFamily: mono,
                        fontSize: 13,
                        fontWeight: 600,
                        color: isPositive ? c.accent : c.text,
                    }}
                >
                    {insight.count}
                </span>
            </div>
            <div style={{ fontSize: 12, color: c.secondary, lineHeight: 1.5, marginBottom: 10 }}>
                {insight.description}
            </div>
            {!isPositive && (
                <div
                    style={{
                        height: 4,
                        background: "rgba(255,255,255,0.06)",
                        borderRadius: 2,
                        overflow: "hidden",
                    }}
                >
                    <div
                        style={{
                            height: "100%",
                            width: `${(insight.count / maxCount) * 100}%`,
                            background: c.accent,
                            borderRadius: 2,
                        }}
                    />
                </div>
            )}
            <div style={{ display: "flex", gap: 4, marginTop: 8, flexWrap: "wrap" }}>
                {insight.reviewers.slice(0, 3).map((r) => (
                    <span
                        key={r.name}
                        style={{
                            fontSize: 11,
                            color: reviewerColors[r.name] || c.secondary,
                            background: `${reviewerColors[r.name] || c.secondary}18`,
                            padding: "1px 8px",
                            borderRadius: 100,
                        }}
                    >
                        {r.name}
                    </span>
                ))}
            </div>
        </motion.div>
    );
}

function KnowledgeCard({ rule }: { rule: KnowledgeRule }) {
    return (
        <motion.div
            whileHover={{ x: 3 }}
            transition={{ duration: 0.15 }}
            style={{
                padding: "14px 16px",
                borderBottom: `1px solid ${c.border}`,
            }}
        >
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span
                    style={{
                        fontSize: 11,
                        fontWeight: 600,
                        color: areaColors[rule.area] || c.accent,
                        background: `${areaColors[rule.area] || c.accent}18`,
                        padding: "2px 10px",
                        borderRadius: 100,
                    }}
                >
                    {rule.area}
                </span>
                <span style={{ fontSize: 11, color: c.tertiary }}>via {rule.source}</span>
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: c.text, marginBottom: 4 }}>
                {rule.rule}
            </div>
            <div style={{ fontSize: 13, color: c.secondary, lineHeight: 1.5 }}>
                {rule.detail}
            </div>
        </motion.div>
    );
}

function QuoteBlock({
    quote,
}: {
    quote: { text: string; author: string; pr: string; file: string };
}) {
    return (
        <div
            style={{
                padding: "10px 14px",
                background: "rgba(255,255,255,0.03)",
                borderRadius: 8,
                borderLeft: `3px solid ${reviewerColors[quote.author] || c.tertiary}`,
                marginBottom: 8,
            }}
        >
            <div style={{ fontSize: 13, color: c.secondary, lineHeight: 1.5, marginBottom: 4 }}>
                "{truncate(quote.text, 250)}"
            </div>
            <div style={{ display: "flex", gap: 8, fontSize: 11, color: c.tertiary }}>
                <span style={{ color: reviewerColors[quote.author] || c.secondary }}>
                    {quote.author}
                </span>
                <span style={{ fontFamily: mono }}>{quote.pr}</span>
                {quote.file && (
                    <span style={{ fontFamily: mono }}>{quote.file.split("/").pop()}</span>
                )}
            </div>
        </div>
    );
}

function CommentCard({ comment }: { comment: Comment }) {
    const [expanded, setExpanded] = useState(false);
    const body = comment.body || "";
    const isLong = body.length > 200;

    return (
        <motion.div
            whileHover={{ x: 3 }}
            transition={{ duration: 0.15 }}
            style={{
                padding: "14px 16px",
                borderBottom: `1px solid ${c.border}`,
                cursor: isLong ? "pointer" : "default",
            }}
            onClick={() => isLong && setExpanded(!expanded)}
        >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                <span
                    style={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        background: reviewerColors[comment.author] || c.tertiary,
                        flexShrink: 0,
                    }}
                />
                <span style={{ fontWeight: 600, fontSize: 13, color: c.text }}>
                    {comment.author}
                </span>
                <span style={{ fontSize: 11, color: c.tertiary, fontFamily: mono }}>
                    {comment.repo.split("/")[1]} #{comment.pr_number}
                </span>
                <span
                    style={{
                        fontSize: 11,
                        padding: "1px 8px",
                        borderRadius: 100,
                        background:
                            comment.type === "review_comment"
                                ? "rgba(29,185,84,0.15)"
                                : comment.type === "review"
                                  ? "rgba(245,158,11,0.15)"
                                  : "rgba(92,184,255,0.15)",
                        color:
                            comment.type === "review_comment"
                                ? "#1db954"
                                : comment.type === "review"
                                  ? "#f59e0b"
                                  : "#5cb8ff",
                        fontWeight: 500,
                    }}
                >
                    {comment.type === "review_comment"
                        ? "code"
                        : comment.type === "review"
                          ? comment.state?.toLowerCase() || "review"
                          : "discussion"}
                </span>
                <span style={{ fontSize: 11, color: c.tertiary, marginLeft: "auto" }}>
                    {formatDate(comment.created_at)}
                </span>
            </div>
            {comment.path && (
                <div
                    style={{
                        fontSize: 11,
                        color: c.tertiary,
                        fontFamily: mono,
                        marginBottom: 4,
                        marginLeft: 18,
                    }}
                >
                    {comment.path}
                </div>
            )}
            <div
                style={{
                    fontSize: 13,
                    color: c.secondary,
                    lineHeight: 1.5,
                    marginLeft: 18,
                    whiteSpace: expanded ? "pre-wrap" : undefined,
                    wordBreak: "break-word",
                }}
            >
                {expanded ? body : truncate(body, 200)}
                {isLong && !expanded && (
                    <span style={{ color: c.accent, fontSize: 11, marginLeft: 6 }}>
                        show more
                    </span>
                )}
            </div>
        </motion.div>
    );
}

/* ── main component ─────────────────────────────────────────────── */

type ViewTab = "insights" | "comments";
type FilterTab = "all" | "human" | "bot";
type TypeFilter = "all" | "review_comment" | "issue_comment" | "review";

export default function FeedbackDashboard() {
    const [view, setView] = useState<ViewTab>("insights");
    const [tab, setTab] = useState<FilterTab>("human");
    const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
    const [authorFilter, setAuthorFilter] = useState<string>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [visibleCount, setVisibleCount] = useState(30);
    const [selectedInsight, setSelectedInsight] = useState<string | null>(null);

    const baseComments = useMemo(() => {
        if (tab === "human") return humanComments;
        if (tab === "bot") return botComments;
        return allComments;
    }, [tab]);

    const filteredComments = useMemo(() => {
        let result = baseComments;
        if (typeFilter !== "all") result = result.filter((c) => c.type === typeFilter);
        if (authorFilter !== "all") result = result.filter((c) => c.author === authorFilter);
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            result = result.filter(
                (c) =>
                    c.body?.toLowerCase().includes(q) ||
                    c.pr_title?.toLowerCase().includes(q) ||
                    c.path?.toLowerCase().includes(q)
            );
        }
        return result;
    }, [baseComments, typeFilter, authorFilter, searchQuery]);

    const monthlyData = useMemo(() => getMonthlyData(baseComments), [baseComments]);
    const reviewerStats = useMemo(() => getReviewerStats(humanComments), []);
    const typeBreakdown = useMemo(() => getTypeBreakdown(baseComments), [baseComments]);

    const actionableInsights = insights.filter((i) => i.key !== "positive");
    const positiveInsight = insights.find((i) => i.key === "positive");

    const selectedInsightData = selectedInsight
        ? insights.find((i) => i.key === selectedInsight)
        : null;

    const tabStyle = (active: boolean) => ({
        padding: "6px 16px",
        borderRadius: 100,
        fontSize: 13,
        fontWeight: 500 as const,
        border: "none",
        cursor: "pointer" as const,
        fontFamily: font,
        background: active ? c.accent : "transparent",
        color: active ? "#041f12" : c.secondary,
        transition: "all 0.2s",
    });

    return (
        <div
            style={{
                background: c.bg,
                minHeight: "100vh",
                padding: "48px 24px",
                fontFamily: font,
                color: c.text,
                boxSizing: "border-box",
            }}
        >
            <motion.div
                variants={container}
                initial="hidden"
                animate="show"
                style={{ maxWidth: 960, margin: "0 auto" }}
            >
                {/* ── header ──────────────────────────────────── */}
                <motion.div
                    variants={fadeUp}
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: 32,
                    }}
                >
                    <div>
                        <h1
                            style={{
                                fontSize: 28,
                                fontWeight: 600,
                                margin: 0,
                                letterSpacing: "-0.02em",
                            }}
                        >
                            PR Feedback Analysis
                        </h1>
                        <p style={{ margin: "6px 0 0", fontSize: 14, color: c.secondary }}>
                            {humanComments.length} colleague comments analyzed across 125 PRs ·
                            Apr 2025 – Mar 2026
                        </p>
                    </div>
                    <div
                        style={{
                            display: "flex",
                            gap: 4,
                            background: c.card,
                            border: `0.5px solid ${c.border}`,
                            borderRadius: 100,
                            padding: 3,
                        }}
                    >
                        <button
                            style={tabStyle(view === "insights")}
                            onClick={() => setView("insights")}
                        >
                            Insights
                        </button>
                        <button
                            style={tabStyle(view === "comments")}
                            onClick={() => setView("comments")}
                        >
                            All Comments
                        </button>
                    </div>
                </motion.div>

                {/* ── stat cards ──────────────────────────────── */}
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, 1fr)",
                        gap: 14,
                        marginBottom: 24,
                    }}
                >
                    {[
                        {
                            label: "Human comments",
                            value: humanComments.length.toString(),
                            sub: `+${botComments.length} bot reviews`,
                        },
                        {
                            label: "Reviewers",
                            value: feedbackData.metadata.unique_reviewers.toString(),
                            sub: "active colleagues",
                        },
                        {
                            label: "Themes found",
                            value: actionableInsights.length.toString(),
                            sub: "actionable patterns",
                        },
                        {
                            label: "Codebase rules",
                            value: knowledge.length.toString(),
                            sub: "extracted from reviews",
                        },
                    ].map((m) => (
                        <motion.div
                            key={m.label}
                            variants={fadeUp}
                            whileHover={{ scale: 1.02 }}
                            style={{
                                background: c.card,
                                border: `0.5px solid ${c.border}`,
                                borderRadius: 14,
                                padding: "22px 20px",
                                cursor: "default",
                            }}
                        >
                            <div
                                style={{
                                    fontSize: 12,
                                    fontWeight: 500,
                                    color: c.secondary,
                                    textTransform: "uppercase",
                                    letterSpacing: "0.04em",
                                    marginBottom: 8,
                                }}
                            >
                                {m.label}
                            </div>
                            <div
                                style={{
                                    fontSize: 28,
                                    fontWeight: 600,
                                    letterSpacing: "-0.02em",
                                    lineHeight: 1.1,
                                }}
                            >
                                {m.value}
                            </div>
                            <div style={{ fontSize: 12, color: c.tertiary, marginTop: 6 }}>
                                {m.sub}
                            </div>
                        </motion.div>
                    ))}
                </div>

                {view === "insights" ? (
                    <>
                        {/* ── codebase knowledge rules ─────────────── */}
                        <motion.div
                            variants={fadeUp}
                            style={{
                                background: c.card,
                                border: `0.5px solid ${c.border}`,
                                borderRadius: 14,
                                overflow: "hidden",
                                marginBottom: 24,
                            }}
                        >
                            <div
                                style={{
                                    padding: "18px 20px 12px",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                }}
                            >
                                <span style={{ fontSize: 16 }}>📘</span>
                                <div>
                                    <div style={{ fontSize: 15, fontWeight: 600, color: c.text }}>
                                        Codebase Rules & Conventions
                                    </div>
                                    <div style={{ fontSize: 12, color: c.secondary, marginTop: 2 }}>
                                        Extracted from reviewer feedback — ready for .md files,
                                        Claude Code skills, or AI training
                                    </div>
                                </div>
                            </div>
                            {knowledge.map((rule, i) => (
                                <KnowledgeCard key={i} rule={rule} />
                            ))}
                        </motion.div>

                        {/* ── theme grid ───────────────────────────── */}
                        <motion.div variants={fadeUp} style={{ marginBottom: 24 }}>
                            <div
                                style={{
                                    fontSize: 15,
                                    fontWeight: 600,
                                    color: c.text,
                                    marginBottom: 14,
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 8,
                                }}
                            >
                                <span style={{ fontSize: 16 }}>📊</span>
                                Review Themes
                                <span style={{ fontSize: 12, color: c.secondary, fontWeight: 400 }}>
                                    — what reviewers comment on most
                                </span>
                            </div>
                            {/* positive callout */}
                            {positiveInsight && (
                                <motion.div
                                    whileHover={{ scale: 1.005 }}
                                    style={{
                                        background: `linear-gradient(135deg, ${c.brand}, ${c.card})`,
                                        border: `0.5px solid ${c.border}`,
                                        borderRadius: 14,
                                        padding: "18px 20px",
                                        marginBottom: 14,
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 14,
                                        cursor: "pointer",
                                    }}
                                    onClick={() =>
                                        setSelectedInsight(
                                            selectedInsight === "positive" ? null : "positive"
                                        )
                                    }
                                >
                                    <span style={{ fontSize: 28 }}>{positiveInsight.icon}</span>
                                    <div style={{ flex: 1 }}>
                                        <div
                                            style={{
                                                fontSize: 14,
                                                fontWeight: 600,
                                                color: c.text,
                                            }}
                                        >
                                            {positiveInsight.count} positive comments
                                        </div>
                                        <div style={{ fontSize: 12, color: c.secondary }}>
                                            "GJ", "impressive", "nice", "looks good" — consistent
                                            recognition from{" "}
                                            {positiveInsight.reviewers.map((r) => r.name).join(", ")}
                                        </div>
                                    </div>
                                    <span
                                        style={{
                                            fontFamily: mono,
                                            fontSize: 24,
                                            fontWeight: 600,
                                            color: c.accent,
                                        }}
                                    >
                                        {Math.round(
                                            (positiveInsight.count / humanComments.length) * 100
                                        )}
                                        %
                                    </span>
                                </motion.div>
                            )}
                            {/* actionable themes grid */}
                            <div
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "repeat(3, 1fr)",
                                    gap: 12,
                                }}
                            >
                                {actionableInsights.map((insight) => (
                                    <InsightCard
                                        key={insight.key}
                                        insight={insight}
                                        onSelect={() =>
                                            setSelectedInsight(
                                                selectedInsight === insight.key
                                                    ? null
                                                    : insight.key
                                            )
                                        }
                                    />
                                ))}
                            </div>
                        </motion.div>

                        {/* ── selected insight detail ──────────────── */}
                        {selectedInsightData && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                style={{
                                    background: c.card,
                                    border: `0.5px solid ${c.border}`,
                                    borderRadius: 14,
                                    padding: "20px",
                                    marginBottom: 24,
                                    overflow: "hidden",
                                }}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        marginBottom: 16,
                                    }}
                                >
                                    <div
                                        style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: 8,
                                        }}
                                    >
                                        <span style={{ fontSize: 18 }}>
                                            {selectedInsightData.icon}
                                        </span>
                                        <span
                                            style={{
                                                fontSize: 15,
                                                fontWeight: 600,
                                                color: c.text,
                                            }}
                                        >
                                            {selectedInsightData.label}
                                        </span>
                                        <span style={{ fontSize: 12, color: c.secondary }}>
                                            — {selectedInsightData.count} comments
                                        </span>
                                    </div>
                                    <button
                                        onClick={() => setSelectedInsight(null)}
                                        style={{
                                            background: "none",
                                            border: "none",
                                            color: c.tertiary,
                                            cursor: "pointer",
                                            fontSize: 16,
                                            fontFamily: font,
                                        }}
                                    >
                                        ✕
                                    </button>
                                </div>
                                <div style={{ fontSize: 13, color: c.secondary, marginBottom: 14 }}>
                                    {selectedInsightData.description}
                                </div>
                                <div
                                    style={{
                                        fontSize: 12,
                                        fontWeight: 500,
                                        color: c.tertiary,
                                        textTransform: "uppercase",
                                        letterSpacing: "0.04em",
                                        marginBottom: 10,
                                    }}
                                >
                                    Example feedback
                                </div>
                                {selectedInsightData.quotes.map((q, i) => (
                                    <QuoteBlock key={i} quote={q} />
                                ))}
                            </motion.div>
                        )}

                        {/* ── charts row ──────────────────────────── */}
                        <div
                            style={{
                                display: "grid",
                                gridTemplateColumns: "1.6fr 1fr",
                                gap: 14,
                                marginBottom: 24,
                            }}
                        >
                            <motion.div
                                variants={fadeUp}
                                style={{
                                    background: c.card,
                                    border: `0.5px solid ${c.border}`,
                                    borderRadius: 14,
                                    padding: "22px 20px 14px",
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: 13,
                                        fontWeight: 500,
                                        color: c.secondary,
                                        marginBottom: 16,
                                    }}
                                >
                                    Review activity per month
                                </div>
                                <ResponsiveContainer width="100%" height={180}>
                                    <BarChart
                                        data={monthlyData}
                                        margin={{ top: 0, right: 0, bottom: 0, left: -20 }}
                                    >
                                        <XAxis
                                            dataKey="month"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{
                                                fontSize: 11,
                                                fill: c.tertiary,
                                                fontFamily: font,
                                            }}
                                        />
                                        <YAxis
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{
                                                fontSize: 11,
                                                fill: c.tertiary,
                                                fontFamily: font,
                                            }}
                                            allowDecimals={false}
                                        />
                                        <Tooltip
                                            content={<ChartTooltip />}
                                            cursor={{ fill: "rgba(255,255,255,0.04)" }}
                                        />
                                        <Bar dataKey="count" radius={[4, 4, 0, 0]} fill={c.accent} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </motion.div>

                            <motion.div
                                variants={fadeUp}
                                style={{
                                    background: c.card,
                                    border: `0.5px solid ${c.border}`,
                                    borderRadius: 14,
                                    padding: "22px 20px",
                                    display: "flex",
                                    flexDirection: "column",
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: 13,
                                        fontWeight: 500,
                                        color: c.secondary,
                                        marginBottom: 12,
                                    }}
                                >
                                    Top reviewers
                                </div>
                                <div style={{ flex: 1 }}>
                                    {reviewerStats.slice(0, 5).map((r) => (
                                        <div
                                            key={r.name}
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 10,
                                                marginBottom: 10,
                                                cursor: "pointer",
                                            }}
                                            onClick={() => {
                                                setAuthorFilter(
                                                    authorFilter === r.name ? "all" : r.name
                                                );
                                                setView("comments");
                                            }}
                                        >
                                            <span
                                                style={{
                                                    width: 8,
                                                    height: 8,
                                                    borderRadius: "50%",
                                                    background: r.color,
                                                    flexShrink: 0,
                                                }}
                                            />
                                            <span
                                                style={{
                                                    fontSize: 13,
                                                    color: c.text,
                                                    flex: 1,
                                                }}
                                            >
                                                {r.name}
                                            </span>
                                            <span
                                                style={{
                                                    fontSize: 13,
                                                    fontFamily: mono,
                                                    color: c.secondary,
                                                }}
                                            >
                                                {r.count}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 12,
                                        marginTop: 8,
                                        paddingTop: 12,
                                        borderTop: `1px solid ${c.border}`,
                                    }}
                                >
                                    <PieChart width={56} height={56}>
                                        <Pie
                                            data={typeBreakdown}
                                            cx={25}
                                            cy={25}
                                            innerRadius={14}
                                            outerRadius={25}
                                            dataKey="value"
                                            strokeWidth={0}
                                        >
                                            {typeBreakdown.map((entry, i) => (
                                                <Cell key={i} fill={entry.color} />
                                            ))}
                                        </Pie>
                                    </PieChart>
                                    <div
                                        style={{
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: 3,
                                        }}
                                    >
                                        {typeBreakdown.map((t) => (
                                            <div
                                                key={t.name}
                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    gap: 6,
                                                    fontSize: 11,
                                                    color: c.secondary,
                                                }}
                                            >
                                                <span
                                                    style={{
                                                        width: 6,
                                                        height: 6,
                                                        borderRadius: 2,
                                                        background: t.color,
                                                    }}
                                                />
                                                {t.name} ({t.value})
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </motion.div>
                        </div>

                        {/* ── hotspot files + most discussed PRs ───── */}
                        <div
                            style={{
                                display: "grid",
                                gridTemplateColumns: "1fr 1fr",
                                gap: 14,
                                marginBottom: 24,
                            }}
                        >
                            <motion.div
                                variants={fadeUp}
                                style={{
                                    background: c.card,
                                    border: `0.5px solid ${c.border}`,
                                    borderRadius: 14,
                                    padding: "18px 20px",
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: 13,
                                        fontWeight: 500,
                                        color: c.secondary,
                                        marginBottom: 14,
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 6,
                                    }}
                                >
                                    <span style={{ fontSize: 14 }}>🔥</span>
                                    Hotspot files
                                    <span
                                        style={{
                                            fontSize: 11,
                                            color: c.tertiary,
                                            fontWeight: 400,
                                        }}
                                    >
                                        — most reviewed
                                    </span>
                                </div>
                                {hotspots.slice(0, 10).map((h, i) => (
                                    <div
                                        key={i}
                                        style={{
                                            display: "flex",
                                            alignItems: "baseline",
                                            gap: 8,
                                            marginBottom: 8,
                                            fontSize: 12,
                                        }}
                                    >
                                        <span
                                            style={{
                                                fontFamily: mono,
                                                color: c.accent,
                                                fontWeight: 600,
                                                width: 22,
                                                textAlign: "right",
                                                flexShrink: 0,
                                            }}
                                        >
                                            {h.comments}
                                        </span>
                                        <span
                                            style={{
                                                fontFamily: mono,
                                                color: c.text,
                                                flex: 1,
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                                whiteSpace: "nowrap",
                                            }}
                                            title={h.path}
                                        >
                                            {h.path.split("/").slice(-2).join("/")}
                                        </span>
                                        {h.themes.slice(0, 1).map((t) => (
                                            <span
                                                key={t}
                                                style={{
                                                    fontSize: 10,
                                                    color: c.tertiary,
                                                    background: "rgba(255,255,255,0.05)",
                                                    padding: "1px 6px",
                                                    borderRadius: 100,
                                                    flexShrink: 0,
                                                }}
                                            >
                                                {t}
                                            </span>
                                        ))}
                                    </div>
                                ))}
                            </motion.div>

                            <motion.div
                                variants={fadeUp}
                                style={{
                                    background: c.card,
                                    border: `0.5px solid ${c.border}`,
                                    borderRadius: 14,
                                    padding: "18px 20px",
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: 13,
                                        fontWeight: 500,
                                        color: c.secondary,
                                        marginBottom: 14,
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 6,
                                    }}
                                >
                                    <span style={{ fontSize: 14 }}>💬</span>
                                    Most discussed PRs
                                </div>
                                {topPRs.map((pr, i) => (
                                    <div
                                        key={i}
                                        style={{
                                            display: "flex",
                                            alignItems: "baseline",
                                            gap: 8,
                                            marginBottom: 8,
                                            fontSize: 12,
                                        }}
                                    >
                                        <span
                                            style={{
                                                fontFamily: mono,
                                                color: c.accent,
                                                fontWeight: 600,
                                                width: 22,
                                                textAlign: "right",
                                                flexShrink: 0,
                                            }}
                                        >
                                            {pr.comments}
                                        </span>
                                        <span
                                            style={{
                                                fontFamily: mono,
                                                color: c.secondary,
                                                flexShrink: 0,
                                            }}
                                        >
                                            {pr.ref}
                                        </span>
                                        <span
                                            style={{
                                                color: c.text,
                                                flex: 1,
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            {truncate(pr.title, 40)}
                                        </span>
                                    </div>
                                ))}
                            </motion.div>
                        </div>
                    </>
                ) : (
                    /* ── comments view ────────────────────────── */
                    <motion.div
                        variants={fadeUp}
                        style={{
                            background: c.card,
                            border: `0.5px solid ${c.border}`,
                            borderRadius: 14,
                            overflow: "hidden",
                        }}
                    >
                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 10,
                                padding: "14px 16px",
                                borderBottom: `1px solid ${c.border}`,
                                flexWrap: "wrap",
                            }}
                        >
                            <input
                                type="text"
                                placeholder="Search comments..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setVisibleCount(30);
                                }}
                                style={{
                                    background: "rgba(255,255,255,0.05)",
                                    border: `1px solid ${c.border}`,
                                    borderRadius: 8,
                                    padding: "7px 12px",
                                    fontSize: 13,
                                    color: c.text,
                                    fontFamily: font,
                                    outline: "none",
                                    width: 220,
                                }}
                            />
                            <div
                                style={{
                                    display: "flex",
                                    gap: 4,
                                    background: "rgba(255,255,255,0.03)",
                                    borderRadius: 100,
                                    padding: 2,
                                }}
                            >
                                {(["human", "bot", "all"] as FilterTab[]).map((t) => (
                                    <button
                                        key={t}
                                        style={{
                                            ...tabStyle(tab === t),
                                            padding: "4px 12px",
                                            fontSize: 12,
                                        }}
                                        onClick={() => {
                                            setTab(t);
                                            setVisibleCount(30);
                                        }}
                                    >
                                        {t === "human"
                                            ? `Human (${humanComments.length})`
                                            : t === "bot"
                                              ? `Bot (${botComments.length})`
                                              : `All (${allComments.length})`}
                                    </button>
                                ))}
                            </div>
                            {(
                                [
                                    "all",
                                    "review_comment",
                                    "issue_comment",
                                    "review",
                                ] as TypeFilter[]
                            ).map((t) => (
                                <button
                                    key={t}
                                    onClick={() => {
                                        setTypeFilter(t);
                                        setVisibleCount(30);
                                    }}
                                    style={{
                                        ...tabStyle(typeFilter === t),
                                        padding: "5px 12px",
                                        fontSize: 12,
                                    }}
                                >
                                    {t === "all"
                                        ? "All types"
                                        : t === "review_comment"
                                          ? "Code"
                                          : t === "review"
                                            ? "Reviews"
                                            : "Discussion"}
                                </button>
                            ))}
                            {authorFilter !== "all" && (
                                <button
                                    onClick={() => setAuthorFilter("all")}
                                    style={{
                                        ...tabStyle(false),
                                        padding: "5px 12px",
                                        fontSize: 12,
                                        color: c.accent,
                                        border: `1px solid ${c.accent}`,
                                    }}
                                >
                                    {authorFilter} ✕
                                </button>
                            )}
                            <span
                                style={{ marginLeft: "auto", fontSize: 12, color: c.tertiary }}
                            >
                                {filteredComments.length} comments
                            </span>
                        </div>

                        {filteredComments.slice(0, visibleCount).map((comment) => (
                            <CommentCard
                                key={`${comment.type}-${comment.id}`}
                                comment={comment}
                            />
                        ))}

                        {visibleCount < filteredComments.length && (
                            <div style={{ padding: "16px", textAlign: "center" }}>
                                <button
                                    onClick={() => setVisibleCount((v) => v + 50)}
                                    style={{
                                        background: c.brand,
                                        color: c.text,
                                        border: "none",
                                        borderRadius: 8,
                                        padding: "10px 24px",
                                        fontSize: 13,
                                        fontWeight: 500,
                                        fontFamily: font,
                                        cursor: "pointer",
                                    }}
                                >
                                    Load more ({filteredComments.length - visibleCount} remaining)
                                </button>
                            </div>
                        )}
                    </motion.div>
                )}
            </motion.div>
        </div>
    );
}
