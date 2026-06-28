import { useState, useEffect, useRef } from "react";

// ── Storage keys ──────────────────────────────────────────────────────────────
const PROFILES_KEY = "rizz-lab-profiles-v2";
const THREADS_KEY  = "rizz-lab-threads-v1";

// ── Helpers ───────────────────────────────────────────────────────────────────
const uid      = () => Math.random().toString(36).slice(2, 9);
const fmtDate  = iso => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const truncate = (str, n = 58) => str.length > n ? str.slice(0, n) + "…" : str;

// ── Data ──────────────────────────────────────────────────────────────────────
const VIBES = [
  { value: "shy",   label: "Shy 🥺",   color: "#FF6BB5", bg: "#FFF0F7", desc: "sweet, a lil nervous, endearing" },
  { value: "witty", label: "Witty 🧠", color: "#6B9FFF", bg: "#EEF4FF", desc: "clever, quick, loves a comeback" },
  { value: "bold",  label: "Bold 💅",  color: "#9B59FF", bg: "#F3EEFF", desc: "direct, confident, knows their worth" },
  { value: "soft",  label: "Soft 🌸",  color: "#FF8C69", bg: "#FFF3EE", desc: "warm, gentle, genuinely romantic" },
];
const INTENSITIES = [
  { value: "subtle",   label: "Subtle 🌿",  color: "#3DBEAA" },
  { value: "moderate", label: "Warm ✨",     color: "#F5A623" },
  { value: "flirty",   label: "Flirty 😏",  color: "#FF6BB5" },
  { value: "spicy",    label: "Spicy 🔥",   color: "#FF5252" },
];
const HUMORS = [
  { value: "dry",     label: "Dry 🫠",     color: "#6B9FFF" },
  { value: "playful", label: "Playful 🎉", color: "#F5A623" },
  { value: "cheesy",  label: "Cheesy 🧀",  color: "#FFD93D" },
  { value: "none",    label: "Sincere 💝", color: "#FF6BB5" },
];
const ACCENTS = ["#FF6BB5", "#9B59FF", "#3DBEAA"];
const STARTERS = [
  "How do I flirt with more confidence? 🦋",
  "How do I keep the conversation going with my crush? 💬",
  "They left me on read — what's the move? 👀",
  "How do I show I'm interested without being obvious? 🙈",
  "What are some good openers that don't feel forced? ✨",
];

// ── API ───────────────────────────────────────────────────────────────────────
async function genReplies(profile, crushMsg) {
  const vibe = VIBES.find(v => v.value === profile.vibe);
  const intn = INTENSITIES.find(i => i.value === profile.intensity);
  const hmr  = HUMORS.find(h => h.value === profile.humor);
  const res  = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-6", max_tokens: 1000,
      system: `You are a flirt coach generating reply options for someone with this profile:
- Vibe: ${vibe?.label} — ${vibe?.desc}
- Flirt intensity: ${intn?.label}
- Humor: ${hmr?.label}

Generate exactly 3 response options that feel AUTHENTIC to this person — don't make a shy person sound bold.

Intensity: subtle = just a hint; moderate = warm and interested; flirty = teasing and obvious; spicy = confident/daring (PG-13 max).
Humor: dry = deadpan wit; playful = bouncy banter; cheesy = lean into puns; none = genuine and sincere.
Keep responses short and text-natural (1–3 sentences). No asterisks or stage directions.

Return ONLY valid JSON (no markdown fences, no preamble):
{"responses":[{"label":"2–3 word vibe label","text":"the reply"},{"label":"...","text":"..."},{"label":"...","text":"..."}]}`,
      messages: [{ role: "user", content: `My crush said: "${crushMsg}"` }],
    }),
  });
  const data = await res.json();
  const raw  = data.content.map(b => b.text || "").join("").replace(/```json|```/g, "").trim();
  return JSON.parse(raw).responses;
}

async function chatWithRizzy(profile, messages) {
  const vibe = VIBES.find(v => v.value === profile.vibe);
  const intn = INTENSITIES.find(i => i.value === profile.intensity);
  const hmr  = HUMORS.find(h => h.value === profile.humor);
  const res  = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-6", max_tokens: 1000,
      system: `You are Rizzy — a warm, fun, and supportive flirt coach who feels like a wise bestie. You live inside Rizz Lab, an app that helps shy and nervous people build confidence in flirting and dating.

The person you're talking to has this personality:
- Vibe: ${vibe?.label} — ${vibe?.desc}
- Flirt intensity preference: ${intn?.label}
- Humor style: ${hmr?.label}

Give advice that fits WHO THEY ARE. Don't tell a shy person to just "be bold" — help them be the most confident version of their shy, sweet self. Be warm, encouraging, specific, and real. Keep it conversational and not too long (2–4 short paragraphs max). Use emojis sparingly. Never be preachy. You're their hype person who also genuinely understands human connection.`,
      messages,
    }),
  });
  const data = await res.json();
  return data.content.map(b => b.text || "").join("");
}

// ── Micro components ──────────────────────────────────────────────────────────
const Tag = ({ label, color, bg }) => (
  <span style={{ background: bg || `${color}22`, color, borderRadius: 99, padding: "4px 12px", fontSize: 12, fontWeight: 700, display: "inline-block" }}>
    {label}
  </span>
);

const SLabel = ({ children }) => (
  <div style={{ fontWeight: 800, fontSize: 11, color: "#AAA", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 8 }}>
    {children}
  </div>
);

const PillGroup = ({ options, value, onChange }) => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
    {options.map(opt => {
      const on = value === opt.value;
      return (
        <button key={opt.value} onClick={() => onChange(opt.value)} style={{
          padding: "9px 18px", borderRadius: 99,
          border: on ? `2px solid ${opt.color}` : "2px solid #EBEBEB",
          background: on ? `${opt.color}18` : "white",
          color: on ? opt.color : "#999",
          fontWeight: on ? 800 : 500, fontSize: 14,
          cursor: "pointer", fontFamily: "inherit", transition: "all 0.15s",
        }}>
          {opt.label}
        </button>
      );
    })}
  </div>
);

const Card = ({ children, style = {} }) => (
  <div style={{ background: "white", borderRadius: 22, padding: "20px", boxShadow: "0 2px 16px rgba(0,0,0,0.07)", marginBottom: 12, ...style }}>
    {children}
  </div>
);

const PrimaryBtn = ({ children, onClick, disabled, full = true, style = {} }) => (
  <button onClick={onClick} disabled={disabled} style={{
    background: disabled ? "#E0E0E0" : "linear-gradient(135deg, #FF6BB5 0%, #9B59FF 100%)",
    color: disabled ? "#AAA" : "white", border: "none", borderRadius: 99,
    padding: "14px 28px", fontWeight: 800, fontSize: 15,
    cursor: disabled ? "not-allowed" : "pointer",
    width: full ? "100%" : "auto",
    boxShadow: disabled ? "none" : "0 6px 20px rgba(155,89,255,0.3)",
    fontFamily: "inherit", transition: "all 0.2s", ...style,
  }}>
    {children}
  </button>
);

const BackBtn = ({ onClick }) => (
  <button onClick={onClick} style={{
    background: "rgba(255,255,255,0.22)", border: "none", color: "white",
    borderRadius: 99, padding: "7px 16px", fontSize: 13, fontWeight: 700,
    cursor: "pointer", marginBottom: 14, fontFamily: "inherit",
  }}>
    ← Back
  </button>
);

// ── App ───────────────────────────────────────────────────────────────────────
export default function RizzLab() {
  const [view, setView]     = useState("boot");
  const [tab, setTab]       = useState("reply");
  const [profiles, setProfiles] = useState([]);
  const [threads, setThreads]   = useState({});
  const [editIdx, setEditIdx]   = useState(null);
  const [form, setForm]         = useState({ name: "", vibe: "shy", intensity: "subtle", humor: "playful" });
  const [active, setActive]     = useState(null);
  const [crushMsg, setCrush]    = useState("");
  const [replies, setReplies]   = useState(null);
  const [rLoading, setRL]       = useState(false);
  const [copied, setCopied]     = useState(null);
  const [saved, setSaved]       = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [chatMsgs, setChatMsgs] = useState([]);
  const [chatIn, setChatIn]     = useState("");
  const [chatLoad, setChatLoad] = useState(false);
  const [ready, setReady]       = useState(false);
  const chatRef = useRef(null);

  // ── Boot ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const p = await window.storage.get(PROFILES_KEY);
        if (p) {
          const loaded = JSON.parse(p.value);
          setProfiles(loaded.map(x => x.id ? x : { ...x, id: uid() }));
        }
        const t = await window.storage.get(THREADS_KEY);
        if (t) setThreads(JSON.parse(t.value));
      } catch {}
      setReady(true);
      setView("landing");
    })();
  }, []);

  // ── Chat scroll ───────────────────────────────────────────────────────────
  useEffect(() => {
    chatRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMsgs]);

  // ── Persist ───────────────────────────────────────────────────────────────
  const saveProfiles = async u => { setProfiles(u); try { await window.storage.set(PROFILES_KEY, JSON.stringify(u)); } catch {} };
  const saveThreads  = async u => { setThreads(u);  try { await window.storage.set(THREADS_KEY,  JSON.stringify(u)); } catch {} };

  // ── Profile ops ───────────────────────────────────────────────────────────
  const doSaveProfile = async () => {
    if (!form.name.trim()) return;
    const p = { ...form, name: form.name.trim(), id: editIdx !== null ? profiles[editIdx].id : uid() };
    await saveProfiles(editIdx !== null ? profiles.map((x, i) => i === editIdx ? p : x) : [...profiles, p]);
    setEditIdx(null); setView("home");
  };
  const doDeleteProfile = async i => {
    const pid = profiles[i].id;
    const ut = { ...threads }; delete ut[pid];
    await saveProfiles(profiles.filter((_, idx) => idx !== i));
    await saveThreads(ut);
  };
  const openEdit   = i => { setEditIdx(i); setForm({ ...profiles[i] }); setView("form"); };
  const openCreate = () => { setEditIdx(null); setForm({ name: "", vibe: "shy", intensity: "subtle", humor: "playful" }); setView("form"); };

  // ── Coach ops ─────────────────────────────────────────────────────────────
  const openCoach = profile => {
    setActive(profile); setCrush(""); setReplies(null); setSaved(false);
    setTab("reply"); setChatMsgs([]); setChatIn(""); setExpanded(null);
    setView("coach");
  };
  const generate = async () => {
    if (!crushMsg.trim() || rLoading) return;
    setRL(true); setReplies(null); setSaved(false);
    try { setReplies(await genReplies(active, crushMsg)); } catch (e) { console.error(e); }
    setRL(false);
  };
  const doSaveThread = async () => {
    if (!active || !replies) return;
    const pid = active.id;
    const t = { id: uid(), date: new Date().toISOString(), crushMsg, responses: replies };
    const updated = { ...threads, [pid]: [t, ...(threads[pid] || [])] };
    await saveThreads(updated); setSaved(true); setTimeout(() => setSaved(false), 2500);
  };
  const doDeleteThread = async tid => {
    const pid = active.id;
    await saveThreads({ ...threads, [pid]: (threads[pid] || []).filter(t => t.id !== tid) });
    if (expanded === tid) setExpanded(null);
  };

  // ── Advice chat ───────────────────────────────────────────────────────────
  const sendChat = async text => {
    const msg = (text || chatIn).trim();
    if (!msg || chatLoad) return;
    const userMsg = { role: "user", content: msg };
    const next = [...chatMsgs, userMsg];
    setChatMsgs(next); setChatIn(""); setChatLoad(true);
    try {
      const reply = await chatWithRizzy(active, next);
      setChatMsgs([...next, { role: "assistant", content: reply }]);
    } catch {
      setChatMsgs([...next, { role: "assistant", content: "Oops, something went wrong — try again! 💕" }]);
    }
    setChatLoad(false);
  };

  // ── Shared styles ─────────────────────────────────────────────────────────
  const S = {
    shell: { minHeight: "100vh", background: "linear-gradient(160deg, #FFF0F7 0%, #F2EEFF 45%, #FFF8EC 100%)", fontFamily: "'DM Sans', system-ui, sans-serif", paddingBottom: 60, color: "#1A1A2E" },
    hdr:   { background: "linear-gradient(135deg, #FF6BB5 0%, #9B59FF 100%)", color: "white", boxShadow: "0 8px 32px rgba(155,89,255,0.25)" },
    wrap:  { padding: "20px 16px" },
    inputBase: { width: "100%", border: "2px solid #EBEBEB", borderRadius: 14, padding: "13px 16px", fontSize: 15, fontFamily: "inherit", outline: "none", color: "#1A1A2E", boxSizing: "border-box" },
  };

  // ── Boot splash ───────────────────────────────────────────────────────────
  if (!ready || view === "boot") return (
    <div style={{ ...S.shell, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 60 }}>💘</div>
        <div style={{ fontWeight: 700, color: "#9B59FF", fontSize: 16, marginTop: 12 }}>Loading Rizz Lab…</div>
      </div>
    </div>
  );

  // ── Landing ───────────────────────────────────────────────────────────────
  if (view === "landing") {
    const features = [
      { e: "💌", t: "Profile-coded replies", d: "Paste what they said and get 3 response options that actually sound like you — matched to your personality, vibe, and humor style." },
      { e: "🧠", t: "Advice chat with Rizzy", d: "Ask your built-in flirt coach anything — how to build confidence, what to say next, how to keep it going without being weird about it." },
      { e: "📂", t: "Saved threads", d: "Every suggestion thread you love gets saved per profile. Come back any time — the context is always there." },
    ];
    const steps = [
      { n: "01", t: "Create your profile — pick your vibe, how flirty you want to be, and your humor style." },
      { n: "02", t: "Paste what your crush said (or ask Rizzy for advice on literally anything)." },
      { n: "03", t: "Pick your line, copy it, and send it. ✨" },
    ];
    return (
      <div style={{ ...S.shell, paddingBottom: 0 }}>
        {/* Hero */}
        <div style={{ ...S.hdr, padding: "60px 24px 72px", textAlign: "center", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", top: -50, right: -50, width: 180, height: 180, borderRadius: "50%", background: "rgba(255,255,255,0.09)" }} />
          <div style={{ position: "absolute", bottom: -30, left: -30, width: 130, height: 130, borderRadius: "50%", background: "rgba(255,255,255,0.07)" }} />
          <div style={{ fontSize: 60, marginBottom: 10 }}>💘</div>
          <h1 style={{ fontSize: 46, fontWeight: 900, margin: "0 0 12px", letterSpacing: "-0.03em" }}>Rizz Lab</h1>
          <p style={{ fontSize: 18, opacity: 0.92, margin: "0 0 8px", fontWeight: 500 }}>
            Because your crush deserves a real reply.
          </p>
          <p style={{ fontSize: 14, opacity: 0.75, margin: 0, lineHeight: 1.6 }}>
            AI flirt coaching that actually sounds like <em>you</em>
          </p>
        </div>

        {/* Features */}
        <div style={{ padding: "36px 16px 0" }}>
          <div style={{ fontWeight: 900, fontSize: 22, textAlign: "center", marginBottom: 20 }}>What's inside 🎁</div>
          {features.map((f, i) => (
            <Card key={i} style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
              <div style={{ fontSize: 34, flexShrink: 0, marginTop: 2 }}>{f.e}</div>
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, marginBottom: 5 }}>{f.t}</div>
                <div style={{ color: "#777", fontSize: 14, lineHeight: 1.6 }}>{f.d}</div>
              </div>
            </Card>
          ))}
        </div>

        {/* How it works */}
        <div style={{ padding: "24px 16px 0" }}>
          <div style={{ fontWeight: 900, fontSize: 22, textAlign: "center", marginBottom: 20 }}>How it works ✨</div>
          {steps.map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 14, alignItems: "flex-start", marginBottom: 18 }}>
              <div style={{ width: 44, height: 44, borderRadius: 14, flexShrink: 0, background: "linear-gradient(135deg, #FF6BB5, #9B59FF)", color: "white", fontWeight: 900, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center" }}>
                {s.n}
              </div>
              <div style={{ paddingTop: 10, fontSize: 15, color: "#444", lineHeight: 1.6 }}>{s.t}</div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div style={{ padding: "28px 16px 64px" }}>
          <PrimaryBtn onClick={() => profiles.length > 0 ? setView("home") : openCreate()}>
            {profiles.length > 0 ? "Jump back in →" : "Let's gooo 🚀"}
          </PrimaryBtn>
          {profiles.length > 0 && (
            <button onClick={openCreate} style={{ background: "none", border: "none", color: "#9B59FF", fontWeight: 700, fontSize: 14, cursor: "pointer", width: "100%", marginTop: 12, fontFamily: "inherit", padding: "8px 0" }}>
              + Add a new profile
            </button>
          )}
        </div>
      </div>
    );
  }

  // ── Form ──────────────────────────────────────────────────────────────────
  if (view === "form") {
    return (
      <div style={S.shell}>
        <div style={{ ...S.hdr, padding: "24px 20px 32px" }}>
          <BackBtn onClick={() => setView(profiles.length === 0 ? "landing" : "home")} />
          <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: "-0.02em" }}>
            {editIdx !== null ? "✏️ Edit Profile" : "✨ New Profile"}
          </div>
          <div style={{ fontSize: 14, opacity: 0.85, marginTop: 4 }}>Who's looking for their rizz today?</div>
        </div>
        <div style={S.wrap}>
          <Card>
            <SLabel>Name / nickname</SLabel>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Mia, Jay, bestie 💕" maxLength={40}
              style={{ ...S.inputBase }}
              onFocus={e => e.target.style.borderColor = "#9B59FF"}
              onBlur={e => e.target.style.borderColor = "#EBEBEB"} />
          </Card>
          <Card>
            <SLabel>Personality vibe 💫</SLabel>
            <PillGroup options={VIBES} value={form.vibe} onChange={v => setForm(f => ({ ...f, vibe: v }))} />
            <div style={{ marginTop: 10, fontSize: 13, color: "#AAA", fontStyle: "italic" }}>
              {VIBES.find(v => v.value === form.vibe)?.desc}
            </div>
          </Card>
          <Card>
            <SLabel>Flirt intensity</SLabel>
            <PillGroup options={INTENSITIES} value={form.intensity} onChange={v => setForm(f => ({ ...f, intensity: v }))} />
          </Card>
          <Card>
            <SLabel>Humor style 😂</SLabel>
            <PillGroup options={HUMORS} value={form.humor} onChange={v => setForm(f => ({ ...f, humor: v }))} />
          </Card>
          <PrimaryBtn onClick={doSaveProfile} disabled={!form.name.trim()}>
            {editIdx !== null ? "Save Changes ✨" : "Create Profile 🚀"}
          </PrimaryBtn>
        </div>
      </div>
    );
  }

  // ── Home ──────────────────────────────────────────────────────────────────
  if (view === "home") {
    return (
      <div style={S.shell}>
        <div style={{ ...S.hdr, padding: "24px 20px 32px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: "-0.02em" }}>💘 Rizz Lab</div>
              <div style={{ fontSize: 14, opacity: 0.85, marginTop: 2 }}>Who needs rizz today? 👀</div>
            </div>
            <button onClick={() => setView("landing")} style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "white", borderRadius: 99, padding: "8px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              About ✨
            </button>
          </div>
        </div>
        <div style={S.wrap}>
          {profiles.length === 0 ? (
            <Card style={{ textAlign: "center", padding: "48px 24px" }}>
              <div style={{ fontSize: 64, marginBottom: 16 }}>🫣</div>
              <div style={{ fontWeight: 900, fontSize: 22, marginBottom: 8 }}>No profiles yet!</div>
              <div style={{ color: "#AAA", fontSize: 15, lineHeight: 1.6, marginBottom: 28 }}>
                Create a profile so every suggestion is matched to your actual vibe. ✨
              </div>
              <PrimaryBtn onClick={openCreate}>Create My Profile 🚀</PrimaryBtn>
            </Card>
          ) : (
            <>
              {profiles.map((p, i) => {
                const vibe = VIBES.find(v => v.value === p.vibe);
                const intn = INTENSITIES.find(x => x.value === p.intensity);
                const hmr  = HUMORS.find(x => x.value === p.humor);
                const tc   = (threads[p.id] || []).length;
                return (
                  <Card key={p.id || i}>
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 900, fontSize: 20, marginBottom: 10 }}>{p.name}</div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                          <Tag label={vibe?.label} color={vibe?.color} bg={vibe?.bg} />
                          <Tag label={intn?.label} color={intn?.color} bg={`${intn?.color}18`} />
                          <Tag label={hmr?.label}  color={hmr?.color}  bg={`${hmr?.color}18`} />
                          {tc > 0 && <Tag label={`${tc} saved`} color="#9B59FF" bg="#F3EEFF" />}
                        </div>
                      </div>
                      <button onClick={() => doDeleteProfile(i)} style={{ background: "#FFF0F0", border: "none", color: "#FF5252", borderRadius: 99, padding: "8px 12px", fontSize: 15, cursor: "pointer", flexShrink: 0 }}>
                        🗑️
                      </button>
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                      <button onClick={() => openCoach(p)} style={{ flex: 2, background: "linear-gradient(135deg, #FF6BB5 0%, #9B59FF 100%)", color: "white", border: "none", borderRadius: 99, padding: "13px", fontWeight: 800, fontSize: 15, cursor: "pointer", boxShadow: "0 4px 14px rgba(155,89,255,0.3)", fontFamily: "inherit" }}>
                        Get Rizz 💌
                      </button>
                      <button onClick={() => openEdit(i)} style={{ flex: 1, background: "white", color: "#9B59FF", border: "2px solid #9B59FF", borderRadius: 99, padding: "13px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
                        Edit ✏️
                      </button>
                    </div>
                  </Card>
                );
              })}
              <button onClick={openCreate} style={{ background: "white", color: "#9B59FF", border: "2.5px dashed #C9A8FF", borderRadius: 22, padding: "18px", fontWeight: 700, fontSize: 16, cursor: "pointer", width: "100%", marginTop: 4, fontFamily: "inherit" }}>
                + Add Another Profile
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // ── Coach ─────────────────────────────────────────────────────────────────
  if (view === "coach") {
    const vibe     = VIBES.find(v => v.value === active?.vibe);
    const intn     = INTENSITIES.find(i => i.value === active?.intensity);
    const hmr      = HUMORS.find(h => h.value === active?.humor);
    const myT      = threads[active?.id] || [];
    const TABS     = [
      { id: "reply",   label: "💌 Reply" },
      { id: "advice",  label: "🧠 Advice" },
      { id: "threads", label: `📂 Saved${myT.length > 0 ? ` (${myT.length})` : ""}` },
    ];

    return (
      <div style={{ ...S.shell, paddingBottom: tab === "advice" ? 0 : 60 }}>
        {/* ── Header ── */}
        <div style={{ ...S.hdr, padding: "24px 20px 0" }}>
          <BackBtn onClick={() => setView("home")} />
          <div style={{ fontSize: 26, fontWeight: 900, letterSpacing: "-0.02em", marginBottom: 14 }}>💌 Flirt Coach</div>
          {/* Profile chip */}
          <div style={{ background: "rgba(255,255,255,0.18)", borderRadius: 14, padding: "12px 16px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
            <span style={{ fontWeight: 800, fontSize: 15 }}>{active?.name}</span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <Tag label={vibe?.label} color="white" bg="rgba(255,255,255,0.25)" />
              <Tag label={intn?.label} color="white" bg="rgba(255,255,255,0.25)" />
              <Tag label={hmr?.label}  color="white" bg="rgba(255,255,255,0.25)" />
            </div>
          </div>
          {/* Tab bar */}
          <div style={{ display: "flex", gap: 4, background: "rgba(0,0,0,0.18)", borderRadius: 14, padding: 5 }}>
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                flex: 1, padding: "10px 6px", borderRadius: 10, border: "none",
                fontFamily: "inherit", fontWeight: 700, fontSize: 13, cursor: "pointer", transition: "all 0.2s",
                background: tab === t.id ? "white" : "transparent",
                color: tab === t.id ? "#9B59FF" : "rgba(255,255,255,0.8)",
                boxShadow: tab === t.id ? "0 2px 8px rgba(0,0,0,0.15)" : "none",
              }}>
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* ─────────────────── REPLY TAB ─────────────────── */}
        {tab === "reply" && (
          <div style={S.wrap}>
            <Card>
              <SLabel>What did your crush say? 👀</SLabel>
              <textarea value={crushMsg} onChange={e => setCrush(e.target.value)}
                placeholder="Paste or type their message here…" rows={4}
                style={{ ...S.inputBase, resize: "none", lineHeight: 1.6 }}
                onFocus={e => e.target.style.borderColor = "#FF6BB5"}
                onBlur={e => e.target.style.borderColor = "#EBEBEB"} />
              <PrimaryBtn onClick={generate} disabled={!crushMsg.trim() || rLoading} style={{ marginTop: 12 }}>
                {rLoading ? "Cooking up lines… 🍳" : "Generate Responses ✨"}
              </PrimaryBtn>
            </Card>

            {rLoading && (
              <Card style={{ textAlign: "center", padding: "40px 20px" }}>
                <div style={{ fontSize: 44, marginBottom: 12 }}>💭</div>
                <div style={{ fontWeight: 700, color: "#9B59FF", fontSize: 16 }}>Your flirt coach is thinking…</div>
                <div style={{ color: "#BBB", fontSize: 13, marginTop: 6 }}>Crafting something perfect for {active?.name}</div>
              </Card>
            )}

            {replies && !rLoading && (
              <>
                <div style={{ fontWeight: 900, fontSize: 18, marginBottom: 14, textAlign: "center" }}>Pick your vibe 👇</div>
                {replies.map((r, i) => {
                  const ac = ACCENTS[i % ACCENTS.length];
                  return (
                    <div key={i} style={{ background: "white", borderRadius: 22, border: `2px solid ${ac}`, padding: "20px", marginBottom: 12, boxShadow: `0 4px 20px ${ac}18` }}>
                      <div style={{ fontWeight: 800, fontSize: 11, color: ac, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 }}>{r.label}</div>
                      <div style={{ fontSize: 16, color: "#1A1A2E", lineHeight: 1.6, marginBottom: 16 }}>{r.text}</div>
                      <button onClick={() => { navigator.clipboard.writeText(r.text).catch(()=>{}); setCopied(i); setTimeout(() => setCopied(null), 2000); }} style={{ background: copied === i ? "#22C55E" : ac, color: "white", border: "none", borderRadius: 99, padding: "10px 22px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", transition: "background 0.2s" }}>
                        {copied === i ? "Copied! ✓" : "Copy 📋"}
                      </button>
                    </div>
                  );
                })}
                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                  <button onClick={generate} style={{ flex: 1, background: "white", color: "#9B59FF", border: "2px solid #9B59FF", borderRadius: 99, padding: "13px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
                    Regenerate 🔄
                  </button>
                  <button onClick={doSaveThread} style={{ flex: 1, background: saved ? "#22C55E" : "linear-gradient(135deg, #FF6BB5, #9B59FF)", color: "white", border: "none", borderRadius: 99, padding: "13px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit", transition: "background 0.3s" }}>
                    {saved ? "Saved! 💾✓" : "Save Thread 💾"}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* ─────────────────── ADVICE TAB ─────────────────── */}
        {tab === "advice" && (
          <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 248px)", minHeight: 400 }}>
            {/* Messages */}
            <div style={{ flex: 1, overflowY: "auto", padding: "20px 16px 10px" }}>
              {chatMsgs.length === 0 && (
                <div>
                  <div style={{ textAlign: "center", marginBottom: 28 }}>
                    <div style={{ fontSize: 52, marginBottom: 10 }}>🧠</div>
                    <div style={{ fontWeight: 800, fontSize: 19, marginBottom: 6 }}>Hey, I'm Rizzy!</div>
                    <div style={{ color: "#888", fontSize: 14, lineHeight: 1.7, maxWidth: 280, margin: "0 auto" }}>
                      Your personal flirt coach. Ask me anything about dating, confidence, or what to do next.
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: 12, color: "#CCC", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 10 }}>Try asking…</div>
                  {STARTERS.map((q, i) => (
                    <button key={i} onClick={() => sendChat(q)} style={{ display: "block", width: "100%", textAlign: "left", background: "white", border: "2px solid #F0E0FF", borderRadius: 14, padding: "13px 16px", marginBottom: 10, fontSize: 14, color: "#555", cursor: "pointer", fontFamily: "inherit", lineHeight: 1.4, fontWeight: 500 }}>
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {chatMsgs.map((m, i) => {
                const isU = m.role === "user";
                return (
                  <div key={i} style={{ display: "flex", justifyContent: isU ? "flex-end" : "flex-start", marginBottom: 12, gap: 8, alignItems: "flex-end" }}>
                    {!isU && (
                      <div style={{ width: 32, height: 32, borderRadius: "50%", flexShrink: 0, background: "linear-gradient(135deg, #FF6BB5, #9B59FF)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>
                        💘
                      </div>
                    )}
                    <div style={{
                      maxWidth: "78%",
                      background: isU ? "linear-gradient(135deg, #FF6BB5, #9B59FF)" : "white",
                      color: isU ? "white" : "#1A1A2E",
                      borderRadius: isU ? "20px 20px 4px 20px" : "20px 20px 20px 4px",
                      padding: "12px 16px", fontSize: 15, lineHeight: 1.65,
                      boxShadow: isU ? "0 4px 14px rgba(155,89,255,0.25)" : "0 2px 10px rgba(0,0,0,0.07)",
                      whiteSpace: "pre-wrap",
                    }}>
                      {m.content}
                    </div>
                  </div>
                );
              })}

              {chatLoad && (
                <div style={{ display: "flex", gap: 8, alignItems: "flex-end", marginBottom: 12 }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg, #FF6BB5, #9B59FF)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>💘</div>
                  <div style={{ background: "white", borderRadius: "20px 20px 20px 4px", padding: "14px 18px", boxShadow: "0 2px 10px rgba(0,0,0,0.07)", display: "flex", gap: 5, alignItems: "center" }}>
                    {[0, 1, 2].map(j => (
                      <div key={j} style={{ width: 8, height: 8, borderRadius: "50%", background: "#D0B0FF", animationName: "bounceDot", animationDuration: "1.2s", animationDelay: `${j * 0.2}s`, animationIterationCount: "infinite", animationTimingFunction: "ease-in-out" }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={chatRef} />
            </div>

            {/* Input */}
            <div style={{ padding: "12px 16px 20px", background: "white", borderTop: "1px solid #F0F0F0", display: "flex", gap: 10, alignItems: "flex-end" }}>
              <textarea value={chatIn} onChange={e => setChatIn(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendChat(); } }}
                placeholder="Ask Rizzy anything…" rows={1}
                style={{ ...S.inputBase, resize: "none", lineHeight: 1.5 }}
                onFocus={e => e.target.style.borderColor = "#9B59FF"}
                onBlur={e => e.target.style.borderColor = "#EBEBEB"} />
              <button onClick={() => sendChat()} disabled={!chatIn.trim() || chatLoad} style={{ width: 46, height: 46, borderRadius: 14, flexShrink: 0, border: "none", fontSize: 20, display: "flex", alignItems: "center", justifyContent: "center", cursor: !chatIn.trim() || chatLoad ? "not-allowed" : "pointer", background: !chatIn.trim() || chatLoad ? "#E0E0E0" : "linear-gradient(135deg, #FF6BB5, #9B59FF)", color: "white", boxShadow: !chatIn.trim() || chatLoad ? "none" : "0 4px 12px rgba(155,89,255,0.3)", transition: "all 0.2s" }}>
                ↑
              </button>
            </div>
          </div>
        )}

        {/* ─────────────────── THREADS TAB ─────────────────── */}
        {tab === "threads" && (
          <div style={S.wrap}>
            {myT.length === 0 ? (
              <Card style={{ textAlign: "center", padding: "48px 24px" }}>
                <div style={{ fontSize: 56, marginBottom: 16 }}>📂</div>
                <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 8 }}>No saved threads yet</div>
                <div style={{ color: "#AAA", fontSize: 14, lineHeight: 1.6, marginBottom: 20 }}>
                  Generate replies and tap "Save Thread" to keep a record here.
                </div>
                <button onClick={() => setTab("reply")} style={{ background: "linear-gradient(135deg, #FF6BB5, #9B59FF)", color: "white", border: "none", borderRadius: 99, padding: "12px 28px", fontWeight: 700, fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
                  Generate some replies 💌
                </button>
              </Card>
            ) : (
              <>
                <div style={{ fontWeight: 900, fontSize: 18, marginBottom: 14 }}>
                  {active?.name}'s saved threads 📂
                </div>
                {myT.map(thread => {
                  const isOpen = expanded === thread.id;
                  return (
                    <Card key={thread.id} style={{ padding: "16px 18px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                        <button onClick={() => setExpanded(isOpen ? null : thread.id)} style={{ flex: 1, background: "none", border: "none", textAlign: "left", cursor: "pointer", padding: 0, fontFamily: "inherit" }}>
                          <div style={{ fontSize: 12, color: "#BBB", fontWeight: 600, marginBottom: 5 }}>
                            {fmtDate(thread.date)} · {thread.responses.length} options
                          </div>
                          <div style={{ fontWeight: 700, fontSize: 15, color: "#444", lineHeight: 1.4, marginBottom: 6 }}>
                            "{truncate(thread.crushMsg)}"
                          </div>
                          <div style={{ fontSize: 12, color: "#9B59FF", fontWeight: 700 }}>
                            {isOpen ? "▲ Collapse" : "▼ View responses"}
                          </div>
                        </button>
                        <button onClick={() => doDeleteThread(thread.id)} style={{ background: "#FFF0F0", border: "none", color: "#FF5252", borderRadius: 99, padding: "6px 10px", fontSize: 14, cursor: "pointer", flexShrink: 0 }}>
                          🗑️
                        </button>
                      </div>

                      {isOpen && (
                        <div style={{ marginTop: 16, borderTop: "1px solid #F0F0F0", paddingTop: 16 }}>
                          {thread.responses.map((r, i) => {
                            const ac = ACCENTS[i % ACCENTS.length];
                            const ck = `${thread.id}-${i}`;
                            return (
                              <div key={i} style={{ background: `${ac}0A`, borderLeft: `3px solid ${ac}`, borderRadius: "0 12px 12px 0", padding: "12px 14px", marginBottom: 10 }}>
                                <div style={{ fontWeight: 800, fontSize: 11, color: ac, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>{r.label}</div>
                                <div style={{ fontSize: 14, color: "#333", lineHeight: 1.5, marginBottom: 10 }}>{r.text}</div>
                                <button onClick={() => { navigator.clipboard.writeText(r.text).catch(()=>{}); setCopied(ck); setTimeout(() => setCopied(null), 2000); }} style={{ background: copied === ck ? "#22C55E" : ac, color: "white", border: "none", borderRadius: 99, padding: "7px 16px", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit", transition: "background 0.2s" }}>
                                  {copied === ck ? "Copied! ✓" : "Copy 📋"}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </>
            )}
          </div>
        )}

        <style>{`
          @keyframes bounceDot {
            0%, 60%, 100% { transform: translateY(0); }
            30% { transform: translateY(-7px); }
          }
        `}</style>
      </div>
    );
  }

  return null;
}
