import { useEffect, useState } from "react";
import { motion, type Variants } from "motion/react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    Cell,
} from "recharts";

/* ── hardcoded data ─────────────────────────────────────────────── */

const metrics = [
    { label: "PRs merged", value: "111", sub: "+6 open now" },
    { label: "Lines added", value: "+44k", sub: "Net +35,868" },
    { label: "Files changed", value: "675", sub: "Across 5 repos" },
    { label: "Median merge time", value: "6.3d", sub: "Avg 11.5 days" },
];

const monthlyData = [
    { month: "Apr", prs: 6, half: 1 },
    { month: "May", prs: 4, half: 1 },
    { month: "Jun", prs: 1, half: 1 },
    { month: "Jul", prs: 7, half: 1 },
    { month: "Aug", prs: 3, half: 1 },
    { month: "Sep", prs: 7, half: 1 },
    { month: "Oct", prs: 15, half: 2 },
    { month: "Nov", prs: 11, half: 2 },
    { month: "Dec", prs: 22, half: 2 },
    { month: "Jan", prs: 20, half: 2 },
    { month: "Feb", prs: 16, half: 2 },
    { month: "Mar", prs: 5, half: 2 },
];

const repos = [
    { name: "fronty", prs: 96, lines: 40235, color: "#1db954" },
    { name: "mothership", prs: 17, lines: 3726, color: "#34d399" },
    { name: "qLoyaltyService", prs: 2, lines: 427, color: "#f59e0b" },
    { name: "NativeOrderdisplay", prs: 1, lines: 2, color: "#f97316" },
    { name: "qReport", prs: 1, lines: 17, color: "#94a3b8" },
];

const topPRs = [
    {
        lines: "+6,586",
        ref: "fronty #4845",
        tag: "KYC",
        tagColor: "#5cb8ff",
        title: "KYC userview submission — full user-facing flow",
    },
    {
        lines: "+6,561",
        ref: "fronty #5251",
        tag: "KYC",
        tagColor: "#5cb8ff",
        title: "KYC userview submission — iteration / refinement",
    },
    {
        lines: "+3,504",
        ref: "fronty #4928",
        tag: "KYC",
        tagColor: "#5cb8ff",
        title: "KYC admin view — full admin-facing interface",
    },
    {
        lines: "+2,471",
        ref: "fronty #5055",
        tag: "UX",
        tagColor: "#f59e0b",
        title: "KYC popup — inform users about verification flow",
    },
    {
        lines: "+2,104",
        ref: "fronty #5644",
        tag: "OnlineV2",
        tagColor: "#34d399",
        title: "OnlineSelectionItem and OnlineBundleCategory components",
    },
    {
        lines: "+1,925",
        ref: "mothership #1309",
        tag: "KYC",
        tagColor: "#5cb8ff",
        title: "KYC submission approval — backend flow",
    },
    {
        lines: "+1,660",
        ref: "fronty #5417",
        tag: "Tooling",
        tagColor: "#a78bfa",
        title: "Add rspack as default build system (dev)",
    },
    {
        lines: "+1,221",
        ref: "fronty #5647",
        tag: "Loyalty",
        tagColor: "#f59e0b",
        title: "Redesign Loyalty Deal section UI",
    },
    {
        lines: "+1,028",
        ref: "fronty #5583",
        tag: "Loyalty",
        tagColor: "#f59e0b",
        title: "Loyalty dashboard deal statistics components",
    },
    {
        lines: "+789",
        ref: "fronty #5634",
        tag: "KYC",
        tagColor: "#5cb8ff",
        title: "KYC notifications with urgency levels",
    },
];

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

/* ── motion variants ────────────────────────────────────────────── */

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

const badgePop: Variants = {
    hidden: { scale: 0.8, opacity: 0 },
    show: {
        scale: 1,
        opacity: 1,
        transition: { type: "spring", stiffness: 400, damping: 20 },
    },
};

/* ── custom tooltip ─────────────────────────────────────────────── */

interface TooltipPayloadItem {
    value: number;
}

function CustomTooltip({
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
            <span style={{ color: c.secondary }}>PRs in {label}</span>
        </div>
    );
}

/* ── repo bar component ─────────────────────────────────────────── */

function RepoBar({
    name,
    prs,
    lines,
    color,
    maxPrs,
    delay,
}: {
    name: string;
    prs: number;
    lines: number;
    color: string;
    maxPrs: number;
    delay: number;
}) {
    const [width, setWidth] = useState(0);
    const pct = (prs / maxPrs) * 100;

    useEffect(() => {
        const t = setTimeout(() => setWidth(pct), 100 + delay * 120);
        return () => clearTimeout(t);
    }, [pct, delay]);

    return (
        <div style={{ marginBottom: 14 }}>
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    marginBottom: 5,
                }}
            >
                <span
                    style={{
                        fontFamily: mono,
                        fontSize: 13,
                        color: c.text,
                        fontWeight: 500,
                    }}
                >
                    {name}
                </span>
                <span style={{ fontSize: 12, color: c.secondary }}>
                    {prs} PRs · {lines.toLocaleString()} lines
                </span>
            </div>
            <div
                style={{
                    height: 8,
                    background: "rgba(255,255,255,0.06)",
                    borderRadius: 4,
                    overflow: "hidden",
                }}
            >
                <div
                    style={{
                        height: "100%",
                        width: `${width}%`,
                        background: color,
                        borderRadius: 4,
                        transition: "width 0.7s cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                />
            </div>
        </div>
    );
}

/* ── main component ─────────────────────────────────────────────── */

export default function YearReviewDashboard() {
    const maxPrs = Math.max(...repos.map((r) => r.prs));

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
                            Year in review
                        </h1>
                        <p
                            style={{
                                margin: "6px 0 0",
                                fontSize: 14,
                                color: c.secondary,
                                fontWeight: 400,
                            }}
                        >
                            Carlos Manriquez · Qopla · Apr 2025 – Mar 2026
                        </p>
                    </div>
                    <motion.span
                        variants={badgePop}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            background: c.brand,
                            color: "#e8f0ec",
                            fontSize: 13,
                            fontWeight: 600,
                            padding: "6px 16px",
                            borderRadius: 100,
                            letterSpacing: "0.01em",
                            whiteSpace: "nowrap",
                            marginTop: 4,
                        }}
                    >
                        1 year ✦
                    </motion.span>
                </motion.div>

                {/* ── metric cards ────────────────────────────── */}
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(4, 1fr)",
                        gap: 14,
                        marginBottom: 24,
                    }}
                >
                    {metrics.map((m) => (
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
                            <div
                                style={{
                                    fontSize: 12,
                                    color: c.tertiary,
                                    marginTop: 6,
                                }}
                            >
                                {m.sub}
                            </div>
                        </motion.div>
                    ))}
                </div>

                {/* ── chart + repos row ───────────────────────── */}
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "1.6fr 1fr",
                        gap: 14,
                        marginBottom: 24,
                    }}
                >
                    {/* bar chart */}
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
                            Monthly PRs
                        </div>
                        <ResponsiveContainer width="100%" height={200}>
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
                                    content={<CustomTooltip />}
                                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                                />
                                <Bar dataKey="prs" radius={[4, 4, 0, 0]}>
                                    {monthlyData.map((entry, i) => (
                                        <Cell
                                            key={i}
                                            fill={
                                                entry.half === 1
                                                    ? c.accentMuted
                                                    : c.accent
                                            }
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                        <div
                            style={{
                                display: "flex",
                                gap: 18,
                                marginTop: 8,
                                fontSize: 11,
                                color: c.tertiary,
                            }}
                        >
                            <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                                <span
                                    style={{
                                        width: 10,
                                        height: 10,
                                        borderRadius: 3,
                                        background: c.accentMuted,
                                        display: "inline-block",
                                    }}
                                />
                                H1 (Apr–Sep)
                            </span>
                            <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                                <span
                                    style={{
                                        width: 10,
                                        height: 10,
                                        borderRadius: 3,
                                        background: c.accent,
                                        display: "inline-block",
                                    }}
                                />
                                H2 (Oct–Mar)
                            </span>
                        </div>
                    </motion.div>

                    {/* repo breakdown */}
                    <motion.div
                        variants={fadeUp}
                        style={{
                            background: c.card,
                            border: `0.5px solid ${c.border}`,
                            borderRadius: 14,
                            padding: "22px 20px",
                        }}
                    >
                        <div
                            style={{
                                fontSize: 13,
                                fontWeight: 500,
                                color: c.secondary,
                                marginBottom: 18,
                            }}
                        >
                            Repo breakdown
                        </div>
                        {repos.map((r, i) => (
                            <RepoBar
                                key={r.name}
                                name={r.name}
                                prs={r.prs}
                                lines={r.lines}
                                color={r.color}
                                maxPrs={maxPrs}
                                delay={i}
                            />
                        ))}
                    </motion.div>
                </div>

                {/* ── top 5 PRs ───────────────────────────────── */}
                <motion.div
                    variants={fadeUp}
                    style={{
                        background: c.card,
                        border: `0.5px solid ${c.border}`,
                        borderRadius: 14,
                        padding: "22px 24px",
                    }}
                >
                    <div
                        style={{
                            fontSize: 13,
                            fontWeight: 500,
                            color: c.secondary,
                            marginBottom: 14,
                        }}
                    >
                        Top 10 PRs by code changes
                    </div>
                    {topPRs.map((pr, i) => (
                        <motion.div
                            key={i}
                            whileHover={{ x: 4 }}
                            transition={{ duration: 0.2 }}
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 14,
                                padding: "12px 0",
                                borderTop:
                                    i > 0 ? `1px solid rgba(255,255,255,0.06)` : "none",
                                cursor: "default",
                            }}
                        >
                            {/* rank */}
                            <span
                                style={{
                                    fontFamily: mono,
                                    fontSize: 13,
                                    color: c.tertiary,
                                    width: 18,
                                    flexShrink: 0,
                                    textAlign: "right",
                                }}
                            >
                                {i + 1}
                            </span>

                            {/* lines */}
                            <span
                                style={{
                                    fontFamily: mono,
                                    fontSize: 14,
                                    fontWeight: 600,
                                    color: c.text,
                                    width: 90,
                                    flexShrink: 0,
                                }}
                            >
                                {pr.lines}
                            </span>

                            {/* ref */}
                            <span
                                style={{
                                    fontFamily: mono,
                                    fontSize: 12,
                                    color: c.secondary,
                                    width: 110,
                                    flexShrink: 0,
                                }}
                            >
                                {pr.ref}
                            </span>

                            {/* tag */}
                            <span
                                style={{
                                    fontSize: 11,
                                    fontWeight: 600,
                                    color: pr.tagColor,
                                    background: `${pr.tagColor}14`,
                                    padding: "2px 10px",
                                    borderRadius: 100,
                                    flexShrink: 0,
                                }}
                            >
                                {pr.tag}
                            </span>

                            {/* title */}
                            <span
                                style={{
                                    fontSize: 13,
                                    color: c.text,
                                    fontWeight: 400,
                                    flex: 1,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {pr.title}
                            </span>
                        </motion.div>
                    ))}
                </motion.div>
            </motion.div>
        </div>
    );
}
