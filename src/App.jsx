import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Scale, LayoutDashboard, FileUp, BrainCircuit, Languages, AudioLines,
  Bot, CalendarDays, ShieldCheck, History, UserRound, Settings, LogOut,
  Bell, Globe, Menu, X, FileText, Users, CheckCircle2, CloudUpload,
  FileSearch, Play, Download, MessageCircle, Search, Clock3, ChevronRight,
  Trash2, LoaderCircle, Sparkles, Volume2, Copy, AlertTriangle
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import * as pdfjsLib from "pdfjs-dist";
import Tesseract from "tesseract.js";

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url
).toString();

const navItems = [
  ["Dashboard", LayoutDashboard], ["Upload Document", FileUp], ["AI Simplifier", BrainCircuit],
  ["Translation", Languages], ["Audio & QR", AudioLines], ["Legal Assistant", Bot],
  ["Bail Tracker", CalendarDays], ["Legal Aid", ShieldCheck], ["History", History],
  ["Profile", UserRound], ["Settings", Settings]
];
const languages = ["English", "বাংলা", "हिन्दी"];
const languageMap = { English: "English", "বাংলা": "Bengali", "हिन्दी": "Hindi" };

function App() {
  const [page, setPage] = useState("Dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [language, setLanguage] = useState("English");
  const [file, setFile] = useState(null);
  const [documentText, setDocumentText] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem("nyaya-history") || "[]"); } catch { return []; }
  });
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [hearingDate, setHearingDate] = useState("");
  const [bailNote, setBailNote] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => localStorage.setItem("nyaya-history", JSON.stringify(history)), [history]);
  const docReady = Boolean(documentText.trim());

  const chooseFile = async (selected) => {
    if (!selected) return;
    setFile(selected); setSummary(""); setAnswer(""); setStatus("Reading document…"); setBusy(true);
    try {
      let text = "";
      if (selected.type === "application/pdf" || selected.name.toLowerCase().endsWith(".pdf")) {
        const buffer = await selected.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
        for (let i = 1; i <= pdf.numPages; i++) {
          const pageData = await pdf.getPage(i);
          const content = await pageData.getTextContent();
          text += `\n[Page ${i}]\n` + content.items.map(x => x.str).join(" ");
        }
        if (!text.replace(/\[Page \d+\]/g, "").trim()) {
          setStatus("This PDF appears to be scanned. Please upload page images for OCR, or use a searchable PDF.");
        }
      } else if (selected.type.startsWith("image/")) {
        setStatus("Running OCR on image. This may take a moment…");
        const result = await Tesseract.recognize(selected, "eng");
        text = result.data.text;
      } else {
        throw new Error("Please upload a PDF, JPG or PNG file.");
      }
      setDocumentText(text.trim());
      if (text.trim()) setStatus("Document text extracted. You can now simplify it.");
      else setStatus("No readable text found. Try a clearer scan or image.");
    } catch (e) {
      setStatus(e.message || "Could not read this file.");
      setDocumentText("");
    } finally { setBusy(false); }
  };

  const simplify = async () => {
    if (!docReady) { setStatus("Upload a readable document first."); setPage("Upload Document"); return; }
    setBusy(true); setStatus("Sending text securely to your local AI backend…");
    try {
      const response = await fetch("/api/simplify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: documentText, language: languageMap[language], mode: "simple explanation" })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "AI request failed.");
      setSummary(data.result); setStatus("Simplification completed.");
      setHistory(old => [{ name: file?.name || "Legal document", date: new Date().toLocaleString(), language, summary: data.result.slice(0, 180) }, ...old].slice(0, 20));
      setPage("AI Simplifier");
    } catch (e) { setStatus(e.message); }
    finally { setBusy(false); }
  };

  const ask = async (e) => {
    e.preventDefault();
    if (!question.trim() || !docReady) { setAnswer("Upload a document and enter a question first."); return; }
    setChatBusy(true); setAnswer("");
    try {
      const response = await fetch("/api/ask", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, documentText, language: languageMap[language] })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Question failed.");
      setAnswer(data.answer);
    } catch (e) { setAnswer(e.message); }
    finally { setChatBusy(false); }
  };

  const speak = () => {
    if (!summary) { setStatus("Simplify a document first to create audio."); return; }
    if (!("speechSynthesis" in window)) { setStatus("Speech playback is not supported in this browser."); return; }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(summary);
    utterance.lang = language === "বাংলা" ? "bn-IN" : language === "हिन्दी" ? "hi-IN" : "en-IN";
    window.speechSynthesis.speak(utterance);
  };
  const downloadText = () => {
    if (!summary) return;
    const blob = new Blob([summary], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "nyaya-ai-explanation.txt"; a.click(); URL.revokeObjectURL(url);
  };
  const copy = async (value) => { try { await navigator.clipboard.writeText(value); setStatus("Copied to clipboard."); } catch { setStatus("Copy is unavailable in this browser."); } };

  const pageTitle = page;
  const renderPage = () => {
    if (page === "Dashboard") return <Dashboard setPage={setPage} history={history} language={language} />;
    if (page === "Upload Document") return <section className="panel">
      <SectionTitle icon={FileUp} title="Upload legal document" subtitle="Upload a PDF or an image of a legal document to extract its text." />
      <div className="dropzone" onClick={() => fileRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); chooseFile(e.dataTransfer.files?.[0]); }}>
        <CloudUpload size={48} /><h3>Choose a document or drag it here</h3><p>Supported formats: PDF, JPG, PNG</p><button className="primary">Browse files</button>
        <input ref={fileRef} hidden type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/*" onChange={e => chooseFile(e.target.files?.[0])} />
      </div>
      {file && <div className="file-row"><FileText/><div><b>{file.name}</b><small>{(file.size / 1024).toFixed(1)} KB</small></div><button className="icon-btn" onClick={() => {setFile(null);setDocumentText("");setSummary("");}}><Trash2/></button></div>}
      <Status>{busy ? <LoaderCircle className="spin" size={16}/> : <AlertTriangle size={16}/>} {status || "Your document stays in this browser until you send its extracted text to the AI backend."}</Status>
      {docReady && <><label className="field-label">Extracted text preview</label><textarea className="text-area" rows="10" value={documentText} onChange={e => setDocumentText(e.target.value)} /><button className="primary" onClick={simplify} disabled={busy}><Sparkles size={17}/> Simplify document</button></>}
    </section>;
    if (page === "AI Simplifier") return <section className="panel">
      <SectionTitle icon={BrainCircuit} title="AI legal simplifier" subtitle="Convert complex legal language into easier-to-understand information." />
      {!docReady && <Empty text="Upload a legal document first to begin simplification." action="Upload Document" onClick={() => setPage("Upload Document")}/>}
      {docReady && <><div className="info-strip"><FileText/> {file?.name || "Selected document"} <span className="pill">Text extracted</span></div><button className="primary" onClick={simplify} disabled={busy}>{busy ? <LoaderCircle className="spin"/> : <Sparkles/>} Generate simple explanation</button></>}
      {summary && <div className="result-box"><div className="result-head"><b>Document explanation</b><div><button className="icon-btn" title="Copy" onClick={() => copy(summary)}><Copy/></button><button className="icon-btn" title="Download" onClick={downloadText}><Download/></button></div></div><pre>{summary}</pre><p className="disclaimer">This is an AI-generated explanation, not legal advice. Ask a qualified lawyer to verify important information.</p></div>}
      {status && <Status>{status}</Status>}
    </section>;
    if (page === "Translation") return <section className="panel"><SectionTitle icon={Languages} title="Language support" subtitle="Choose your preferred language for AI-generated explanations."/><div className="language-grid">{languages.map(l => <button key={l} className={`language-card ${language===l?"selected":""}`} onClick={() => setLanguage(l)}><Globe/><b>{l}</b><small>{language===l?"Selected":"Select language"}</small></button>)}</div><Status>Translation is generated in the selected language when you run AI simplification. Review legal terms with a qualified person.</Status></section>;
    if (page === "Audio & QR") return <section className="panel"><SectionTitle icon={AudioLines} title="Audio & QR" subtitle="Listen to the current simplified explanation."/><div className="audio-layout"><div><div className="audio-icon"><Volume2 size={38}/></div><h3>Listen to explanation</h3><p className="muted">Uses your browser's speech engine. Voice availability depends on your device.</p><button className="primary" onClick={speak}><Play size={17}/> Play audio</button><button className="secondary" onClick={downloadText}><Download size={17}/> Download text</button></div><div className="qr-card"><QRCodeSVG value={summary || "NYAYA AI: No explanation generated yet. Return to the app and simplify a document."} size={150} bgColor="#ffffff" fgColor="#071329" level="M"/><small>QR opens encoded text, not a hosted audio file.</small></div></div>{!summary && <Status>Simplify a document first. QR currently encodes the explanation text; public audio hosting is not configured.</Status>}</section>;
    if (page === "Legal Assistant") return <section className="panel"><SectionTitle icon={Bot} title="Document legal assistant" subtitle="Ask questions grounded in the uploaded document."/><div className="chat-intro"><Bot/><div><b>NYAYA AI Assistant</b><small>{docReady?"Using your uploaded document as context":"Upload a document to enable document-based answers."}</small></div></div><form className="ask-form" onSubmit={ask}><input value={question} onChange={e=>setQuestion(e.target.value)} placeholder="Ask about a date, condition or section…" /><button className="primary" disabled={chatBusy}>{chatBusy?<LoaderCircle className="spin"/>:<ChevronRight/>}</button></form>{answer && <div className="result-box"><b>Answer</b><pre>{answer}</pre></div>}<p className="disclaimer">The assistant may make mistakes. It does not replace a lawyer or legal aid provider.</p></section>;
    if (page === "Bail Tracker") return <section className="panel"><SectionTitle icon={CalendarDays} title="Bail & hearing tracker" subtitle="Keep a local reminder list for important dates. This is not connected to a court system."/><label className="field-label">Hearing / next important date</label><input className="control" type="date" value={hearingDate} onChange={e=>setHearingDate(e.target.value)}/><label className="field-label">Reminder note</label><textarea className="text-area" rows="3" placeholder="Example: Ask lawyer about next hearing…" value={bailNote} onChange={e=>setBailNote(e.target.value)}/><div className="result-box"><b>Saved reminder (this browser only)</b><p>{hearingDate || "No date selected"}</p><p>{bailNote || "No note added"}</p></div></section>;
    if (page === "Legal Aid") return <section className="panel"><SectionTitle icon={ShieldCheck} title="Legal aid information" subtitle="Official legal aid services in India."/><div className="aid-card"><b>National Legal Services Authority (NALSA)</b><p>Provides information about free legal services and legal aid institutions.</p><a href="https://nalsa.gov.in/" target="_blank" rel="noreferrer">Visit official NALSA website <ChevronRight size={15}/></a></div><div className="aid-card"><b>Legal Services Authority helpline</b><p>Call 15100 to seek information about legal aid services. Verify current availability and eligibility with the authority.</p></div><p className="disclaimer">NYAYA AI does not submit legal aid applications or contact authorities on your behalf.</p></section>;
    if (page === "History") return <section className="panel"><SectionTitle icon={History} title="Document history" subtitle="Recent AI analysis saved in this browser."/>{history.length ? history.map((h,i)=><div className="history-row" key={i}><FileText/><div><b>{h.name}</b><small>{h.date} · {h.language}</small><p>{h.summary}…</p></div></div>) : <Empty text="No analysis history yet." action="Upload Document" onClick={()=>setPage("Upload Document")}/>}</section>;
    if (page === "Profile" || page === "Settings") return <section className="panel"><SectionTitle icon={page==="Profile"?UserRound:Settings} title={page} subtitle="Basic local demo settings."/><p className="muted">This starter version does not include user accounts or cloud profiles. Connect Supabase Auth and a database before using it with real users or confidential documents.</p><label className="field-label">Preferred language</label><select className="control" value={language} onChange={e=>setLanguage(e.target.value)}>{languages.map(l=><option key={l}>{l}</option>)}</select></section>;
    return <Dashboard setPage={setPage} history={history} language={language}/>;
  };

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen?"open":""}`}>
      <div className="brand"><div className="brand-mark"><Scale size={38}/></div><h1>NYAYA <span>AI</span></h1><p>Justice for All, in Your Language</p></div>
      <button className="mobile-close" onClick={()=>setMobileOpen(false)}><X/></button>
      <nav>{navItems.map(([name,Icon])=><button key={name} className={`nav-item ${page===name?"active":""}`} onClick={()=>{setPage(name);setMobileOpen(false);}}><Icon size={19}/><span>{name}</span></button>)}</nav>
      <div className="sidebar-note"><Scale/><span>Empowering undertrial prisoners with legal clarity</span></div>
      <div className="sidebar-bottom"><span className="online-dot"/> Demo workspace</div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu" onClick={()=>setMobileOpen(true)}><Menu/></button><div className="language-select"><Globe size={17}/><select value={language} onChange={e=>setLanguage(e.target.value)}>{languages.map(l=><option key={l}>{l}</option>)}</select></div><div className="user-area"><button className="icon-btn"><Bell/></button><div className="avatar">N</div><span>Guest User</span></div></header>
      <div className="content-wrap"><div className="page-heading"><div><p className="eyebrow">NYAYA AI WORKSPACE</p><h2>{pageTitle}</h2></div><span className="secure-label"><ShieldCheck size={15}/> Privacy-first demo</span></div>{renderPage()}</div>
      <footer>© 2026 NYAYA AI <span>Justice through technology · Information support, not legal advice</span></footer>
    </main>
  </div>;
}

function SectionTitle({icon:Icon,title,subtitle}) { return <div className="section-title"><div className="section-icon"><Icon/></div><div><h3>{title}</h3><p>{subtitle}</p></div></div>; }
function Status({children}) { return <div className="status-line">{children}</div>; }
function Empty({text,action,onClick}) { return <div className="empty-state"><FileSearch/><p>{text}</p><button className="secondary" onClick={onClick}>{action}</button></div>; }

function Dashboard({setPage,history,language}) {
  const actions = [
    ["Upload Legal Document","Upload Document",CloudUpload],["Simplify & Summarize","AI Simplifier",FileText],
    ["Translate (EN / BN / HI)","Translation",Languages],["Listen Audio (With QR)","Audio & QR",Play],
    ["Ask Legal Assistant","Legal Assistant",Bot],["Track Hearing Dates","Bail Tracker",CalendarDays]
  ];
  return <>
    <section className="hero">
      <div className="hero-copy"><div className="hero-tag"><span className="online-dot"/> ACCESS TO JUSTICE, MADE CLEAR</div><h1>NYAYA <span>AI</span></h1><h2>Cross-Lingual Legal Document Simplifier for Undertrial Prisoners</h2><p>Understand <i>•</i> Simplify <i>•</i> Access <i>•</i> Empower</p></div>
      <div className="hero-art"><div className="justice-orb"><Scale size={94}/></div><div className="court-building">⚖</div><small>Know your rights<br/>in your language</small></div>
    </section>
    <div className="stats-grid"><Stat icon={FileText} label="Documents processed" value={history.length.toString()} note="This browser"/><Stat icon={Users} label="Workspace users" value="1" note="Demo mode"/><Stat icon={Globe} label="Languages" value="3" note="English · বাংলা · हिन्दी"/><Stat icon={CheckCircle2} label="Processing" value="Ready" note="Local demo"/></div>
    <div className="dashboard-grid">
      <section className="panel quick-panel"><div className="panel-heading"><h3><Sparkles/> Quick actions</h3></div><div className="quick-grid">{actions.map(([label,target,Icon])=><button className="quick-action" key={target} onClick={()=>setPage(target)}><Icon/><b>{label}</b></button>)}</div></section>
      <section className="panel activity-panel"><div className="panel-heading"><h3>Your recent activity</h3><button className="text-link" onClick={()=>setPage("History")}>View all <ChevronRight size={15}/></button></div>{history.length ? history.slice(0,3).map((h,i)=><div className="activity-row" key={i}><div className="activity-icon"><FileText/></div><div><b>{h.name}</b><small>{h.date}</small></div></div>) : <div className="empty-mini">Your analysed documents will appear here.</div>}</section>
    </div>
    <div className="bottom-cards"><InfoCard icon={Scale} title="Legal aid information" text="Find official legal aid services and resources." button="Explore legal aid" click={()=>setPage("Legal Aid")}/><InfoCard icon={MessageCircle} title="Need help?" text="Ask questions about your uploaded legal document." button="Start chat" click={()=>setPage("Legal Assistant")}/><InfoCard icon={Globe} title="Multilingual support" text={`Current language: ${language}`} button="Choose language" click={()=>setPage("Translation")}/></div>
  </>;
}
function Stat({icon:Icon,label,value,note}) { return <div className="stat-card"><div className="stat-icon"><Icon/></div><div><small>{label}</small><strong>{value}</strong><em>{note}</em></div></div>; }
function InfoCard({icon:Icon,title,text,button,click}) { return <div className="info-card"><Icon/><div><b>{title}</b><p>{text}</p><button className="small-primary" onClick={click}>{button} <ChevronRight size={14}/></button></div></div>; }

export default App;
