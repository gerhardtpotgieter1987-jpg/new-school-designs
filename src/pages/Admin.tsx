import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, CircleDollarSign, FileText, Inbox, LogOut, RefreshCw, ShieldCheck, Trash2, UserPlus, Users } from "lucide-react";
import { authClient, useAuthSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import "./admin.css";
import "./admin-requests.css";
import "./admin-staff.css";

type Payment = {
  id: number;
  customer_email: string;
  customer_name: string;
  phone: string | null;
  business_name: string | null;
  package_name: string;
  amount: string | number;
  currency: string;
  payment_status: string;
  paid_at: string | null;
  created_at: string;
};
type Lead = { id: number; name: string; email: string; message: string; created_at: string };
type ProjectRequest = { request_number: string; user_id: string; business_name: string; contact_email: string; status: string; submitted_at: string; due_at: string; notification_sent: boolean };
type Dashboard = { admin: { name: string; email: string }; role?: "owner" | "staff"; isOwner?: boolean; payments: Payment[]; leads: Lead[]; requests: ProjectRequest[]; warnings: string[] };
type StaffMember = { id: number; user_id: string; email: string; name: string; created_by_email: string; created_at: string };

const formatDate = (date: string | null) => date ? new Intl.DateTimeFormat("en-ZA", { dateStyle: "medium" }).format(new Date(date)) : "—";
const formatMoney = (amount: number | string, currency: string) => new Intl.NumberFormat("en-ZA", { style: "currency", currency }).format(Number(amount));
const overdueWorkingDays = (dueAt: string) => {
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
};

export default function Admin() {
  const { data: session, isPending } = useAuthSession();
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openRequestId, setOpenRequestId] = useState<string | null>(null);
  const [requestDetail, setRequestDetail] = useState<any>(null);
  const [detailFiles, setDetailFiles] = useState<any[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffBusy, setStaffBusy] = useState(false);
  const [staffError, setStaffError] = useState("");
  const [staffNotice, setStaffNotice] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/dashboard");
      const result = await response.json().catch(() => ({}));
      if (response.status === 403) throw new Error("This Neon account is not on the admin allowlist. Set ADMIN_EMAILS on the server to the email you use to sign in.");
      if (!response.ok) throw new Error(typeof result.statusMessage === "string" ? `${result.statusMessage} (HTTP ${response.status})` : typeof result.message === "string" ? `${result.message} (HTTP ${response.status})` : `Could not load the admin dashboard (HTTP ${response.status}). Please try again.`);
      setDashboard(result);
      if (result.isOwner) void loadStaff();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load the admin dashboard.");
    } finally {
      setLoading(false);
    }
  }

  async function loadStaff() {
    try {
      const response = await fetch("/api/admin/staff", { credentials: "include" });
      if (!response.ok) return;
      const result = await response.json();
      setStaff(result.staff ?? []);
    } catch {
      // Team panel is owner-only; ignore failures for staff accounts.
    }
  }

  async function createStaff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStaffBusy(true);
    setStaffError("");
    setStaffNotice("");
    try {
      const response = await fetch("/api/admin/staff", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: staffName, email: staffEmail, password: staffPassword }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof result.statusMessage === "string" ? result.statusMessage : typeof result.message === "string" ? result.message : "Could not create the staff account.");
      }
      setStaffName("");
      setStaffEmail("");
      setStaffPassword("");
      setStaffNotice("Staff account created. They can now sign in at /admin/sign-in — no financial data is visible to staff accounts.");
      await loadStaff();
    } catch (cause) {
      setStaffError(cause instanceof Error ? cause.message : "Could not create the staff account.");
    } finally {
      setStaffBusy(false);
    }
  }

  async function removeStaff(id: number) {
    setStaffError("");
    setStaffNotice("");
    try {
      const response = await fetch(`/api/admin/staff/${id}`, { method: "DELETE", credentials: "include" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(typeof result.statusMessage === "string" ? result.statusMessage : "Could not remove the staff account.");
      }
      setStaffNotice("Staff access removed. That account can no longer sign in to /admin.");
      await loadStaff();
    } catch (cause) {
      setStaffError(cause instanceof Error ? cause.message : "Could not remove the staff account.");
    }
  }

  async function openRequestDetail(requestNumber: string) {
    setDetailLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/requests/${requestNumber}`, {
        credentials: "include",
      });
      if (response.status === 401) throw new Error("Your session has expired. Please sign in again.");
      if (response.status === 403) throw new Error("You are not authorized to view this request.");
      if (!response.ok) throw new Error(`Could not load request details (HTTP ${response.status}).`);
      const result = await response.json();
      setRequestDetail(result.request);
      setDetailFiles(result.files ?? []);
      setOpenRequestId(requestNumber);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load request details.");
    } finally {
      setDetailLoading(false);
    }
  }

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      navigate("/admin/sign-in", { replace: true });
      return;
    }
    void loadDashboard();
  }, [isPending, session?.user, navigate]);

  if (isPending || (!session?.user && !error)) {
    return <div className="admin-loading"><span /> Verifying secure admin access</div>;
  }

  const revenue = dashboard?.payments.reduce((total, payment) => total + Number(payment.amount), 0) ?? 0;
  const isOwner = dashboard?.isOwner ?? false;
  const isStaff = dashboard?.role === "staff";
  return <main className="admin-page">
    <header className="admin-topbar"><Link to="/" className="admin-brand"><ArrowLeft size={17} /> New School Designs</Link><div className="admin-session"><span>{dashboard?.admin.email ?? session?.user.email}</span><button onClick={() => authClient.signOut()} aria-label="Sign out"><LogOut size={17} /></button></div></header>
    <section className="admin-main"><div className="admin-heading"><div><span className="admin-kicker"><ShieldCheck size={15} /> PRIVATE WORKSPACE</span><h1>Good morning, {dashboard?.admin.name.split(" ")[0] ?? "Admin"}.</h1><p>{isStaff ? "Staff workspace — requests and enquiries, without financial data." : "Your business activity, all in one place."}</p></div><button className="admin-refresh" onClick={() => void loadDashboard()} disabled={loading}><RefreshCw size={15} className={loading ? "spinning" : ""} /> Refresh</button></div>
      {error && <div className="admin-error" role="alert">{error}</div>}
      {dashboard?.warnings.map(warning => <div className="admin-error" role="status" key={warning}>{warning}</div>)}
      {isStaff && <div className="admin-staff-note" role="status"><ShieldCheck size={16} /> You’re signed in with a staff account. You can view customer requests, files and enquiries, but financial data is hidden.</div>}
      <div className={`admin-stats${isStaff ? " admin-stats--staff" : ""}`}>{isOwner && <article><span className="admin-stat-icon"><CircleDollarSign size={19} /></span><span className="admin-stat-label">Recorded revenue</span><strong>{formatMoney(revenue, "ZAR")}</strong><small>{dashboard?.payments.length ?? 0} successful payment{dashboard?.payments.length === 1 ? "" : "s"}</small></article>}<article><span className="admin-stat-icon"><Inbox size={19} /></span><span className="admin-stat-label">Stored enquiries</span><strong>{dashboard?.leads.length ?? 0}</strong><small>Contact submissions in Neon</small></article>{isStaff && <article><span className="admin-stat-icon"><FileText size={19} /></span><span className="admin-stat-label">Customer requests</span><strong>{dashboard?.requests.length ?? 0}</strong><small>Project briefs in the portal</small></article>}</div>
      <section className="admin-panel"><div className="admin-panel-heading"><div><span className="admin-kicker">PROJECT INTAKE</span><h2>Customer requests</h2></div><span className="admin-count">{dashboard?.requests.length ?? 0} records</span></div>
        {dashboard?.requests.length ? <div className="admin-table-wrap"><table><thead><tr><th>Request</th><th>Customer</th><th>Submitted</th><th>7-day target</th><th>Status</th></tr></thead><tbody>{dashboard.requests.map(request => { const overdue = request.status === "open" ? overdueWorkingDays(request.due_at) : 0; return <tr key={request.request_number}><td><strong>{request.request_number}</strong><button onClick={() => void openRequestDetail(request.request_number)} className="admin-open-btn">Open</button><small>{request.business_name}</small></td><td><strong>{request.contact_email}</strong></td><td>{formatDate(request.submitted_at)}</td><td>{formatDate(request.due_at)}</td><td><span className={overdue ? "admin-request-overdue" : "admin-paid"}>{overdue ? `Overdue ${overdue} workday${overdue === 1 ? "" : "s"}` : request.status}</span>{!request.notification_sent && <small>Email notification not confirmed</small>}</td></tr>; })}</tbody></table></div> : <div className="admin-empty"><span className="admin-empty-icon"><Inbox /></span><strong>No customer requests yet</strong><p>Project briefs submitted through the customer portal will be tracked here.</p></div>}
      </section>
      {isOwner && <section className="admin-panel"><div className="admin-panel-heading"><div><span className="admin-kicker">PAYMENTS</span><h2>Recent transactions</h2></div><span className="admin-count">{dashboard?.payments.length ?? 0} records</span></div>
        {loading && !dashboard ? <div className="admin-empty">Loading transactions…</div> : dashboard?.payments.length ? <div className="admin-table-wrap"><table><thead><tr><th>Customer</th><th>Package</th><th>Date</th><th>Status</th><th className="amount-col">Amount</th></tr></thead><tbody>{dashboard.payments.map(payment => <tr key={payment.id}><td><strong>{payment.customer_name}</strong><small>{payment.customer_email}</small>{payment.business_name && <small>{payment.business_name}</small>}</td><td>{payment.package_name}</td><td>{formatDate(payment.paid_at ?? payment.created_at)}</td><td><span className="admin-paid">Paid</span></td><td className="amount-col">{formatMoney(payment.amount, payment.currency)}</td></tr>)}</tbody></table></div> : <div className="admin-empty"><span className="admin-empty-icon"><CircleDollarSign /></span><strong>No recorded payments yet</strong><p>Verified Paystack payments will appear here automatically.</p></div>}
      </section>}
      {isOwner && <section className="admin-panel"><div className="admin-panel-heading"><div><span className="admin-kicker"><Users size={13} /> TEAM ACCESS</span><h2>Staff accounts</h2></div><span className="admin-count">{staff.length} staff</span></div>
        <div className="admin-staff-body">
          <p className="admin-staff-intro">Create a login for someone who should access <strong>/admin</strong> to work on customer requests and enquiries. Staff accounts never see payments, revenue, or amounts — and they sign in at <strong>/admin/sign-in</strong> with the email and password you set here.</p>
          <form className="admin-staff-form" onSubmit={createStaff}>
            <label>Full name<input type="text" required maxLength={120} value={staffName} onChange={event => setStaffName(event.target.value)} autoComplete="off" placeholder="e.g. Sarah Designer" /></label>
            <label>Email address<input type="email" required maxLength={254} value={staffEmail} onChange={event => setStaffEmail(event.target.value)} autoComplete="off" placeholder="staff@example.com" /></label>
            <label>Temporary password<input type="password" required minLength={8} maxLength={128} value={staffPassword} onChange={event => setStaffPassword(event.target.value)} autoComplete="new-password" placeholder="At least 8 characters" /></label>
            <button type="submit" disabled={staffBusy}><UserPlus size={15} /> {staffBusy ? "Creating…" : "Create staff account"}</button>
          </form>
          {staffError && <div className="admin-error" role="alert">{staffError}</div>}
          {staffNotice && <div className="admin-staff-success" role="status">{staffNotice}</div>}
          {staff.length ? <div className="admin-table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Created</th><th>Access</th><th /></tr></thead><tbody>{staff.map(member => <tr key={member.id}><td><strong>{member.name}</strong></td><td>{member.email}</td><td>{formatDate(member.created_at)}</td><td><span className="admin-staff-badge">Staff · no financials</span></td><td><button type="button" className="admin-staff-remove" onClick={() => void removeStaff(member.id)} aria-label={`Remove ${member.email}`}><Trash2 size={15} /></button></td></tr>)}</tbody></table></div> : <div className="admin-empty"><span className="admin-empty-icon"><Users /></span><strong>No staff accounts yet</strong><p>Create one above when you want to give someone limited /admin access.</p></div>}
        </div>
      </section>}
      <section className="admin-panel"><div className="admin-panel-heading"><div><span className="admin-kicker">INBOX</span><h2>Contact enquiries</h2></div><a className="admin-outbound" href="https://splitforms.com" target="_blank" rel="noreferrer">Open Splitforms <ArrowUpRight size={15} /></a></div>
        {dashboard?.leads.length ? <div className="admin-table-wrap"><table><thead><tr><th>Contact</th><th>Message</th><th>Date</th></tr></thead><tbody>{dashboard.leads.map(lead => <tr key={lead.id}><td><strong>{lead.name}</strong><small>{lead.email}</small></td><td className="admin-message">{lead.message}</td><td>{formatDate(lead.created_at)}</td></tr>)}</tbody></table></div> : <div className="admin-empty"><span className="admin-empty-icon"><Inbox /></span><strong>No enquiries stored in Neon</strong><p>Contact form delivery currently goes through Splitforms, so check its inbox for new enquiries.</p></div>}
      </section>
      <footer className="admin-footnote">{isStaff ? "Staff access is limited to requests, files and enquiries. Financial data is owner-only." : "Access is restricted to the owner allowlist and staff accounts created by the owner."}</footer>
      {openRequestId && requestDetail && (
        <Dialog open={!!openRequestId} onOpenChange={(open) => { if (!open) { setOpenRequestId(null); setRequestDetail(null); setDetailFiles([]); } }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Request {requestDetail.request_number}</DialogTitle>
              <DialogDescription>
                {requestDetail.business_name} • {requestDetail.contact_email}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="bg-muted p-3 rounded-lg">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">Status</div>
                  <div className="font-medium">{requestDetail.status}</div>
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">Submitted</div>
                  <div className="font-medium">{formatDate(requestDetail.submitted_at)}</div>
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">7-day target</div>
                  <div className="font-medium">{formatDate(requestDetail.due_at)}</div>
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">Notification</div>
                  <div className="font-medium">{requestDetail.notification_sent ? "Confirmed" : "Not confirmed"}</div>
                </div>
              </div>
              <div className="bg-muted p-4 rounded-lg">
                <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Business description</div>
                <p className="text-sm">{requestDetail.request_details?.websiteDescription || "Not provided"}</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-muted p-4 rounded-lg">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Target audience</div>
                  <p className="text-sm">{requestDetail.request_details?.targetAudience || "Not provided"}</p>
                </div>
                <div className="bg-muted p-4 rounded-lg">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Pages / sections</div>
                  <p className="text-sm">{requestDetail.request_details?.pagesNeeded || "Not provided"}</p>
                </div>
              </div>
              <div className="bg-muted p-4 rounded-lg">
                <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Style &amp; references</div>
                <p className="text-sm">{requestDetail.request_details?.styleReferences || "Not provided"}</p>
              </div>
              <div className="bg-muted p-4 rounded-lg">
                <div className="text-xs text-muted-foreground uppercase tracking-wider mb-2">Features &amp; forms</div>
                <p className="text-sm">{requestDetail.request_details?.requiredFeatures || "Not provided"}</p>
              </div>
              <div className="bg-muted p-4 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider">Uploaded files</div>
                  <span className="text-xs font-medium">{detailFiles.length}</span>
                </div>
                {detailFiles.length ? (
                  <ul className="space-y-2">
                    {detailFiles.map((file) => {
                      const isImage = String(file.content_type).startsWith("image/");
                      return (
                        <li key={file.id} className="flex items-center justify-between p-2 bg-background border rounded">
                          <div className="flex items-center gap-3">
                            {isImage ? (
                              <img
                                src={`/api/admin/files/${file.id}`}
                                alt={file.file_name}
                                className="w-10 h-10 object-cover rounded border border-gray-200"
                              />
                            ) : (
                              <FileText size={14} className="text-muted-foreground" />
                            )}
                            <span className="text-sm truncate max-w-[200px]">{file.file_name}</span>
                          </div>
                          <a href={`/api/admin/files/${file.id}`} className="text-xs text-primary hover:text-primary/90 underline underline-offset-4">Download</a>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">No files uploaded.</p>
                )}
              </div>
            </div>
            <DialogFooter>
              <Button onClick={() => setOpenRequestId(null)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </section>
  </main>;
}
