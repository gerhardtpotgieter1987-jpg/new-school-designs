import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, CircleDollarSign, Inbox, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import { authClient, useAuthSession } from "@/lib/auth-client";
import "./admin.css";
import "./admin-requests.css";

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
type Dashboard = { admin: { name: string; email: string }; payments: Payment[]; leads: Lead[]; requests: ProjectRequest[]; warnings: string[] };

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

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/dashboard");
      const result = await response.json().catch(() => ({}));
      if (response.status === 403) throw new Error("This Neon account is not on the admin allowlist. Set ADMIN_EMAILS on the server to the email you use to sign in.");
      if (!response.ok) throw new Error(typeof result.statusMessage === "string" ? `${result.statusMessage} (HTTP ${response.status})` : typeof result.message === "string" ? `${result.message} (HTTP ${response.status})` : `Could not load the admin dashboard (HTTP ${response.status}). Please try again.`);
      setDashboard(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load the admin dashboard.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isPending) return;
    if (!session?.user) {
      navigate("/auth/sign-in?callbackURL=/admin", { replace: true });
      return;
    }
    void loadDashboard();
  }, [isPending, session?.user, navigate]);

  if (isPending || (!session?.user && !error)) {
    return <div className="admin-loading"><span /> Verifying secure admin access</div>;
  }

  const revenue = dashboard?.payments.reduce((total, payment) => total + Number(payment.amount), 0) ?? 0;
  return <main className="admin-page">
    <header className="admin-topbar"><Link to="/" className="admin-brand"><ArrowLeft size={17} /> New School Designs</Link><div className="admin-session"><span>{dashboard?.admin.email ?? session?.user.email}</span><button onClick={() => authClient.signOut()} aria-label="Sign out"><LogOut size={17} /></button></div></header>
    <section className="admin-main"><div className="admin-heading"><div><span className="admin-kicker"><ShieldCheck size={15} /> PRIVATE WORKSPACE</span><h1>Good morning, {dashboard?.admin.name.split(" ")[0] ?? "Admin"}.</h1><p>Your business activity, all in one place.</p></div><button className="admin-refresh" onClick={() => void loadDashboard()} disabled={loading}><RefreshCw size={15} className={loading ? "spinning" : ""} /> Refresh</button></div>
      {error && <div className="admin-error" role="alert">{error}</div>}
      {dashboard?.warnings.map(warning => <div className="admin-error" role="status" key={warning}>{warning}</div>)}
      <div className="admin-stats"><article><span className="admin-stat-icon"><CircleDollarSign size={19} /></span><span className="admin-stat-label">Recorded revenue</span><strong>{formatMoney(revenue, "ZAR")}</strong><small>{dashboard?.payments.length ?? 0} successful payment{dashboard?.payments.length === 1 ? "" : "s"}</small></article><article><span className="admin-stat-icon"><Inbox size={19} /></span><span className="admin-stat-label">Stored enquiries</span><strong>{dashboard?.leads.length ?? 0}</strong><small>Contact submissions in Neon</small></article></div>
      <section className="admin-panel"><div className="admin-panel-heading"><div><span className="admin-kicker">PROJECT INTAKE</span><h2>Customer requests</h2></div><span className="admin-count">{dashboard?.requests.length ?? 0} records</span></div>
        {dashboard?.requests.length ? <div className="admin-table-wrap"><table><thead><tr><th>Request</th><th>Customer</th><th>Submitted</th><th>7-day target</th><th>Status</th></tr></thead><tbody>{dashboard.requests.map(request => { const overdue = request.status === "open" ? overdueWorkingDays(request.due_at) : 0; return <tr key={request.request_number}><td><strong>{request.request_number}</strong><small>{request.business_name}</small></td><td><strong>{request.contact_email}</strong></td><td>{formatDate(request.submitted_at)}</td><td>{formatDate(request.due_at)}</td><td><span className={overdue ? "admin-request-overdue" : "admin-paid"}>{overdue ? `Overdue ${overdue} workday${overdue === 1 ? "" : "s"}` : request.status}</span>{!request.notification_sent && <small>Email notification not confirmed</small>}</td></tr>; })}</tbody></table></div> : <div className="admin-empty"><span className="admin-empty-icon"><Inbox /></span><strong>No customer requests yet</strong><p>Project briefs submitted through the customer portal will be tracked here.</p></div>}
      </section>
      <section className="admin-panel"><div className="admin-panel-heading"><div><span className="admin-kicker">PAYMENTS</span><h2>Recent transactions</h2></div><span className="admin-count">{dashboard?.payments.length ?? 0} records</span></div>
        {loading && !dashboard ? <div className="admin-empty">Loading transactions…</div> : dashboard?.payments.length ? <div className="admin-table-wrap"><table><thead><tr><th>Customer</th><th>Package</th><th>Date</th><th>Status</th><th className="amount-col">Amount</th></tr></thead><tbody>{dashboard.payments.map(payment => <tr key={payment.id}><td><strong>{payment.customer_name}</strong><small>{payment.customer_email}</small>{payment.business_name && <small>{payment.business_name}</small>}</td><td>{payment.package_name}</td><td>{formatDate(payment.paid_at ?? payment.created_at)}</td><td><span className="admin-paid">Paid</span></td><td className="amount-col">{formatMoney(payment.amount, payment.currency)}</td></tr>)}</tbody></table></div> : <div className="admin-empty"><span className="admin-empty-icon"><CircleDollarSign /></span><strong>No recorded payments yet</strong><p>Verified Paystack payments will appear here automatically.</p></div>}
      </section>
      <section className="admin-panel"><div className="admin-panel-heading"><div><span className="admin-kicker">INBOX</span><h2>Contact enquiries</h2></div><a className="admin-outbound" href="https://splitforms.com" target="_blank" rel="noreferrer">Open Splitforms <ArrowUpRight size={15} /></a></div>
        {dashboard?.leads.length ? <div className="admin-table-wrap"><table><thead><tr><th>Contact</th><th>Message</th><th>Date</th></tr></thead><tbody>{dashboard.leads.map(lead => <tr key={lead.id}><td><strong>{lead.name}</strong><small>{lead.email}</small></td><td className="admin-message">{lead.message}</td><td>{formatDate(lead.created_at)}</td></tr>)}</tbody></table></div> : <div className="admin-empty"><span className="admin-empty-icon"><Inbox /></span><strong>No enquiries stored in Neon</strong><p>Contact form delivery currently goes through Splitforms, so check its inbox for new enquiries.</p></div>}
      </section>
      <footer className="admin-footnote">Access is restricted to the admin email allowlist configured on the server.</footer>
    </section>
  </main>;
}
