import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, FileText, ImagePlus, LoaderCircle, Save, Trash2, UserRound } from "lucide-react";
import { useAuthSession } from "@/lib/auth-client";
import "./portal.css";

type Project = { business_name: string; website_description: string; target_audience: string; pages_needed: string; style_references: string; required_features: string; contact_email: string; updated_at: string };
type ProjectFile = { id: number; file_name: string; content_type: string; created_at: string };
const emptyProject: Project = { business_name: "", website_description: "", target_audience: "", pages_needed: "", style_references: "", required_features: "", contact_email: "", updated_at: "" };

export default function Portal() {
  const { data: session, isPending } = useAuthSession();
  const navigate = useNavigate();
  const [project, setProject] = useState(emptyProject);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const loadProject = useCallback(async () => {
    const response = await fetch("/api/portal/project");
    if (!response.ok) throw new Error("We couldn’t load your project details.");
    const result = await response.json();
    setProject({ ...emptyProject, ...result.project });
    setFiles(result.files ?? []);
  }, []);

  useEffect(() => {
    if (!isPending && !session?.user) navigate("/auth/sign-in", { replace: true });
  }, [isPending, session, navigate]);

  useEffect(() => {
    if (!session?.user) return;
    loadProject().catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load your project."))
      .finally(() => setLoading(false));
  }, [session, loadProject]);

  async function saveProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    const body = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const response = await fetch("/api/portal/project", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.statusMessage ?? result.message ?? "Couldn’t save your project details.");
      setProject(result.project);
      setNotice("Your project brief is saved.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Couldn’t save your project details.");
    } finally { setSaving(false); }
  }

  async function uploadFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!chosen.length) return;
    setError(""); setNotice("");
    for (const file of chosen) {
      if (file.size > 5 * 1024 * 1024) { setError(`${file.name} is over the 5 MB limit.`); continue; }
      try {
        const data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result).split(",")[1]);
          reader.onerror = () => reject(new Error(`Couldn’t read ${file.name}.`));
          reader.readAsDataURL(file);
        });
        const response = await fetch("/api/portal/files", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: file.name, type: file.type, data }) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.statusMessage ?? result.message ?? `Couldn’t upload ${file.name}.`);
        setFiles((current) => [result.file, ...current]);
      } catch (reason) { setError(reason instanceof Error ? reason.message : `Couldn’t upload ${file.name}.`); }
    }
  }

  async function removeFile(id: number) {
    const response = await fetch(`/api/portal/files/${id}`, { method: "DELETE" });
    if (!response.ok) { setError("Couldn’t remove that file."); return; }
    setFiles((current) => current.filter((file) => file.id !== id));
  }

  if (isPending || loading) return <div className="customer-portal-loading"><LoaderCircle className="portal-loader" /><span>Preparing your project space…</span></div>;
  if (!session?.user) return null;

  return <main className="customer-portal">
    <header className="customer-portal-top"><Link to="/" className="portal-home-link"><ArrowLeft size={16} /> Back to New School</Link><span className="portal-secure"><UserRound size={15} /> Private customer workspace</span></header>
    <section className="portal-welcome"><div><span className="portal-eyebrow">YOUR PROJECT SPACE</span><h1>Let’s get your<br/><em>ideas in motion.</em></h1><p>Hi {session.user.name.split(" ")[0]}, share the details and inspiration we need to bring your website to life.</p></div><div className="portal-welcome-photo"><img src="https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=85" alt="A close-up of a technology circuit board" /></div></section>
    <form onSubmit={saveProject} className="project-form">
      <section className="portal-section"><div className="portal-section-heading"><span className="portal-step">01</span><div><h2>Tell us about your business</h2><p>A few essentials to help us get the foundations right.</p></div></div><div className="portal-fields portal-two-col">
        <label>Business or project name<input name="businessName" required maxLength={120} value={project.business_name} onChange={e=>setProject({...project,business_name:e.target.value})} placeholder="e.g. The Good Gather"/></label>
        <label>Best email to reach you<input type="email" name="contactEmail" maxLength={254} value={project.contact_email} onChange={e=>setProject({...project,contact_email:e.target.value})} placeholder={session.user.email}/></label>
        <label className="portal-wide">What does your business do?<textarea name="websiteDescription" required maxLength={5000} rows={4} value={project.website_description} onChange={e=>setProject({...project,website_description:e.target.value})} placeholder="Tell us what you offer, what makes you different, and what visitors should know."/></label>
        <label className="portal-wide">Who are your ideal customers?<textarea name="targetAudience" maxLength={1500} rows={3} value={project.target_audience} onChange={e=>setProject({...project,target_audience:e.target.value})} placeholder="Describe the people you want to reach."/></label>
      </div></section>
      <section className="portal-section"><div className="portal-section-heading"><span className="portal-step">02</span><div><h2>Shape your website</h2><p>What should your online home include and feel like?</p></div></div><div className="portal-fields portal-two-col">
        <label>Pages or sections<textarea name="pagesNeeded" maxLength={1500} rows={3} value={project.pages_needed} onChange={e=>setProject({...project,pages_needed:e.target.value})} placeholder="Home, About, Services, Contact…"/></label>
        <label>Look, feel & inspiration<textarea name="styleReferences" maxLength={2000} rows={3} value={project.style_references} onChange={e=>setProject({...project,style_references:e.target.value})} placeholder="Colours, styles, or websites you love."/></label>
        <label className="portal-wide">Features or forms you need<textarea name="requiredFeatures" maxLength={3000} rows={3} value={project.required_features} onChange={e=>setProject({...project,required_features:e.target.value})} placeholder="Contact form, booking request, newsletter signup, quote form… What should each form ask?"/></label>
      </div></section>
      <section className="portal-section"><div className="portal-section-heading"><span className="portal-step">03</span><div><h2>Share your photos & files</h2><p>Upload logos, product photos, team pictures, or documents. JPG, PNG, WebP, GIF, and PDF · up to 5 MB each.</p></div></div>
        <label className="portal-upload"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf" multiple onChange={uploadFiles}/><span className="portal-upload-icon"><ImagePlus size={21}/></span><strong>Choose files to upload</strong><span>or tap here to browse your device</span></label>
        {files.length > 0 && <div className="portal-files">{files.map(file=><div className="portal-file" key={file.id}>{file.content_type.startsWith("image/")?<img src={`/api/portal/files/${file.id}`} alt=""/>:<span className="portal-file-pdf"><FileText size={20}/></span>}<a href={`/api/portal/files/${file.id}`} target="_blank" rel="noreferrer" className="portal-file-name">{file.file_name}</a><button type="button" aria-label={`Remove ${file.file_name}`} onClick={()=>removeFile(file.id)}><Trash2 size={16}/></button></div>)}</div>}
      </section>
      {error && <p className="portal-message portal-error" role="alert">{error}</p>}{notice && <p className="portal-message portal-success" role="status"><Check size={17}/>{notice}</p>}
      <div className="portal-save-row"><span>Your information is private and only visible to you and our team.</span><button className="portal-save" disabled={saving}><Save size={17}/>{saving?"Saving…":"Save project details"}</button></div>
    </form>
  </main>;
}
