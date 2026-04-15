"use client";

import React, { useEffect, useState } from "react";

import { Avatar, Badge, Button } from "@/components/ui";
import MeshCanvas from "@/components/ui/MeshCanvas";
import { useAuthStore } from "@/lib/stores/authStore";
import {
  ArrowRight,
  Brain,
  FileText,
  MessageSquare,
  Shield,
  Users,
  Zap,
} from "lucide-react";
import Link from "next/link";

const features = [
  {
    icon: MessageSquare,
    title: "Discord-style channels",
    description:
      "Real-time chat with your team. Organized by topic, searchable, and always in sync.",
  },
  {
    icon: FileText,
    title: "Notion-style docs",
    description:
      "Rich collaborative documents for specs, notes, and knowledge — right inside your workspace.",
  },
  {
    icon: Brain,
    title: "AI mentor built in",
    description:
      "Groq-powered assistant that knows your project context. Debug, brainstorm, and ship faster.",
  },
];

const teamAvatars = [
  { name: "Aryan Sharma" },
  { name: "Riya Patel" },
  { name: "Priya Singh" },
  { name: "Dev Malhotra" },
];

// ─── Chat messages defined outside component to avoid re-creation ───
const CHAT_MSGS = [
  {
    author: "Aryan S",
    side: "left",
    text: "Just pushed the auth flow — ready for review 🔥",
  },
  {
    author: "Riya P",
    side: "right",
    text: "On it! Also updated the Figma specs for mobile",
  },
  {
    author: "Dev M",
    side: "left",
    text: "API latency is down to 12ms after the Redis change",
  },
  { author: "Riya P", side: "right", text: "Amazing. Lets ship tonight 🚀" },
];

const AI_FULL =
  "Start with caching repeated DB calls. Use Redis for session data and consider HTTP/2 multiplexing for your endpoints. This alone can cut latency by 60%.";

const PILL_LABELS: Record<number, string> = {
  0: "💬  Real-time Chat",
  1: "📋  Kanban Board",
  2: "🧠  AI Mentor",
  3: "🚀  Submit Project",
};

// ─── Memoized sidebar (static — never needs to re-render) ───────────────────
const SharedSidebar = React.memo(function SharedSidebar() {
  return (
    <div
      style={{
        width: 180,
        borderRight: "1px solid var(--border-subtle)",
        backgroundColor: "var(--bg-surface)",
        padding: 14,
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
      }}
    >
      <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)", marginBottom: 2 }}>Team Orion</div>
      <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 16 }}>HackIndia 2025</div>
      <div style={{ fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase" as const, color: "var(--text-muted)", marginBottom: 6 }}>Channels</div>
      {[{ name: "general", active: true }, { name: "design", active: false }, { name: "backend", active: false }].map((ch) => (
        <div key={ch.name} style={{ height: 28, borderRadius: 6, padding: "0 8px", display: "flex", alignItems: "center", gap: 6, fontSize: 12, backgroundColor: ch.active ? "var(--bg-elevated)" : "transparent", color: ch.active ? "var(--text-primary)" : "var(--text-secondary)", marginBottom: 2 }}>
          <span style={{ color: "var(--accent)", fontWeight: 600 }}>#</span>{ch.name}
        </div>
      ))}
      <div style={{ fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase" as const, color: "var(--text-muted)", marginTop: 16, marginBottom: 6 }}>Documents</div>
      {["📄 project-spec", "📄 design-notes"].map((d) => (
        <div key={d} style={{ fontSize: 12, color: "var(--text-secondary)", padding: "4px 8px" }}>{d}</div>
      ))}
    </div>
  );
});

export default function LandingPage() {
  const { isAuthenticated, user, logout } = useAuthStore();

  // Read last visited workspace from localStorage (client-only)
  const [lastWorkspaceId, setLastWorkspaceId] = React.useState<string | null>(null);
  React.useEffect(() => {
    setLastWorkspaceId(localStorage.getItem('lastWorkspaceId'));
  }, []);

  // ── Product tour state ──
  const [activeScreen, setActiveScreen] = useState(0);
  const [visible, setVisible] = useState(true);
  const [msgCount, setMsgCount] = useState(1);
  const [aiText, setAiText] = useState("");

  // Main cycle — recursive setTimeout to prevent timer drift/overlap
  useEffect(() => {
    let tid: ReturnType<typeof setTimeout>;
    function schedule() {
      tid = setTimeout(() => {
        setVisible(false);
        setTimeout(() => {
          setActiveScreen((s) => (s + 1) % 4);
          setMsgCount(1);
          setAiText("");
          setVisible(true);
          schedule(); // reschedule only after swap completes
        }, 500);
      }, 4000);
    }
    schedule();
    return () => clearTimeout(tid);
  }, []);

  // Screen 0: messages appear one by one
  useEffect(() => {
    if (activeScreen !== 0) return;
    if (msgCount >= 4) return;
    const id = setTimeout(() => setMsgCount((c) => c + 1), 700);
    return () => clearTimeout(id);
  }, [activeScreen, msgCount]);

  // Screen 2: AI text streams in
  useEffect(() => {
    if (activeScreen !== 2) return;
    if (aiText.length >= AI_FULL.length) return;
    const id = setTimeout(() => setAiText(AI_FULL.slice(0, aiText.length + 1)), 18);
    return () => clearTimeout(id);
  }, [activeScreen, aiText]);

  // ── Screen sub-components (memoized with explicit props) ──
  const Screen0 = React.memo(function Screen0({ msgCount }: { msgCount: number }) {
    return (
    <div style={{ display: "flex", height: "100%" }}>
      <SharedSidebar />
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          backgroundColor: "var(--bg-base)",
        }}
      >
        <div
          style={{
            height: 40,
            borderBottom: "1px solid var(--border-subtle)",
            padding: "0 16px",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "var(--text-primary)",
            }}
          >
            # general
          </span>
          <span style={{ color: "var(--text-muted)" }}>·</span>
          <span style={{ fontSize: 11, color: "var(--text-muted)" }}>
            3 members
          </span>
        </div>
        <div
          style={{
            flex: 1,
            padding: "12px 16px",
            display: "flex",
            flexDirection: "column",
            gap: 10,
            overflowY: "hidden",
          }}
        >
          {CHAT_MSGS.slice(0, msgCount).map((m, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 8,
                justifyContent: m.side === "right" ? "flex-end" : "flex-start",
                animation: "hh-fadeUp 400ms ease both",
              }}
            >
              {m.side === "left" && (
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    backgroundColor: "var(--accent)",
                    opacity: 0.7,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 10,
                    color: "white",
                    flexShrink: 0,
                  }}
                >
                  {m.author[0]}
                </div>
              )}
              <div>
                <div
                  style={{
                    fontSize: 10,
                    color: "var(--text-muted)",
                    marginBottom: 2,
                    textAlign: m.side === "right" ? "right" : "left",
                  }}
                >
                  {m.author}
                </div>
                <div
                  style={{
                    padding: "8px 12px",
                    borderRadius: 10,
                    maxWidth: "70%",
                    fontSize: 12,
                    lineHeight: 1.5,
                    backgroundColor:
                      m.side === "right"
                        ? "var(--accent)"
                        : "var(--bg-elevated)",
                    color: m.side === "right" ? "white" : "var(--text-primary)",
                  }}
                >
                  {m.text}
                </div>
              </div>
              {m.side === "right" && (
                <div
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    backgroundColor: "var(--accent)",
                    opacity: 0.7,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 10,
                    color: "white",
                    flexShrink: 0,
                  }}
                >
                  {m.author[0]}
                </div>
              )}
            </div>
          ))}
        </div>
        <div
          style={{
            height: 44,
            borderTop: "1px solid var(--border-subtle)",
            padding: "0 16px",
            display: "flex",
            alignItems: "center",
          }}
        >
          <div
            style={{
              flex: 1,
              height: 32,
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 8,
              padding: "0 12px",
              fontSize: 12,
              color: "var(--text-muted)",
              display: "flex",
              alignItems: "center",
            }}
          >
            Message #general…
          </div>
        </div>
      </div>
    </div>
    );
  });

  const Screen1 = React.memo(function Screen1() {
    const columns = [
      {
        name: "To Do",
        count: 2,
        cards: [
          {
            title: "Design landing hero",
            badge: "Design",
            badgeColor: "#6366f1",
            badgeBg: "rgba(99,102,241,0.15)",
            drop: false,
          },
          {
            title: "Set up CI/CD pipeline",
            badge: "Dev",
            badgeColor: "#10b981",
            badgeBg: "rgba(16,185,129,0.15)",
            drop: false,
          },
        ],
      },
      {
        name: "In Progress",
        count: 2,
        cards: [
          {
            title: "Auth flow — JWT + refresh",
            badge: "Dev",
            badgeColor: "#10b981",
            badgeBg: "rgba(16,185,129,0.15)",
            drop: true,
          },
          {
            title: "AI prompt tuning",
            badge: "AI",
            badgeColor: "var(--accent)",
            badgeBg: "rgba(226,201,126,0.15)",
            drop: false,
          },
        ],
      },
      {
        name: "Done",
        count: 1,
        cards: [
          {
            title: "✓ Team onboarding flow",
            badge: "Done",
            badgeColor: "var(--text-muted)",
            badgeBg: "var(--bg-elevated)",
            drop: false,
          },
        ],
      },
    ];
    return (
      <div
        style={{
          backgroundColor: "var(--bg-base)",
          padding: 20,
          display: "flex",
          flexDirection: "column",
          height: "100%",
          boxSizing: "border-box",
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
          <span
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: "var(--text-primary)",
            }}
          >
            Kanban Board
          </span>
          <div style={{ display: "flex" }}>
            {["var(--accent)", "#6366f1", "#10b981"].map((c, i) => (
              <div
                key={i}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  backgroundColor: c,
                  marginLeft: i > 0 ? -6 : 0,
                  border: "2px solid var(--bg-base)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 9,
                  color: "white",
                  fontWeight: 700,
                }}
              >
                {["A", "R", "D"][i]}
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", gap: 12, flex: 1, minHeight: 0 }}>
          {columns.map((col) => (
            <div
              key={col.name}
              style={{
                flex: 1,
                backgroundColor: "var(--bg-surface)",
                borderRadius: 10,
                border: "1px solid var(--border-subtle)",
                padding: 12,
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 8,
                }}
              >
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "var(--text-primary)",
                  }}
                >
                  {col.name}
                </span>
                <span
                  style={{
                    fontSize: 10,
                    backgroundColor: "var(--bg-elevated)",
                    padding: "2px 7px",
                    borderRadius: 99,
                    color: "var(--text-muted)",
                  }}
                >
                  {col.count}
                </span>
              </div>
              {col.cards.map((card, ci) => (
                <div
                  key={ci}
                  style={{
                    backgroundColor:
                      col.name === "Done"
                        ? "var(--bg-surface)"
                        : "var(--bg-elevated)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 8,
                    padding: "10px 12px",
                    opacity: col.name === "Done" ? 0.6 : 1,
                    animation: card.drop
                      ? "hh-cardDrop 500ms 200ms ease both"
                      : undefined,
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 500,
                      color: "var(--text-primary)",
                      marginBottom: 8,
                    }}
                  >
                    {card.title}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{
                        fontSize: 10,
                        padding: "2px 8px",
                        borderRadius: 99,
                        backgroundColor: card.badgeBg,
                        color: card.badgeColor,
                      }}
                    >
                      {card.badge}
                    </span>
                    <div
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        backgroundColor: "var(--accent)",
                        opacity: 0.7,
                        fontSize: 9,
                        color: "white",
                        fontWeight: 700,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      A
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  });

  const Screen2 = React.memo(function Screen2({ aiText }: { aiText: string }) {
    return (
    <div style={{ display: "flex", height: "100%" }}>
      <SharedSidebar />
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          backgroundColor: "var(--bg-base)",
        }}
      >
        <div
          style={{
            height: 40,
            borderBottom: "1px solid var(--border-subtle)",
            padding: "0 16px",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span style={{ fontSize: 16 }}>🧠</span>
          <span
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "var(--text-primary)",
            }}
          >
            AI Mentor
          </span>
          <span
            style={{
              fontSize: 10,
              color: "var(--text-muted)",
              backgroundColor: "var(--bg-elevated)",
              padding: "2px 8px",
              borderRadius: 99,
            }}
          >
            Groq · llama-3
          </span>
        </div>
        <div
          style={{
            flex: 1,
            padding: 16,
            display: "flex",
            flexDirection: "column",
            gap: 12,
            overflowY: "hidden",
          }}
        >
          <div
            style={{
              alignSelf: "flex-end",
              maxWidth: "75%",
              backgroundColor: "var(--accent)",
              color: "white",
              padding: "10px 14px",
              borderRadius: "12px 12px 2px 12px",
              fontSize: 12,
              lineHeight: 1.5,
            }}
          >
            How do I optimise our API response time?
          </div>
          <div
            style={{
              alignSelf: "flex-start",
              maxWidth: "80%",
              display: "flex",
              gap: 8,
              alignItems: "flex-start",
            }}
          >
            <div
              style={{
                width: 24,
                height: 24,
                borderRadius: "50%",
                backgroundColor: "rgba(226,201,126,0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                fontSize: 13,
              }}
            >
              🧠
            </div>
            <div
              style={{
                backgroundColor: "var(--bg-elevated)",
                padding: "10px 14px",
                borderRadius: "2px 12px 12px 12px",
                fontSize: 12,
                lineHeight: 1.6,
                color: "var(--text-primary)",
              }}
            >
              {aiText}
              {aiText.length < AI_FULL.length && (
                <span style={{ marginLeft: 1, color: "var(--accent)", animation: "hh-cursor-blink 1.06s step-start infinite" }}>▋</span>
              )}
              {aiText.length >= AI_FULL.length && (
                <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
                  {["📋 Show code example", "🔗 Redis docs"].map((label) => (
                    <div
                      key={label}
                      style={{
                        fontSize: 11,
                        padding: "4px 10px",
                        borderRadius: 6,
                        backgroundColor: "var(--bg-surface)",
                        border: "1px solid var(--border-subtle)",
                        color: "var(--text-secondary)",
                        cursor: "pointer",
                      }}
                    >
                      {label}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <div
          style={{
            height: 44,
            borderTop: "1px solid var(--border-subtle)",
            padding: "0 16px",
            display: "flex",
            alignItems: "center",
          }}
        >
          <div
            style={{
              flex: 1,
              height: 32,
              backgroundColor: "var(--bg-elevated)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 8,
              padding: "0 12px",
              fontSize: 12,
              color: "var(--text-muted)",
              display: "flex",
              alignItems: "center",
            }}
          >
            Ask your AI mentor…
          </div>
        </div>
      </div>
    </div>
    );
  });

  const Screen3 = React.memo(function Screen3() {
    return (
    <div
      style={{
        backgroundColor: "var(--bg-base)",
        padding: 32,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        height: "100%",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 460,
          backgroundColor: "var(--bg-surface)",
          border: "1px solid var(--border-subtle)",
          borderRadius: 12,
          padding: 24,
          animation: "hh-fadeUp 500ms ease both",
        }}
      >
        <div
          style={{
            fontSize: 16,
            fontWeight: 700,
            color: "var(--text-primary)",
            marginBottom: 4,
          }}
        >
          🚀 Submit Project
        </div>
        <div
          style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 20 }}
        >
          HackIndia 2025 · Team Orion
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {[
            { label: "Project Name", value: "NexaFlow", height: 36 },
            {
              label: "GitHub URL",
              value: "github.com/team-orion/nexaflow",
              height: 36,
            },
            { label: "Live Demo", value: "nexaflow.vercel.app", height: 36 },
          ].map((f) => (
            <div
              key={f.label}
              style={{ display: "flex", flexDirection: "column", gap: 4 }}
            >
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  color: "var(--text-muted)",
                }}
              >
                {f.label}
              </span>
              <div
                style={{
                  backgroundColor: "var(--bg-elevated)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "var(--radius-md)",
                  height: f.height,
                  padding: "0 12px",
                  display: "flex",
                  alignItems: "center",
                  fontSize: 12,
                  color: "var(--text-primary)",
                }}
              >
                {f.value}
              </div>
            </div>
          ))}
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                color: "var(--text-muted)",
              }}
            >
              Description
            </span>
            <div
              style={{
                backgroundColor: "var(--bg-elevated)",
                border: "1px solid var(--border-subtle)",
                borderRadius: "var(--radius-md)",
                height: 68,
                padding: "8px 12px",
                fontSize: 12,
                color: "var(--text-primary)",
                lineHeight: 1.5,
              }}
            >
              NexaFlow is an AI-powered workflow automation tool built for
              hackathon teams. It reduces context-switching by 80%.
            </div>
          </div>
          <button
            style={{
              marginTop: 8,
              width: "100%",
              height: 40,
              backgroundColor: "var(--accent)",
              color: "#0d0d0d",
              border: "none",
              borderRadius: "var(--radius-md)",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
            }}
          >
            Submit Project 🚀
          </button>
          <div
            style={{
              marginTop: 4,
              textAlign: "center",
              fontSize: 11,
              color: "var(--text-muted)",
            }}
          >
            ✓ Draft saved automatically
          </div>
        </div>
      </div>
    </div>
    );
  });


  return (
    <>
      <style>{`
      @keyframes hh-fadeUp  { from { opacity:0; transform:translateY(8px);  } to { opacity:1; transform:translateY(0);   } }
      @keyframes hh-blink   { 0%,100% { opacity:1; } 50% { opacity:0; } }
      @keyframes hh-slideIn { from { opacity:0; transform:translateX(-6px); } to { opacity:1; transform:translateX(0);   } }
      @keyframes hh-cardDrop{ from { opacity:0; transform:translateY(-10px);} to { opacity:1; transform:translateY(0);   } }
      @keyframes hh-pillPop { from { opacity:0; transform:translateY(-4px) scale(0.95); } to { opacity:1; transform:translateY(0) scale(1); } }
      @keyframes hh-cursor-blink { 0%,100%{opacity:1} 50%{opacity:0} }
    `}</style>
      <div
        style={{
          backgroundColor: "var(--bg-base)",
          color: "var(--text-primary)",
          minHeight: "100vh",
        }}
      >
        {/* ═══ Navbar ═══ */}
        <nav
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            zIndex: 50,
            height: 72,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 32px",
            backgroundColor: "var(--bg-base)",
            borderBottom: "1px solid var(--border-subtle)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
            <Link
              href="/"
              style={{
                fontSize: 18,
                fontWeight: 700,
                color: "var(--text-primary)",
                textDecoration: "none",
                letterSpacing: "-0.02em",
              }}
            >
              HackersHeaven
            </Link>
            <div style={{ display: "flex", gap: 24 }}>
              <a
                href="#features"
                style={{
                  fontSize: 14,
                  color: "var(--text-secondary)",
                  textDecoration: "none",
                  transition: "color 150ms",
                }}
              >
                Features
              </a>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {isAuthenticated ? (
              <>
                {lastWorkspaceId ? (
                  <Link
                    href={`/workspace/${lastWorkspaceId}`}
                    style={{ textDecoration: "none" }}
                  >
                    <Button variant="secondary" size="sm">
                      Go to Workspace
                    </Button>
                  </Link>
                ) : (
                  <Link href="/home" style={{ textDecoration: "none" }}>
                    <Button variant="secondary" size="sm">
                      Dashboard
                    </Button>
                  </Link>
                )}
                <Button variant="ghost" size="sm" onClick={() => logout()}>
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Link href="/mentor/login" style={{ textDecoration: "none" }}>
                  <Button variant="ghost" size="sm">
                    Mentor login
                  </Button>
                </Link>
                <Link href="/login" style={{ textDecoration: "none" }}>
                  <Button variant="secondary" size="sm">
                    Log in
                  </Button>
                </Link>
                <Link href="/login" style={{ textDecoration: "none" }}>
                  <Button variant="primary" size="sm">
                    Get started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </nav>

        <main>
          {/* ═══ Hero Section ═══ */}
          <section
            style={{
              position: "relative",
              paddingTop: 160,
              paddingBottom: 80,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              overflow: "hidden",
            }}
          >
            <MeshCanvas />

            <div
              style={{
                position: "relative",
                zIndex: 1,
                maxWidth: 720,
                padding: "0 24px",
              }}
            >
              <Badge variant="gold" style={{ marginBottom: 24 }}>
                <Zap size={12} style={{ marginRight: 4 }} /> HackIndia 2025
                ready
              </Badge>

              <h1
                style={{
                  fontSize: 36,
                  fontWeight: 700,
                  letterSpacing: "-0.03em",
                  lineHeight: 1.2,
                  color: "var(--text-primary)",
                  marginBottom: 16,
                }}
              >
                One workspace for your
                <br />
                entire hackathon team
              </h1>

              <p
                style={{
                  fontSize: 16,
                  lineHeight: 1.6,
                  color: "var(--text-secondary)",
                  maxWidth: 480,
                  margin: "0 auto 32px",
                }}
              >
                Chat, docs, kanban, and an AI mentor — everything you need to
                ship your project in 48 hours.
              </p>

              <div
                style={{
                  display: "flex",
                  gap: 12,
                  justifyContent: "center",
                  marginBottom: 40,
                }}
              >
                <Button
                  variant="primary"
                  size="lg"
                  onClick={() => {
                    if (isAuthenticated) {
                      const lastId =
                        typeof window !== "undefined"
                          ? localStorage.getItem("lastWorkspaceId")
                          : null;
                      window.location.href = lastId
                        ? `/workspace/${lastId}`
                        : "/home";
                    } else {
                      window.location.href = "/login";
                    }
                  }}
                >
                  Start building <ArrowRight size={16} />
                </Button>
                <a href="#features" style={{ textDecoration: "none" }}>
                  <Button variant="secondary" size="lg">
                    See features
                  </Button>
                </a>
              </div>

              {/* Social proof */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex" }}>
                  {teamAvatars.map((a, i) => (
                    <div
                      key={a.name}
                      style={{
                        marginLeft: i > 0 ? -8 : 0,
                        position: "relative",
                        zIndex: teamAvatars.length - i,
                      }}
                    >
                      <Avatar name={a.name} size="sm" />
                    </div>
                  ))}
                </div>
                <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                  2,500+ builders shipped with HackersHeaven
                </span>
              </div>
            </div>

            {/* ═══ Product Frame ═══ */}
            <div
              style={{
                position: "relative",
                zIndex: 1,
                marginTop: 64,
                width: "100%",
                maxWidth: 960,
                padding: "0 24px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              {/* Feature label pill */}
              <div
                key={activeScreen}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 14px",
                  borderRadius: 99,
                  backgroundColor: "var(--bg-elevated)",
                  border: "1px solid var(--border-subtle)",
                  fontSize: 12,
                  fontWeight: 500,
                  color: "var(--text-secondary)",
                  marginBottom: 16,
                  animation: "hh-pillPop 400ms ease both",
                }}
              >
                {PILL_LABELS[activeScreen]}
              </div>
              <div
                style={{
                  width: "100%",
                  backgroundColor: "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "var(--radius-xl)",
                  overflow: "hidden",
                  padding: 1,
                }}
              >
                {/* Title bar */}
                <div
                  style={{
                    height: 36,
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "0 14px",
                    borderBottom: "1px solid var(--border-subtle)",
                  }}
                >
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      backgroundColor: "var(--danger)",
                    }}
                  />
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      backgroundColor: "var(--warning)",
                    }}
                  />
                  <div
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      backgroundColor: "var(--success)",
                    }}
                  />
                  <div
                    style={{
                      flex: 1,
                      display: "flex",
                      justifyContent: "center",
                    }}
                  >
                    <div
                      style={{
                        fontSize: 11,
                        color: "var(--text-muted)",
                        backgroundColor: "var(--bg-elevated)",
                        padding: "2px 12px",
                        borderRadius: 6,
                        border: "1px solid var(--border-subtle)",
                      }}
                    >
                      hackersheaven.app/workspace
                    </div>
                  </div>
                </div>

                {/* Screen container */}
                <div
                  style={{
                    position: "relative",
                    height: 440,
                    overflow: "hidden",
                  }}
                >
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        opacity: activeScreen === 0 && visible ? 1 : 0,
                        transition: "opacity 500ms ease",
                      }}
                    >
                      <Screen0 msgCount={msgCount} />
                    </div>

                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        opacity: activeScreen === 1 && visible ? 1 : 0,
                        transition: "opacity 500ms ease",
                      }}
                    >
                      <Screen1 />
                    </div>

                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        opacity: activeScreen === 2 && visible ? 1 : 0,
                        transition: "opacity 500ms ease",
                      }}
                    >
                      <Screen2 aiText={aiText} />
                    </div>

                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        opacity: activeScreen === 3 && visible ? 1 : 0,
                        transition: "opacity 500ms ease",
                      }}
                    >
                      <Screen3 />
                    </div>
                </div>
              </div>

              {/* Pill-style indicator dots */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: 8,
                  marginTop: 20,
                }}
              >
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    style={{
                      width: activeScreen === i ? 20 : 8,
                      height: 8,
                      borderRadius: 99,
                      backgroundColor:
                        activeScreen === i
                          ? "var(--accent)"
                          : "var(--border-subtle)",
                      transition: "all 400ms ease",
                      opacity: activeScreen === i ? 1 : 0.5,
                    }}
                  />
                ))}
              </div>
            </div>
          </section>

          {/* ═══ Features ═══ */}
          <section
            id="features"
            style={{
              maxWidth: 960,
              margin: "0 auto",
              padding: "80px 24px",
            }}
          >
            <div style={{ textAlign: "center", marginBottom: 48 }}>
              <h2
                style={{
                  fontSize: 20,
                  fontWeight: 600,
                  letterSpacing: "-0.02em",
                  color: "var(--text-primary)",
                  marginBottom: 8,
                }}
              >
                Everything your team needs
              </h2>
              <p
                style={{
                  fontSize: 14,
                  color: "var(--text-secondary)",
                  maxWidth: 400,
                  margin: "0 auto",
                }}
              >
                No more switching between five apps. Ship from one place.
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 16,
              }}
            >
              {features.map((f) => (
                <div
                  key={f.title}
                  style={{
                    backgroundColor: "var(--bg-surface)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "var(--radius-lg)",
                    padding: 24,
                    transition: "border-color 150ms ease",
                  }}
                >
                  <f.icon
                    size={20}
                    style={{ color: "var(--accent)", marginBottom: 16 }}
                  />
                  <h3
                    style={{
                      fontSize: 14,
                      fontWeight: 500,
                      color: "var(--text-primary)",
                      marginBottom: 8,
                    }}
                  >
                    {f.title}
                  </h3>
                  <p
                    style={{
                      fontSize: 14,
                      lineHeight: 1.6,
                      color: "var(--text-secondary)",
                    }}
                  >
                    {f.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* ═══ Stats ═══ */}
          <section
            style={{
              maxWidth: 960,
              margin: "0 auto",
              padding: "0 24px 80px",
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 16,
            }}
          >
            {[
              { icon: Users, stat: "2,500+", label: "Builders" },
              { icon: Zap, stat: "15ms", label: "Sync latency" },
              { icon: Shield, stat: "99.9%", label: "Uptime" },
            ].map((s) => (
              <div
                key={s.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  padding: 20,
                  backgroundColor: "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "var(--radius-lg)",
                }}
              >
                <s.icon
                  size={20}
                  style={{ color: "var(--accent)", flexShrink: 0 }}
                />
                <div>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 600,
                      color: "var(--text-primary)",
                    }}
                  >
                    {s.stat}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                    {s.label}
                  </div>
                </div>
              </div>
            ))}
          </section>
        </main>

        {/* ═══ Footer ═══ */}
        <footer
          style={{
            padding: "24px 32px",
            borderTop: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: "var(--text-primary)",
            }}
          >
            HackersHeaven
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Link
              href="/mentor/login"
              style={{
                fontSize: 12,
                color: "var(--text-muted)",
                textDecoration: "none",
              }}
            >
              Mentor login
            </Link>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Built for builders.
            </span>
          </div>
        </footer>
      </div>
    </>
  );
}
