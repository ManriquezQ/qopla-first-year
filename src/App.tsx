import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router";
import YearReviewDashboard from "./components/YearReviewDashboard";
import FeedbackDashboard from "./components/FeedbackDashboard";

const font = "'DM Sans', system-ui, -apple-system, sans-serif";

const c = {
    bg: "#041f12",
    card: "#072e1b",
    border: "rgba(255,255,255,0.08)",
    text: "#e8f0ec",
    secondary: "#7fa893",
    accent: "#1db954",
    brand: "#084625",
};

function Nav() {
    const location = useLocation();
    const linkStyle = (path: string) => ({
        padding: "6px 16px",
        borderRadius: 100,
        fontSize: 13,
        fontWeight: 500 as const,
        textDecoration: "none",
        fontFamily: font,
        background: location.pathname === path ? c.accent : "transparent",
        color: location.pathname === path ? "#041f12" : c.secondary,
        transition: "all 0.2s",
    });

    return (
        <nav
            style={{
                position: "sticky",
                top: 0,
                zIndex: 100,
                background: `${c.bg}ee`,
                backdropFilter: "blur(12px)",
                borderBottom: `1px solid ${c.border}`,
                padding: "10px 24px",
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontFamily: font,
            }}
        >
            <span
                style={{
                    fontWeight: 600,
                    fontSize: 14,
                    color: c.text,
                    marginRight: 16,
                }}
            >
                Qopla
            </span>
            <Link to="/" style={linkStyle("/")}>
                Year in Review
            </Link>
            <Link to="/feedback" style={linkStyle("/feedback")}>
                PR Feedback
            </Link>
        </nav>
    );
}

function App() {
    return (
        <BrowserRouter>
            <Nav />
            <Routes>
                <Route path="/" element={<YearReviewDashboard />} />
                <Route path="/feedback" element={<FeedbackDashboard />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
