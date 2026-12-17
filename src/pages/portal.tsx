import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, FilePlus, FileText, ImagePlus, Layout, List, LoaderCircle, Save, Trash2, User, UserRound } from "lucide-react";
import { useAuthSession } from "@/lib/auth-client";
import "./portal.css";

type Project = { business_name: string; website_description: string; target_audience: string; pages_needed: string; style_references: string; required_features: string; contact_email: string; phone_number?: string; updated_at: string };
type ProjectFile = { id: number; file_name: string; content_type: string; created_at: string };
type ProjectRequest = { request_number: string; business_name: string; contact_email: string; status: string; submitted_at: string; due_at: string; notification_sent: boolean };
type Page = { title: string; sections: { title: string }[] };
type PortalProjectResult = { project: Project | null; files: ProjectFile[]; packageName?: string; pageLimit?: number };

const emptyProject: Project = { business_name: "", website_description: "", target_audience: "", pages_needed: "", style_references: "", required_features: "", contact_email: "", phone_number: "", updated_at: "" };

type MenuItem = { id: string; label: string; icon: React.ElementType };

const MENU_ITEMS: MenuItem[] = [
  { id: "dashboard", label: "Dashboard", icon: Layout },
  { id: "new-site-form", label: "New Site Form", icon: FilePlus },
  { id: "modifications", label: "Request Modifications", icon: FilePlus },
  { id: "requests", label: "My Requests", icon: List },
];

export default function Portal() {
  const { data: session, isPending } = useAuthSession();
  const navigate = useNavigate();
  const [project, setProject] = useState(emptyProject);
  const [pages, setPages] = useState<Page[]>([]);
  const [pageLimit, setPageLimit] = useState(1);
  const [packageName, setPackageName] = useState<string | undefined>(undefined);
  const [files, setFiles] = useState<ProjectFile[]>([]);
  const [requests, setRequests] = useState<ProjectRequest[]>([]);
  const [activeMenu, setActiveMenu] = useState<MenuItem["id"]>("new-site-form");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [modificationRequest, setModificationRequest] = useState("");
  const [modifications, setModifications] = useState("");
  const [modificationSaving, setModificationSaving] = useState(false);
  const [editingRequestNumber, setEditingRequestNumber] = useState<string | null>(null);

  const loadProject = useCallback(async () => {
    const [projectResponse, requestResponse] = await Promise.all([fetch("/api/portal/project"), fetch("/api/portal/requests")]);
    const [projectResult, requestResult] = await Promise.all([projectResponse.json().catch(() => ({}) as PortalProjectResult), requestResponse.json().catch(() => ({}))]);
    if (!projectResponse.ok) throw new Error(typeof projectResult.statusMessage === "string" ? `Project details: ${projectResult.statusMessage} (HTTP ${projectResponse.status})` : `Project details could not be loaded (HTTP ${projectResponse.status}).`);
    if (!requestResponse.ok) throw new Error(typeof requestResult.statusMessage === "string" ? `Request tracker: ${requestResult.statusMessage} (HTTP ${requestResponse.status})` : `Request tracker could not be loaded (HTTP ${requestResponse.status}).`);
    setProject({ ...emptyProject, ...projectResult.project });
    setFiles(projectResult.files ?? []);
    setRequests(requestResult.requests ?? []);
    if (requestResult.requests?.length) setActiveMenu("requests");
    setPackageName(projectResult.packageName);
    setPageLimit(projectResult.pageLimit ?? 1);

    let initialPages: Page[] = [];
    try {
      const parsed = JSON.parse(projectResult.project?.pages_needed || "[]");
      if (Array.isArray(parsed)) initialPages = parsed;
    } catch {
      if (projectResult.project?.pages_needed) {
        initialPages = [{ title: projectResult.project.pages_needed, sections: [] }];
      }
    }
    while (initialPages.length < pageLimit) {
      initialPages.push({ title: "", sections: [] });
    }
    setPages(initialPages.slice(0, pageLimit));
  }, []);

  useEffect(() => {
    if (!isPending && !session?.user) navigate("/portal/sign-in", { replace: true });
  }, [isPending, session, navigate]);

  useEffect(() => {
    if (!session?.user) return;
    loadProject().catch((reason) => setError(reason instanceof Error ? reason.message : "Unable to load your project."))
      .finally(() => setLoading(false));
  }, [session, loadProject]);

  function updatePageTitle(index: number, value: string) {
    setPages(current => {
      const next = [...current];
      next[index] = { ...next[index], title: value };
      return next;
    });
  }

  function updateSectionTitle(pageIndex: number, sectionIndex: number, value: string) {
    setPages(current => {
      const next = [...current];
      next[pageIndex] = { ...next[pageIndex], sections: [...next[pageIndex].sections] };
      next[pageIndex].sections[sectionIndex] = { ...next[pageIndex].sections[sectionIndex], title: value };
      return next;
    });
  }

  function addSection(pageIndex: number) {
    setPages(current => {
      if (!current[pageIndex]) return current;
      const next = [...current];
      next[pageIndex] = { ...next[pageIndex], sections: [...next[pageIndex].sections, { title: "" }] };
      return next;
    });
  }

  function removeSection(pageIndex: number, sectionIndex: number) {
    setPages(current => {
      const next = [...current];
      next[pageIndex] = { ...next[pageIndex], sections: next[pageIndex].sections.filter((_, i) => i !== sectionIndex) };
      return next;
    });
  }

  async function saveProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    const body = {
      businessName: project.business_name,
      websiteDescription: project.website_description,
      targetAudience: project.target_audience,
      pagesNeeded: JSON.stringify(pages),
      styleReferences: project.style_references,
      requiredFeatures: project.required_features,
      contactEmail: project.contact_email,
      phoneNumber: project.phone_number ?? "",
    };
    try {
      if (editingRequestNumber) {
        const response = await fetch(`/api/portal/requests/${encodeURIComponent(editingRequestNumber)}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const result = await response.json();
        if (!response.ok) throw new Error(result.statusMessage ?? result.message ?? "Couldn’t update your request.");
        setEditingRequestNumber(null);
        setActiveMenu("requests");
        setNotice(`Request ${editingRequestNumber} updated. Our team has been notified of the changes.`);
        return;
      }
      const saveResponse = await fetch("/api/portal/project", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const saveResult = await saveResponse.json();
      if (!saveResponse.ok) throw new Error(saveResult.statusMessage ?? saveResult.message ?? "Couldn’t save your project details.");
      setProject(saveResult.project);
      const requestResponse = await fetch("/api/portal/requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, accountEmail: session?.user.email }) });
      const requestResult = await requestResponse.json();
      if (!requestResponse.ok) throw new Error(requestResult.statusMessage ?? requestResult.message ?? "Your brief was saved, but we couldn’t create the request.");
      setRequests(current => [requestResult.request, ...current]);
      setActiveMenu("requests");
      setNotice(`Request ${requestResult.request.request_number} submitted. We’ll be in touch within 7 working days.${requestResult.request.notification_sent ? " Email notification sent." : " Email notification could not be confirmed; your request is still recorded."}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Couldn’t submit your project request.");
    } finally { setSaving(false); }
  }

  async function submitModifications(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setModificationSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/portal/requests/modifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestNumber: modificationRequest, modifications }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.statusMessage ?? result.message ?? "Couldn’t submit your modification request.");
      setRequests(current => [result.request, ...current]);
      setModifications("");
      setModificationRequest("");
      setActiveMenu("requests");
      setNotice(`Modification request ${result.request.request_number} submitted. We’ll be in touch within 7 working days.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Couldn’t submit your modification request.");
    } finally {
      setModificationSaving(false);
    }
  }

  async function openRequestForEdit(requestNumber: string) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/portal/requests/${encodeURIComponent(requestNumber)}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.statusMessage ?? "Couldn’t load this request for editing.");
      const details = result.request.request_details ?? {};
      setProject({ ...emptyProject, business_name: details.businessName ?? result.request.business_name, website_description: details.websiteDescription ?? "", target_audience: details.targetAudience ?? "", pages_needed: "", style_references: details.styleReferences ?? "", required_features: details.requiredFeatures ?? "", contact_email: result.request.contact_email, phone_number: details.phoneNumber ?? "" });
      const parsedPages = Array.isArray(details.pages) ? details.pages : [];
      setPages(Array.from({ length: pageLimit }, (_, index) => parsedPages[index] ?? { title: "", sections: [] }));
      setEditingRequestNumber(requestNumber);
      setActiveMenu("new-site-form");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Couldn’t load this request for editing.");
    }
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

  function overdueWorkingDays(dueAt: string) {
    const day = new Date(dueAt);
    day.setUTCHours(0, 0, 0, 0);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    let overdue = 0;
    while (day < today) {
      day.setUTCDate(day.getUTCDate() + 1);
      if (day.getUTCDay() !== 0 && day.getUTCDay() !== 6) overdue++;
    }
    return overdue;
  }

  const formatRequestDate = (date: string) => new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(date));

  if (isPending || loading) return <div className="customer-portal-loading"><LoaderCircle className="portal-loader" /><span>Preparing your project space…</span></div>;
  if (!session?.user) return null;

  return <main className="customer-portal">
    <header className="customer-portal-top"><Link to="/" className="portal-home-link"><ArrowLeft size={16} /> Back to New School</Link><span className="portal-secure"><UserRound size={15} /> Private customer workspace</span></header>
    <div className="portal-layout">
      <nav className="portal-menu">
        <div className="portal-menu-brand"><User size={20} /><span>Your Project</span></div>
        <ul className="portal-menu-list">
          {MENU_ITEMS.filter(item => item.id === "new-site-form" ? requests.length === 0 : item.id === "modifications" ? requests.length > 0 : true).map(item => {
            const Icon = item.icon;
            return (
              <li key={item.id}>
                <button
                  className={`portal-menu-item ${activeMenu === item.id ? "portal-menu-item-active" : ""}`}
                  onClick={() => setActiveMenu(item.id)}
                >
                  <Icon size={16} />
                  <span>{item.id === "new-site-form" && editingRequestNumber ? "Edit Request" : item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="portal-content">
        {notice && <p className="portal-message portal-success" role="status"><Check size={17} />{notice}</p>}
        {activeMenu === "dashboard" && (
          <section className="portal-section"><div className="portal-section-heading"><div><h2>Dashboard</h2><p>Overview of your project space.</p></div></div><p>Welcome back, {session.user.name.split(" ")[0]}. Select “New Site Form” from the menu to build your website brief.</p></section>
        )}
        {activeMenu === "new-site-form" && (
          <form onSubmit={saveProject} className="project-form">
            <section className="portal-section"><div className="portal-section-heading"><span className="portal-step">01</span><div><h2>Tell us about your business</h2><p>A few essentials to help us get the foundations right.</p></div></div><div className="portal-fields portal-two-col">
              <label>Business or project name<input name="businessName" required maxLength={120} value={project.business_name} onChange={e=>setProject({...project,business_name:e.target.value})} placeholder="e.g. The Good Gather"/></label>
              <label>Best email to reach you<input type="email" name="contactEmail" maxLength={254} value={project.contact_email} onChange={e=>setProject({...project,contact_email:e.target.value})} placeholder="example@yourdomain.com"/></label>
              <label>Phone number<input type="tel" name="phoneNumber" maxLength={30} value={project.phone_number ?? ""} onChange={e=>setProject({...project,phone_number:e.target.value})} placeholder="e.g. 073 123 4567" autoComplete="tel"/></label>
              <label className="portal-wide">What does your business do?<textarea name="websiteDescription" required maxLength={5000} rows={4} value={project.website_description} onChange={e=>setProject({...project,website_description:e.target.value})} placeholder="Tell us what you offer, what makes you different, and what visitors should know."/></label>
              <label className="portal-wide">Who are your ideal customers?<textarea name="targetAudience" maxLength={1500} rows={3} value={project.target_audience} onChange={e=>setProject({...project,target_audience:e.target.value})} placeholder="Describe the people you want to reach."/></label>
            </div></section>
            <section className="portal-section"><div className="portal-section-heading"><span className="portal-step">02</span><div><h2>Shape your website</h2><p>Your {packageName} plan includes {pageLimit} page{pageLimit === 1 ? "" : "s"}. Give each page a title and add the sections you want on it.</p></div></div>
              <div className="portal-pages">
                {Array.from({ length: pageLimit }).map((_, pageIndex) => (
                  <div key={pageIndex} className="portal-page-card">
                    <div className="portal-page-header">
                      <span className="portal-page-number">Page {pageIndex + 1}</span>
                      <textarea
                        value={pages[pageIndex]?.title ?? ""}
                        onChange={e => updatePageTitle(pageIndex, e.target.value)}
                        maxLength={120}
                        rows={1}
                        placeholder="Page title (e.g. Home, About, Services)"
                      />
                    </div>
                    <div className="portal-page-sections">
                      {pages[pageIndex]?.sections.map((section, sectionIndex) => (
                        <div key={sectionIndex} className="portal-section-row">
                          <input
                            value={section.title}
                            onChange={e => updateSectionTitle(pageIndex, sectionIndex, e.target.value)}
                            placeholder="Section (e.g. Hero, Our Story, Pricing)"
                          />
                          <button type="button" className="portal-remove-section" aria-label="Remove section" onClick={() => removeSection(pageIndex, sectionIndex)}>×</button>
                        </div>
                      ))}
                      <button type="button" className="portal-add-section" onClick={() => addSection(pageIndex)}>+ Add section</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="portal-field-item"><label htmlFor="styleReferences">Look, feel & inspiration</label><textarea id="styleReferences" name="styleReferences" maxLength={2000} rows={3} value={project.style_references} onChange={e=>setProject({...project,style_references:e.target.value})} placeholder="Colours, styles, or websites you love."/></div>
              <div className="portal-field-item portal-wide"><label htmlFor="requiredFeatures">Features or forms you need</label><textarea id="requiredFeatures" name="requiredFeatures" maxLength={3000} rows={3} value={project.required_features} onChange={e=>setProject({...project,required_features:e.target.value})} placeholder="Contact form, booking request, newsletter signup, quote form… What should each form ask?"/></div>
            </section>
            <section className="portal-section"><div className="portal-section-heading"><span className="portal-step">03</span><div><h2>Share your photos & files</h2><p>Upload logos, product photos, team pictures, or documents. JPG, PNG, WebP, GIF, and PDF · up to 5 MB each.</p></div></div>
              <label className="portal-upload"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf" multiple onChange={uploadFiles}/><span className="portal-upload-icon"><ImagePlus size={21}/></span><strong>Choose files to upload</strong><span>or tap here to browse your device</span></label>
              {files.length > 0 && <div className="portal-files">{files.map(file=><div className="portal-file" key={file.id}>{file.content_type.startsWith("image/")?<img src={`/api/portal/files/${file.id}`} alt=""/>:<span className="portal-file-pdf"><FileText size={20}/></span>}<a href={`/api/portal/files/${file.id}`} target="_blank" rel="noreferrer" className="portal-file-name">{file.file_name}</a><button type="button" aria-label={`Remove ${file.file_name}`} onClick={()=>removeFile(file.id)}><Trash2 size={16}/></button></div>)}</div>}
            </section>
            {error && <p className="portal-message portal-error" role="alert">{error}</p>}{notice && <p className="portal-message portal-success" role="status"><Check size={17}/>{notice}</p>}
            <div className="portal-save-row"><span>Your information is private and only visible to you and our team. We’ll email your request details after submission.</span><button className="portal-save" disabled={saving}><Save size={17} />{saving ? "Saving…" : editingRequestNumber ? "Save request changes" : "Submit project request"}</button></div>
          </form>
        )}
        {activeMenu === "modifications" && requests.length > 0 && (
          <form className="project-form" onSubmit={submitModifications}>
            <section className="portal-section">
              <div className="portal-section-heading"><span className="portal-step">01</span><div><h2>What needs changing?</h2><p>Choose a project request and describe the updates you’d like us to make.</p></div></div>
              <div className="portal-fields">
                <label>Project request<select required value={modificationRequest} onChange={event => setModificationRequest(event.target.value)}><option value="">Select a request</option>{requests.map(request => <option key={request.request_number} value={request.request_number}>{request.request_number} — {request.business_name}</option>)}</select></label>
                <label className="portal-wide">Modifications needed<textarea required maxLength={5000} rows={7} value={modifications} onChange={event => setModifications(event.target.value)} placeholder="Describe the changes you need, including which page or section they relate to." /></label>
              </div>
            </section>
            {error && <p className="portal-message portal-error" role="alert">{error}</p>}
            <div className="portal-save-row"><span>Your request will be added to My Requests and sent to our team.</span><button className="portal-save" disabled={modificationSaving}><Save size={17} />{modificationSaving ? "Submitting…" : "Submit modifications"}</button></div>
          </form>
        )}
        {activeMenu === "requests" && (
          <section className="portal-section"><div className="portal-section-heading"><div><span className="portal-eyebrow">REQUEST TRACKER</span><h2>Your project requests</h2></div><span className="portal-response-time">7 working days · Monday to Friday</span></div>
            {requests.length > 0 ? (
              <div className="portal-request-list">{requests.map(request => { const overdue = request.status === "open" ? overdueWorkingDays(request.due_at) : 0; return <article className="portal-request-card" key={request.request_number}><div className="portal-request-main"><span className="portal-request-number">{request.request_number}</span><h3>{request.business_name}</h3><span className={`portal-request-status ${overdue ? "is-overdue" : ""}`}>{overdue ? `Overdue by ${overdue} working ${overdue === 1 ? "day" : "days"}` : request.status === "open" ? "Open · in progress" : request.status}</span></div><div className="portal-request-dates"><span>Submitted <strong>{formatRequestDate(request.submitted_at)}</strong></span><span>7-day target <strong>{formatRequestDate(request.due_at)}</strong></span></div><button type="button" className="portal-save" onClick={() => void openRequestForEdit(request.request_number)}>Edit request</button>{overdue > 0 && <p className="portal-overdue-warning" role="alert">This request has been open for more than 7 working days. We’re sorry for the delay and will follow up as soon as possible.</p>}</article>; })}</div>
            ) : (
              <p>No requests yet. Submit a new site form to create your first request.</p>
            )}
          </section>
        )}
      </div>
    </div>
  </main>;
}
