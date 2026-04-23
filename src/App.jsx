import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Bell,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  Eye,
  FileText,
  Filter,
  FolderKanban,
  GripVertical,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Mail,
  Menu,
  Moon,
  Pencil,
  Plus,
  Printer,
  Search,
  Send,
  Settings,
  ShieldCheck,
  ShieldEllipsis,
  Sun,
  Ticket,
  Trash2,
  User,
  UserCog,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { hasSupabaseEnv, supabase } from "./lib/supabase";

const PAGE_SIZE = 6;
const categories = ["Network", "Hardware", "Software", "Account", "Classroom Tech", "Other"];
const priorities = ["Low", "Medium", "High", "Critical"];
const statuses = ["Open", "In Progress", "Resolved", "Closed"];
const INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;

const initialFilters = {
  status: "All",
  priority: "All",
  category: "All",
  assignee: "All",
};

const emptyTicketForm = {
  department: "",
  location: "",
  category: "Network",
  priority: "Low",
  subject: "",
  description: "",
  assignedTechnicianId: "",
};

const emptyAuthForm = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
};

function formatDate(value, options = {}) {
  if (!value) return "N/A";
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...options,
  });
}

function statusTone(status) {
  if (status === "Open") return "red";
  if (status === "In Progress") return "amber";
  if (status === "Resolved") return "green";
  return "slate";
}

function priorityTone(priority) {
  if (priority === "Critical") return "red";
  if (priority === "High") return "amber";
  if (priority === "Medium") return "blue";
  return "green";
}

function priorityWeight(priority) {
  if (priority === "Critical") return 4;
  if (priority === "High") return 3;
  if (priority === "Medium") return 2;
  return 1;
}

function statusWeight(status) {
  if (status === "Open") return 3;
  if (status === "In Progress") return 2;
  if (status === "Resolved") return 1;
  return 0;
}

function getUrgencyLabel(score) {
  if (score >= 7) return "Critical Response";
  if (score >= 5) return "High Attention";
  if (score >= 3) return "Normal Queue";
  return "Low Queue";
}

function downloadBlob(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function enrichTickets(tickets, technicians, comments, activity) {
  const techMap = new Map(technicians.map((tech) => [tech.id, tech]));
  const commentMap = new Map();
  const activityMap = new Map();

  comments.forEach((item) => {
    if (!commentMap.has(item.ticket_id)) commentMap.set(item.ticket_id, []);
    commentMap.get(item.ticket_id).push(item);
  });

  activity.forEach((item) => {
    if (!activityMap.has(item.ticket_id)) activityMap.set(item.ticket_id, []);
    activityMap.get(item.ticket_id).push(item);
  });

  return tickets.map((ticket) => {
    const urgency = priorityWeight(ticket.priority) + statusWeight(ticket.status);
    const technician = techMap.get(ticket.assigned_technician_id) || null;
    return {
      ...ticket,
      technician,
      comments: commentMap.get(ticket.id) || [],
      activity: activityMap.get(ticket.id) || [],
      urgencyScore: urgency,
      urgencyLabel: getUrgencyLabel(urgency),
      isBreached:
        !["Resolved", "Closed"].includes(ticket.status) &&
        ticket.due_at &&
        new Date(ticket.due_at).getTime() < Date.now(),
    };
  });
}

async function loadProfile(userId) {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, created_at")
    .eq("id", userId)
    .single();

  if (error) throw error;
  return data;
}

async function loadTechnicians() {
  const { data, error } = await supabase
    .from("technicians")
    .select("id, full_name, specialty, email, is_active")
    .eq("is_active", true)
    .order("full_name", { ascending: true });

  if (error) throw error;
  return data || [];
}

async function loadTickets(userId, isAdmin) {
  let query = supabase
    .from("tickets")
    .select("*")
    .order("created_at", { ascending: false });

  if (!isAdmin) query = query.eq("requester_id", userId);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

async function loadComments(ticketIds) {
  if (!ticketIds.length) return [];
  const { data, error } = await supabase
    .from("ticket_comments")
    .select("*")
    .in("ticket_id", ticketIds)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

async function loadActivity(ticketIds) {
  if (!ticketIds.length) return [];
  const { data, error } = await supabase
    .from("ticket_activity")
    .select("*")
    .in("ticket_id", ticketIds)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

function SetupScreen() {
  return (
    <main className="auth-shell">
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="auth-card"
      >
        <div className="auth-brand">
          <div className="brand-badge">
            <ShieldCheck size={28} />
          </div>
          <div>
            <p className="eyebrow">Setup Required</p>
            <h1>Campus IT Support</h1>
            <p className="muted">
              This build is configured for Supabase-backed authentication and database access.
            </p>
          </div>
        </div>

        <div className="guide-list">
          <div className="guide-item">
            <strong>1. Create a Supabase project</strong>
            <p>Use the SQL file in `supabase/schema.sql` to create tables, triggers, and RLS policies.</p>
          </div>
          <div className="guide-item">
            <strong>2. Add environment variables</strong>
            <p>Create `.env.local` from `.env.example` and set your project URL and publishable key.</p>
          </div>
          <div className="guide-item">
            <strong>3. Promote the first admin</strong>
            <p>After the first account signs up, run the admin promotion query from the README.</p>
          </div>
        </div>
      </motion.section>
    </main>
  );
}

function Badge({ children, tone = "slate" }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function SidebarLink({ active, icon, label, compact, onClick }) {
  return (
    <button
      type="button"
      className={`nav-link ${active ? "is-active" : ""} ${compact ? "is-compact" : ""}`}
      onClick={onClick}
      title={label}
    >
      {icon}
      {!compact && <span>{label}</span>}
    </button>
  );
}

function Panel({ title, subtitle, action, children, className = "" }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24 }}
      className={`panel ${className}`}
    >
      {(title || action) && (
        <div className="panel-head">
          <div>
            {title ? <h3>{title}</h3> : null}
            {subtitle ? <p>{subtitle}</p> : null}
          </div>
          {action ? <div className="panel-action">{action}</div> : null}
        </div>
      )}
      {children}
    </motion.section>
  );
}

function StatCard({ title, value, hint, icon, tone = "blue" }) {
  return (
    <Panel className="stat-card">
      <div className="stat-icon" data-tone={tone}>
        {icon}
      </div>
      <div>
        <span className="eyebrow">{title}</span>
        <strong>{value}</strong>
        <p>{hint}</p>
      </div>
    </Panel>
  );
}

function EmptyState({ title, text }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <ClipboardList size={24} />
      </div>
      <h4>{title}</h4>
      <p>{text}</p>
    </div>
  );
}

function LoadingBlock({ label = "Loading workspace" }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <LoaderCircle size={24} className="spin" />
      </div>
      <h4>{label}</h4>
      <p>Fetching the latest records from the database.</p>
    </div>
  );
}

function Toast({ toast, onClose }) {
  return (
    <AnimatePresence>
      {toast ? (
        <motion.div
          initial={{ opacity: 0, y: -14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -14 }}
          className={`toast toast-${toast.type}`}
        >
          <div>
            <strong>{toast.title}</strong>
            <p>{toast.message}</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>
            <X size={14} />
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function AuthScreen({
  mode,
  setMode,
  form,
  setForm,
  onSubmit,
  isSubmitting,
}) {
  return (
    <main className="auth-shell">
      <div className="auth-glow auth-glow-a" />
      <div className="auth-glow auth-glow-b" />
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="auth-card"
      >
        <div className="auth-brand">
          <div className="brand-badge">
            <ShieldCheck size={28} />
          </div>
          <div>
            <p className="eyebrow">Campus Service Desk</p>
            <h1>Campus IT Support</h1>
            <p className="muted">
              Secure ticket intake, triage, assignment, and reporting for campus technology support.
            </p>
          </div>
        </div>

        <div className="role-grid">
          <button
            type="button"
            className={`role-option ${mode === "signin" ? "is-active" : ""}`}
            onClick={() => setMode("signin")}
          >
            <User size={18} />
            <div>
              <strong>Sign in</strong>
              <span>Access your existing support workspace.</span>
            </div>
          </button>
          <button
            type="button"
            className={`role-option ${mode === "signup" ? "is-active" : ""}`}
            onClick={() => setMode("signup")}
          >
            <UserCog size={18} />
            <div>
              <strong>Create account</strong>
              <span>Open a new requester account with secure email/password auth.</span>
            </div>
          </button>
        </div>

        <form className="auth-form" onSubmit={onSubmit}>
          {mode === "signup" ? (
            <label>
              <span>Full name</span>
              <div className="input-shell">
                <User size={16} />
                <input
                  value={form.fullName}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, fullName: event.target.value }))
                  }
                  placeholder="Enter your full name"
                />
              </div>
            </label>
          ) : null}

          <label>
            <span>Email address</span>
            <div className="input-shell">
              <Mail size={16} />
              <input
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, email: event.target.value }))
                }
                placeholder="name@campus.edu"
              />
            </div>
          </label>

          <label>
            <span>Password</span>
            <div className="input-shell">
              <ShieldEllipsis size={16} />
              <input
                type="password"
                value={form.password}
                onChange={(event) =>
                  setForm((prev) => ({ ...prev, password: event.target.value }))
                }
                placeholder="At least 8 characters"
              />
            </div>
          </label>

          {mode === "signup" ? (
            <label>
              <span>Confirm password</span>
              <div className="input-shell">
                <ShieldEllipsis size={16} />
                <input
                  type="password"
                  value={form.confirmPassword}
                  onChange={(event) =>
                    setForm((prev) => ({
                      ...prev,
                      confirmPassword: event.target.value,
                    }))
                  }
                  placeholder="Re-enter your password"
                />
              </div>
            </label>
          ) : null}

          <button type="submit" className="primary-button" disabled={isSubmitting}>
            {isSubmitting ? <LoaderCircle size={16} className="spin" /> : <ShieldCheck size={16} />}
            {mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>
      </motion.section>
    </main>
  );
}

function Header({
  title,
  subtitle,
  onMenu,
  onThemeToggle,
  onNotifications,
  theme,
  notificationCount,
}) {
  return (
    <header className="topbar">
      <div>
        <button type="button" className="icon-button mobile-only" onClick={onMenu}>
          <Menu size={18} />
        </button>
        <p className="eyebrow">Campus operations</p>
        <h2>{title}</h2>
        <p className="muted">{subtitle}</p>
      </div>

      <div className="topbar-actions">
        <button type="button" className="ghost-button" onClick={onThemeToggle}>
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          <span>{theme === "dark" ? "Light" : "Dark"} mode</span>
        </button>

        <button type="button" className="icon-button" onClick={onNotifications}>
          <Bell size={16} />
          {notificationCount ? <span className="dot-badge">{notificationCount}</span> : null}
        </button>
      </div>
    </header>
  );
}

function QuickFilters({
  filters,
  setFilters,
  search,
  setSearch,
  technicians,
  isAdmin,
}) {
  return (
    <div className="toolbar">
      <div className="search-shell">
        <Search size={16} />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by ticket number, subject, location, requester, or category"
        />
      </div>

      <div className="toolbar-group">
        <div className="select-shell">
          <Filter size={16} />
          <select
            value={filters.status}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, status: event.target.value }))
            }
          >
            <option value="All">All status</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="select-shell">
          <AlertTriangle size={16} />
          <select
            value={filters.priority}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, priority: event.target.value }))
            }
          >
            <option value="All">All priority</option>
            {priorities.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </div>

        <div className="select-shell">
          <Ticket size={16} />
          <select
            value={filters.category}
            onChange={(event) =>
              setFilters((prev) => ({ ...prev, category: event.target.value }))
            }
          >
            <option value="All">All categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        {isAdmin ? (
          <div className="select-shell">
            <Users size={16} />
            <select
              value={filters.assignee}
              onChange={(event) =>
                setFilters((prev) => ({ ...prev, assignee: event.target.value }))
              }
            >
              <option value="All">All assignees</option>
              {technicians.map((tech) => (
                <option key={tech.id} value={tech.id}>
                  {tech.full_name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function TicketTable({
  tickets,
  currentPage,
  totalPages,
  onPageChange,
  onView,
  onEdit,
  onDelete,
  onStatusChange,
  isAdmin,
}) {
  return (
    <Panel title="Ticket Queue" subtitle="Current support requests from the database">
      {tickets.length ? (
        <div className="table-wrap">
          <table className="ticket-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Requester</th>
                <th>Assignment</th>
                <th>Status</th>
                <th>Target</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td>
                    <div className="ticket-main">
                      <strong>{ticket.subject}</strong>
                      <span>{ticket.ticket_number} / {ticket.category} / {ticket.location}</span>
                      <div className="inline-badges">
                        <Badge tone={priorityTone(ticket.priority)}>{ticket.priority}</Badge>
                        <Badge tone="slate">{ticket.urgencyLabel}</Badge>
                        {ticket.isBreached ? <Badge tone="red">SLA breached</Badge> : null}
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="ticket-meta">
                      <strong>{ticket.requester_name}</strong>
                      <span>{ticket.requester_email}</span>
                      <span>{ticket.department}</span>
                    </div>
                  </td>
                  <td>
                    <div className="ticket-meta">
                      <strong>{ticket.technician?.full_name || "Unassigned"}</strong>
                      <span>{ticket.technician?.specialty || "No technician assigned yet"}</span>
                    </div>
                  </td>
                  <td>
                    {isAdmin ? (
                      <select
                        className="status-select"
                        value={ticket.status}
                        onChange={(event) =>
                          onStatusChange(ticket.id, event.target.value)
                        }
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Badge tone={statusTone(ticket.status)}>{ticket.status}</Badge>
                    )}
                  </td>
                  <td>
                    <div className="ticket-meta">
                      <strong>{formatDate(ticket.due_at, { hour: "numeric", minute: "2-digit" })}</strong>
                      <span>{ticket.isBreached ? "Past response target" : "Within response target"}</span>
                    </div>
                  </td>
                  <td>
                    <div className="row-actions">
                      <button type="button" className="icon-button" onClick={() => onView(ticket)}>
                        <Eye size={16} />
                      </button>
                      {isAdmin ? (
                        <>
                          <button type="button" className="icon-button" onClick={() => onEdit(ticket)}>
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-button danger"
                            onClick={() => onDelete(ticket.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="table-footer">
            <p className="muted">Page {currentPage} of {totalPages}</p>
            <div className="pager">
              <button
                type="button"
                className="icon-button"
                disabled={currentPage === 1}
                onClick={() => onPageChange(currentPage - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="icon-button"
                disabled={currentPage === totalPages}
                onClick={() => onPageChange(currentPage + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <EmptyState title="No tickets found" text="Adjust the filters or create a new support ticket." />
      )}
    </Panel>
  );
}

function TicketForm({
  form,
  onChange,
  onSubmit,
  onCancel,
  editingTicket,
  isAdmin,
  technicians,
}) {
  return (
    <Panel
      title={editingTicket ? "Edit Ticket" : "Submit Ticket"}
      subtitle={editingTicket ? "Update ticket details and assignment." : "Create a support request with complete incident details."}
    >
      <form className="ticket-form" onSubmit={onSubmit}>
        <div className="form-grid">
          <label>
            <span>Department</span>
            <input
              name="department"
              value={form.department}
              onChange={onChange}
              placeholder="e.g. Registrar, Library, ICT Office"
            />
          </label>
          <label>
            <span>Location</span>
            <input
              name="location"
              value={form.location}
              onChange={onChange}
              placeholder="e.g. Lab 3, Room 402, Web Portal"
            />
          </label>
          <label>
            <span>Category</span>
            <select name="category" value={form.category} onChange={onChange}>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Priority</span>
            <select name="priority" value={form.priority} onChange={onChange}>
              {priorities.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </label>
          {isAdmin && editingTicket ? (
            <label>
              <span>Assigned technician</span>
              <select
                name="assignedTechnicianId"
                value={form.assignedTechnicianId}
                onChange={onChange}
              >
                <option value="">Unassigned</option>
                {technicians.map((tech) => (
                  <option key={tech.id} value={tech.id}>
                    {tech.full_name} • {tech.specialty}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
        </div>

        <label>
          <span>Subject</span>
          <input
            name="subject"
            value={form.subject}
            onChange={onChange}
            placeholder="Short but specific incident title"
          />
        </label>

        <label>
          <span>Description</span>
          <textarea
            rows="6"
            name="description"
            value={form.description}
            onChange={onChange}
            placeholder="Explain the issue, impact, affected room or device, and any troubleshooting already attempted."
          />
        </label>

        <div className="form-actions">
          <button type="submit" className="primary-button">
            <Send size={16} />
            {editingTicket ? "Save changes" : "Submit ticket"}
          </button>
          {editingTicket ? (
            <button type="button" className="ghost-button" onClick={onCancel}>
              Cancel
            </button>
          ) : null}
        </div>
      </form>
    </Panel>
  );
}

function BoardColumn({ title, status, tickets, onView, onDrop, isAdmin }) {
  return (
    <div
      className="board-column"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const ticketId = event.dataTransfer.getData("ticket-id");
        onDrop(status, ticketId);
      }}
    >
      <div className="board-column-head">
        <div>
          <h4>{title}</h4>
          <p>{tickets.length} ticket(s)</p>
        </div>
        <Badge tone={statusTone(status)}>{status}</Badge>
      </div>

      <div className="board-stack">
        {tickets.length ? (
          tickets.map((ticket) => (
            <article
              key={ticket.id}
              className="board-card"
              draggable={isAdmin}
              onDragStart={(event) => {
                if (!isAdmin) return;
                event.dataTransfer.setData("ticket-id", ticket.id);
              }}
            >
              <div className="board-card-head">
                <div>
                  <strong>{ticket.subject}</strong>
                  <span>{ticket.ticket_number}</span>
                </div>
                <GripVertical size={16} />
              </div>

              <p>{ticket.description}</p>

              <div className="inline-badges">
                <Badge tone={priorityTone(ticket.priority)}>{ticket.priority}</Badge>
                <Badge tone="slate">{ticket.location}</Badge>
              </div>

              <div className="board-card-foot">
                <div className="ticket-meta">
                  <strong>{ticket.technician?.full_name || "Unassigned"}</strong>
                  <span>{ticket.requester_name}</span>
                </div>
                <button type="button" className="ghost-button small" onClick={() => onView(ticket)}>
                  View
                </button>
              </div>
            </article>
          ))
        ) : (
          <div className="board-empty">No tickets in this stage.</div>
        )}
      </div>
    </div>
  );
}

function TicketModal({
  ticket,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
  onCommentSubmit,
  commentText,
  setCommentText,
  isAdmin,
}) {
  if (!ticket) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="modal-card"
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98 }}
          onClick={(event) => event.stopPropagation()}
        >
          <div className="modal-head">
            <div>
              <p className="eyebrow">{ticket.ticket_number}</p>
              <h3>{ticket.subject}</h3>
              <p className="muted">{ticket.department} / {ticket.location}</p>
            </div>

            <button type="button" className="icon-button" onClick={onClose}>
              <X size={16} />
            </button>
          </div>

          <div className="modal-grid">
            <div className="modal-section">
              <div className="detail-grid">
                <div className="detail-card">
                  <span>Requester</span>
                  <strong>{ticket.requester_name}</strong>
                  <p>{ticket.requester_email}</p>
                </div>
                <div className="detail-card">
                  <span>Assignment</span>
                  <strong>{ticket.technician?.full_name || "Unassigned"}</strong>
                  <p>{ticket.technician?.specialty || "Awaiting technician assignment"}</p>
                </div>
                <div className="detail-card">
                  <span>Priority / Status</span>
                  <div className="inline-badges">
                    <Badge tone={priorityTone(ticket.priority)}>{ticket.priority}</Badge>
                    <Badge tone={statusTone(ticket.status)}>{ticket.status}</Badge>
                  </div>
                  <p>{ticket.urgencyLabel}</p>
                </div>
                <div className="detail-card">
                  <span>Response Target</span>
                  <strong>{formatDate(ticket.due_at, { hour: "numeric", minute: "2-digit" })}</strong>
                  <p>{ticket.isBreached ? "Past target response time" : "Within response target"}</p>
                </div>
              </div>

              <Panel title="Issue Summary" className="nested-card">
                <p className="detail-copy">{ticket.description}</p>
                <div className="system-tip">
                  <BrainCircuit size={16} />
                  <span>
                    Route based on category, priority, department impact, and current queue pressure.
                  </span>
                </div>
              </Panel>

              <Panel title="Comments" className="nested-card">
                <div className="comment-list">
                  {ticket.comments.length ? (
                    ticket.comments.map((comment) => (
                      <div key={comment.id} className="comment-item">
                        <div className="comment-head">
                          <strong>{comment.author_name}</strong>
                          <span>{formatDate(comment.created_at, { hour: "numeric", minute: "2-digit" })}</span>
                        </div>
                        <p>{comment.message}</p>
                      </div>
                    ))
                  ) : (
                    <p className="muted">No comments yet.</p>
                  )}
                </div>

                <div className="comment-box">
                  <textarea
                    rows="4"
                    value={commentText}
                    onChange={(event) => setCommentText(event.target.value)}
                    placeholder="Add troubleshooting notes or requester updates"
                  />
                  <button type="button" className="primary-button" onClick={() => onCommentSubmit(ticket.id)}>
                    <Send size={16} />
                    Add comment
                  </button>
                </div>
              </Panel>
            </div>

            <div className="modal-section">
              <Panel title="Timeline" className="nested-card">
                <div className="timeline">
                  {ticket.activity.length ? (
                    ticket.activity.map((item) => (
                      <div key={item.id} className="timeline-item">
                        <span className="timeline-dot" />
                        <div>
                          <strong>{item.message}</strong>
                          <p>{item.event_type.replaceAll("_", " ")}</p>
                          <small>{formatDate(item.created_at, { hour: "numeric", minute: "2-digit" })}</small>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="muted">No activity recorded yet.</p>
                  )}
                </div>
              </Panel>

              <Panel title="Actions" className="nested-card">
                {isAdmin ? (
                  <div className="action-stack">
                    <label>
                      <span>Update status</span>
                      <select
                        value={ticket.status}
                        onChange={(event) => onStatusChange(ticket.id, event.target.value)}
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ))}
                      </select>
                    </label>

                    <button type="button" className="ghost-button" onClick={() => onEdit(ticket)}>
                      <Pencil size={16} />
                      Edit ticket
                    </button>

                    <button type="button" className="ghost-button danger" onClick={() => onDelete(ticket.id)}>
                      <Trash2 size={16} />
                      Delete ticket
                    </button>
                  </div>
                ) : (
                  <p className="muted">
                    Requesters can monitor status, review history, and continue the ticket conversation through comments.
                  </p>
                )}
              </Panel>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function NotificationPanel({ open, onClose, items }) {
  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            className="sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.aside
            className="sheet"
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 28 }}
          >
            <div className="sheet-head">
              <div>
                <h3>Notifications</h3>
                <p className="muted">Latest activity across your visible tickets.</p>
              </div>

              <button type="button" className="icon-button" onClick={onClose}>
                <X size={16} />
              </button>
            </div>

            <div className="sheet-body">
              {items.length ? (
                items.map((item) => (
                  <div key={item.id} className="notice-card">
                    <div className="notice-icon">
                      <Bell size={15} />
                    </div>
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.message}</p>
                      <small>{formatDate(item.created_at || item.createdAt, { hour: "numeric", minute: "2-digit" })}</small>
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState title="No notifications yet" text="Recent system activity will appear here." />
              )}
            </div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}

function ReportsView({ stats, categoryRows, statusRows, onExport, onPrint }) {
  return (
    <div className="view-stack">
      <div className="report-grid">
        <StatCard title="Total tickets" value={stats.total} hint="Current database scope" icon={<FileText size={18} />} tone="blue" />
        <StatCard title="Open queue" value={stats.open} hint="Needs action" icon={<AlertTriangle size={18} />} tone="red" />
        <StatCard title="In progress" value={stats.inProgress} hint="Actively handled" icon={<Wrench size={18} />} tone="amber" />
        <StatCard title="Completed" value={stats.done} hint="Resolved or closed" icon={<CheckCircle2 size={18} />} tone="green" />
      </div>

      <div className="two-column">
        <Panel
          title="Status distribution"
          subtitle="Current lifecycle breakdown"
          action={
            <div className="inline-actions">
              <button type="button" className="ghost-button small" onClick={onPrint}>
                <Printer size={14} />
                Print
              </button>
              <button type="button" className="primary-button small" onClick={onExport}>
                <Download size={14} />
                Export CSV
              </button>
            </div>
          }
        >
          <div className="chart-list">
            {statusRows.map((row) => (
              <div key={row.label} className="chart-row">
                <div className="chart-label">
                  <span>{row.label}</span>
                  <strong>{row.value}</strong>
                </div>
                <div className="progress-track">
                  <div className={`progress-fill tone-${statusTone(row.label)}`} style={{ width: `${row.percent}%` }} />
                </div>
                <small>{row.percent}%</small>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Category distribution" subtitle="Current issue mix">
          {categoryRows.length ? (
            <div className="chart-list">
              {categoryRows.map((row) => (
                <div key={row.label} className="chart-row">
                  <div className="chart-label">
                    <span>{row.label}</span>
                    <strong>{row.value}</strong>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill tone-blue" style={{ width: `${row.percent}%` }} />
                  </div>
                  <small>{row.percent}%</small>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No report data yet" text="Reports will populate once tickets are submitted." />
          )}
        </Panel>
      </div>
    </div>
  );
}

function DashboardView({ stats, urgentTickets, technicianLoad, openTicket }) {
  return (
    <div className="view-stack">
      <div className="hero-card">
        <div className="hero-copy">
          <Badge tone="blue">Operations overview</Badge>
          <h3>Monitor support demand, technician assignment, and response risk from one workspace.</h3>
          <p>
            This interface now runs against a real database and authenticated user sessions, so ticket data,
            access control, and reporting are all tied to the backend instead of browser-local state.
          </p>
          <div className="hero-inline">
            <div>
              <strong>{stats.open}</strong>
              <span>open requests</span>
            </div>
            <div>
              <strong>{stats.inProgress}</strong>
              <span>active handling</span>
            </div>
            <div>
              <strong>{stats.breached}</strong>
              <span>response risk</span>
            </div>
          </div>
        </div>

        <div className="hero-grid">
          <StatCard title="Total" value={stats.total} hint="Visible records" icon={<Ticket size={18} />} tone="blue" />
          <StatCard title="Open" value={stats.open} hint="Awaiting action" icon={<AlertTriangle size={18} />} tone="red" />
          <StatCard title="In Progress" value={stats.inProgress} hint="Under active work" icon={<Wrench size={18} />} tone="amber" />
          <StatCard title="Completed" value={stats.done} hint="Resolved or closed" icon={<CheckCircle2 size={18} />} tone="green" />
        </div>
      </div>

      <div className="two-column">
        <Panel title="Technician load" subtitle="Current active queue per assignee">
          <div className="load-list">
            {technicianLoad.length ? (
              technicianLoad.map((tech) => (
                <div key={tech.id} className="load-item">
                  <div className="ticket-meta">
                    <strong>{tech.full_name}</strong>
                    <span>{tech.specialty}</span>
                  </div>
                  <div className="load-bar">
                    <div className="progress-track">
                      <div className="progress-fill tone-blue" style={{ width: `${tech.loadPercent}%` }} />
                    </div>
                    <small>{tech.active} active ticket(s)</small>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState title="No technicians configured" text="Add technician records in Supabase to enable assignment." />
            )}
          </div>
        </Panel>

        <Panel title="Priority watchlist" subtitle="Tickets needing fast response">
          {urgentTickets.length ? (
            <div className="quick-list">
              {urgentTickets.map((ticket) => (
                <button key={ticket.id} type="button" className="quick-ticket" onClick={() => openTicket(ticket)}>
                  <div>
                    <strong>{ticket.subject}</strong>
                    <span>{ticket.ticket_number} / {ticket.location}</span>
                  </div>
                  <Eye size={16} />
                </button>
              ))}
            </div>
          ) : (
            <EmptyState title="No urgent tickets" text="No critical or high-attention tickets in your current scope." />
          )}
        </Panel>
      </div>
    </div>
  );
}

function SettingsView({ onThemeToggle, theme, compactSidebar, setCompactSidebar, isAdmin }) {
  return (
    <div className="view-stack">
      <div className="two-column">
        <Panel title="Workspace" subtitle="Interface preferences for the current browser">
          <div className="settings-group">
            <button type="button" className="setting-card" onClick={onThemeToggle}>
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              <div>
                <strong>Theme mode</strong>
                <p>{theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}</p>
              </div>
            </button>

            <button
              type="button"
              className={`setting-card ${compactSidebar ? "is-active" : ""}`}
              onClick={() => setCompactSidebar((prev) => !prev)}
            >
              <Menu size={18} />
              <div>
                <strong>{compactSidebar ? "Compact navigation enabled" : "Expanded navigation enabled"}</strong>
                <p>Adjust sidebar density without changing application permissions.</p>
              </div>
            </button>
          </div>
        </Panel>

        <Panel title="Security posture" subtitle="Application-level protections currently expected">
          <div className="system-list">
            <div className="system-item">
                <Badge tone="green">Auth</Badge>
              <p>Email/password access is handled by Supabase Auth, not by client-only role selection.</p>
            </div>
            <div className="system-item">
              <Badge tone="blue">Authorization</Badge>
              <p>Database access is controlled by Row Level Security policies tied to the authenticated user.</p>
            </div>
            <div className="system-item">
                <Badge tone="amber">Role control</Badge>
              <p>Admin permissions come from the `profiles.role` field in the database, not from the UI.</p>
            </div>
            <div className="system-item">
              <Badge tone="red">Session policy</Badge>
              <p>Sessions are memory-only for tighter security, so refresh or tab close requires signing in again.</p>
            </div>
            <div className="system-item">
              <Badge tone="slate">Current role</Badge>
              <p>{isAdmin ? "Administrator access detected for this account." : "Requester access detected for this account."}</p>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function appTitle(view, editingTicket) {
  if (view === "dashboard") return "Operations Dashboard";
  if (view === "tickets") return "Ticket Queue";
  if (view === "my-tickets") return "My Tickets";
  if (view === "new") return editingTicket ? "Edit Ticket" : "Submit Ticket";
  if (view === "board") return "Workflow Board";
  if (view === "reports") return "Reports";
  return "Settings";
}

export default function App() {
  const [theme, setTheme] = useState("dark");
  const [compactSidebar, setCompactSidebar] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [authMode, setAuthMode] = useState("signin");
  const [authForm, setAuthForm] = useState(emptyAuthForm);
  const [authBusy, setAuthBusy] = useState(false);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [ticketForm, setTicketForm] = useState(emptyTicketForm);
  const [editingTicket, setEditingTicket] = useState(null);
  const [view, setView] = useState("dashboard");
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState(null);
  const [loadingApp, setLoadingApp] = useState(true);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [appError, setAppError] = useState("");
  const idleTimerRef = useRef(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    setPage(1);
  }, [search, filters, view]);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!hasSupabaseEnv) {
      setLoadingApp(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) {
        setAppError(error.message);
      }
      setSession(data.session ?? null);
      setLoadingApp(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!hasSupabaseEnv || !session?.user?.id) {
      if (idleTimerRef.current) {
        window.clearTimeout(idleTimerRef.current);
      }
      setProfile(null);
      setTickets([]);
      setTechnicians([]);
      setSelectedTicket(null);
      setEditingTicket(null);
      return;
    }

    loadWorkspace();
  }, [session?.user?.id]);

  async function loadWorkspace() {
    try {
      setLoadingTickets(true);
      setAppError("");

      const currentProfile = await loadProfile(session.user.id);
      const admin = currentProfile.role === "admin";
      const [techRows, ticketRows] = await Promise.all([
        loadTechnicians(),
        loadTickets(session.user.id, admin),
      ]);
      const ticketIds = ticketRows.map((ticket) => ticket.id);
      const [commentRows, activityRows] = await Promise.all([
        loadComments(ticketIds),
        loadActivity(ticketIds),
      ]);

      const enriched = enrichTickets(ticketRows, techRows, commentRows, activityRows);

      setProfile(currentProfile);
      setTechnicians(techRows);
      setTickets(enriched);
      setSelectedTicket((prev) =>
        prev ? enriched.find((ticket) => ticket.id === prev.id) || null : null
      );
      setTicketForm(emptyTicketForm);
      setEditingTicket(null);
    } catch (error) {
      setAppError(error.message || "Unable to load workspace data.");
    } finally {
      setLoadingTickets(false);
    }
  }

  function showToast(type, title, message) {
    setToast({ type, title, message });
  }

  async function forceSecureLogout(reasonMessage = "Your session has ended.") {
    if (idleTimerRef.current) {
      window.clearTimeout(idleTimerRef.current);
    }

    const { error } = await supabase.auth.signOut();
    if (error) {
      showToast("error", "Sign out failed", error.message);
      return;
    }

    setProfile(null);
    setTickets([]);
    setTechnicians([]);
    setSelectedTicket(null);
    setEditingTicket(null);
    setTicketForm(emptyTicketForm);
    setFilters(initialFilters);
    setSearch("");
    setCommentText("");
    showToast("info", "Signed out", reasonMessage);
  }

  useEffect(() => {
    if (!session) return undefined;

    const resetIdleTimer = () => {
      if (idleTimerRef.current) {
        window.clearTimeout(idleTimerRef.current);
      }

      idleTimerRef.current = window.setTimeout(() => {
        forceSecureLogout("You were signed out after 15 minutes of inactivity.");
      }, INACTIVITY_TIMEOUT_MS);
    };

    const activityEvents = [
      "mousemove",
      "mousedown",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];

    activityEvents.forEach((eventName) => {
      window.addEventListener(eventName, resetIdleTimer, { passive: true });
    });

    resetIdleTimer();

    return () => {
      activityEvents.forEach((eventName) => {
        window.removeEventListener(eventName, resetIdleTimer);
      });

      if (idleTimerRef.current) {
        window.clearTimeout(idleTimerRef.current);
      }
    };
  }, [session]);

  const isAdmin = profile?.role === "admin";

  const visibleTickets = useMemo(() => {
    if (view === "my-tickets") return tickets.filter((ticket) => ticket.requester_id === session?.user?.id);
    return tickets;
  }, [tickets, view, session?.user?.id]);

  const filteredTickets = useMemo(() => {
    let next = [...visibleTickets];

    if (filters.status !== "All") {
      next = next.filter((ticket) => ticket.status === filters.status);
    }

    if (filters.priority !== "All") {
      next = next.filter((ticket) => ticket.priority === filters.priority);
    }

    if (filters.category !== "All") {
      next = next.filter((ticket) => ticket.category === filters.category);
    }

    if (filters.assignee !== "All") {
      next = next.filter((ticket) => ticket.assigned_technician_id === filters.assignee);
    }

    if (search.trim()) {
      const query = search.toLowerCase();
      next = next.filter((ticket) =>
        [
          ticket.ticket_number,
          ticket.subject,
          ticket.description,
          ticket.requester_name,
          ticket.requester_email,
          ticket.department,
          ticket.location,
          ticket.category,
          ticket.technician?.full_name || "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(query)
      );
    }

    return next.sort((a, b) => {
      const urgencyDiff = b.urgencyScore - a.urgencyScore;
      if (urgencyDiff !== 0) return urgencyDiff;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [visibleTickets, filters, search]);

  const paginatedTickets = useMemo(() => {
    return filteredTickets.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  }, [filteredTickets, page]);

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / PAGE_SIZE));

  const stats = useMemo(() => {
    const open = tickets.filter((ticket) => ticket.status === "Open").length;
    const inProgress = tickets.filter((ticket) => ticket.status === "In Progress").length;
    const done = tickets.filter((ticket) => ["Resolved", "Closed"].includes(ticket.status)).length;
    const breached = tickets.filter((ticket) => ticket.isBreached).length;

    return {
      total: tickets.length,
      open,
      inProgress,
      done,
      breached,
    };
  }, [tickets]);

  const urgentTickets = useMemo(
    () =>
      [...tickets]
        .filter((ticket) => ticket.urgencyScore >= 5)
        .sort((a, b) => b.urgencyScore - a.urgencyScore)
        .slice(0, 5),
    [tickets]
  );

  const technicianLoad = useMemo(() => {
    const rows = technicians.map((tech) => {
      const active = tickets.filter(
        (ticket) =>
          ticket.assigned_technician_id === tech.id &&
          !["Resolved", "Closed"].includes(ticket.status)
      ).length;
      return {
        ...tech,
        active,
      };
    });

    const max = Math.max(...rows.map((item) => item.active), 1);
    return rows.map((item) => ({
      ...item,
      loadPercent: Math.round((item.active / max) * 100),
    }));
  }, [technicians, tickets]);

  const statusRows = useMemo(() => {
    const total = Math.max(tickets.length, 1);
    return statuses.map((status) => {
      const value = tickets.filter((ticket) => ticket.status === status).length;
      return {
        label: status,
        value,
        percent: Math.round((value / total) * 100),
      };
    });
  }, [tickets]);

  const categoryRows = useMemo(() => {
    const total = Math.max(tickets.length, 1);
    return categories
      .map((category) => {
        const value = tickets.filter((ticket) => ticket.category === category).length;
        return {
          label: category,
          value,
          percent: Math.round((value / total) * 100),
        };
      })
      .filter((row) => row.value > 0);
  }, [tickets]);

  const notifications = useMemo(() => {
    return tickets
      .flatMap((ticket) =>
        ticket.activity.slice(0, 2).map((item) => ({
          id: item.id,
          title: ticket.subject,
          message: item.message,
          created_at: item.created_at,
        }))
      )
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 10);
  }, [tickets]);

  const boardTickets = useMemo(() => {
    if (isAdmin) return tickets;
    return tickets.filter((ticket) => ticket.requester_id === session?.user?.id);
  }, [isAdmin, tickets, session?.user?.id]);

  async function handleAuthSubmit(event) {
    event.preventDefault();

    if (!authForm.email.trim() || !authForm.password.trim()) {
      showToast("error", "Incomplete credentials", "Provide both email and password.");
      return;
    }

    if (authMode === "signup") {
      if (!authForm.fullName.trim()) {
        showToast("error", "Missing full name", "Enter your full name before creating an account.");
        return;
      }

      if (authForm.password.length < 8) {
        showToast("error", "Weak password", "Use a password with at least 8 characters.");
        return;
      }

      if (authForm.password !== authForm.confirmPassword) {
        showToast("error", "Password mismatch", "The password confirmation does not match.");
        return;
      }
    }

    try {
      setAuthBusy(true);

      if (authMode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: authForm.email.trim(),
          password: authForm.password,
        });

        if (error) throw error;
        showToast("success", "Signed in", "Your secure session has started.");
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: authForm.email.trim(),
          password: authForm.password,
          options: {
            data: {
              full_name: authForm.fullName.trim(),
            },
          },
        });

        if (error) throw error;

        if (data.session) {
          showToast("success", "Account created", "Your account is ready to use.");
        } else {
          showToast(
            "info",
            "Check your email",
            "Your account was created. Complete email verification if your Supabase project requires it."
          );
        }
      }

      setAuthForm(emptyAuthForm);
    } catch (error) {
      showToast("error", "Authentication failed", error.message || "Unable to complete authentication.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    await forceSecureLogout("Your session has ended.");
  }

  function handleTicketFormChange(event) {
    const { name, value } = event.target;
    setTicketForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function resetTicketForm() {
    setEditingTicket(null);
    setTicketForm(emptyTicketForm);
  }

  function validateTicketForm() {
    return [
      ticketForm.department,
      ticketForm.location,
      ticketForm.subject,
      ticketForm.description,
    ].every((value) => value.trim());
  }

  async function handleTicketSubmit(event) {
    event.preventDefault();

    if (!validateTicketForm()) {
      showToast("error", "Incomplete form", "Complete all required ticket fields before saving.");
      return;
    }

    try {
      if (editingTicket) {
        if (!isAdmin) {
          showToast("error", "Access denied", "Only administrators can edit an existing ticket.");
          return;
        }

        const payload = {
          department: ticketForm.department.trim(),
          location: ticketForm.location.trim(),
          category: ticketForm.category,
          priority: ticketForm.priority,
          subject: ticketForm.subject.trim(),
          description: ticketForm.description.trim(),
          assigned_technician_id: ticketForm.assignedTechnicianId || null,
        };

        const { error } = await supabase
          .from("tickets")
          .update(payload)
          .eq("id", editingTicket.id);

        if (error) throw error;

        await loadWorkspace();
        resetTicketForm();
        setView("tickets");
        showToast("success", "Ticket updated", "The ticket has been updated in the database.");
        return;
      }

      const payload = {
        requester_id: session.user.id,
        department: ticketForm.department.trim(),
        location: ticketForm.location.trim(),
        category: ticketForm.category,
        priority: ticketForm.priority,
        subject: ticketForm.subject.trim(),
        description: ticketForm.description.trim(),
      };

      const { error } = await supabase.from("tickets").insert(payload);
      if (error) throw error;

      await loadWorkspace();
      resetTicketForm();
      setView(isAdmin ? "tickets" : "my-tickets");
      showToast("success", "Ticket submitted", "The support request has been recorded.");
    } catch (error) {
      showToast("error", "Save failed", error.message || "Unable to save the ticket.");
    }
  }

  async function handleDeleteTicket(ticketId) {
    if (!isAdmin) {
      showToast("error", "Access denied", "Only administrators can delete a ticket.");
      return;
    }

    if (!window.confirm("Delete this ticket permanently from the database?")) return;

    try {
      const { error } = await supabase.from("tickets").delete().eq("id", ticketId);
      if (error) throw error;

      if (selectedTicket?.id === ticketId) setSelectedTicket(null);
      if (editingTicket?.id === ticketId) resetTicketForm();
      await loadWorkspace();
      showToast("success", "Ticket deleted", "The ticket has been removed.");
    } catch (error) {
      showToast("error", "Delete failed", error.message || "Unable to delete the ticket.");
    }
  }

  function handleEditTicket(ticket) {
    if (!isAdmin) return;
    setEditingTicket(ticket);
    setTicketForm({
      department: ticket.department,
      location: ticket.location,
      category: ticket.category,
      priority: ticket.priority,
      subject: ticket.subject,
      description: ticket.description,
      assignedTechnicianId: ticket.assigned_technician_id || "",
    });
    setSelectedTicket(null);
    setView("new");
  }

  async function handleStatusChange(ticketId, nextStatus) {
    if (!isAdmin) {
      showToast("error", "Access denied", "Only administrators can update ticket status.");
      return;
    }

    try {
      const { error } = await supabase
        .from("tickets")
        .update({ status: nextStatus })
        .eq("id", ticketId);

      if (error) throw error;
      await loadWorkspace();
      showToast("info", "Status updated", `Ticket moved to ${nextStatus}.`);
    } catch (error) {
      showToast("error", "Status update failed", error.message || "Unable to update the ticket.");
    }
  }

  async function handleAddComment(ticketId) {
    if (!commentText.trim()) {
      showToast("error", "Empty comment", "Write a comment before posting.");
      return;
    }

    try {
      const { error } = await supabase.from("ticket_comments").insert({
        ticket_id: ticketId,
        author_id: session.user.id,
        message: commentText.trim(),
      });

      if (error) throw error;

      setCommentText("");
      await loadWorkspace();
      showToast("success", "Comment added", "The ticket conversation has been updated.");
    } catch (error) {
      showToast("error", "Comment failed", error.message || "Unable to add the comment.");
    }
  }

  function handleBoardDrop(status, ticketId) {
    if (!isAdmin || !ticketId) return;
    const current = tickets.find((ticket) => ticket.id === ticketId);
    if (!current || current.status === status) return;
    handleStatusChange(ticketId, status);
  }

  function handleExportCsv() {
    if (!filteredTickets.length) {
      showToast("error", "Nothing to export", "There are no tickets in the current filtered view.");
      return;
    }

    const headers = [
      "Ticket Number",
      "Subject",
      "Requester",
      "Requester Email",
      "Department",
      "Location",
      "Category",
      "Priority",
      "Status",
      "Assigned Technician",
      "Created At",
      "Due At",
    ];

    const rows = filteredTickets.map((ticket) => [
      ticket.ticket_number,
      ticket.subject,
      ticket.requester_name,
      ticket.requester_email,
      ticket.department,
      ticket.location,
      ticket.category,
      ticket.priority,
      ticket.status,
      ticket.technician?.full_name || "",
      formatDate(ticket.created_at, { hour: "numeric", minute: "2-digit" }),
      formatDate(ticket.due_at, { hour: "numeric", minute: "2-digit" }),
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\n");

    downloadBlob("campus-it-support-tickets.csv", csv, "text/csv;charset=utf-8;");
    showToast("success", "Export complete", "CSV export generated successfully.");
  }

  function handlePrintReport() {
    if (!tickets.length) {
      showToast("error", "No report data", "There are no tickets available to print.");
      return;
    }

    const html = `
      <html>
        <head>
          <title>Campus IT Support Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 32px; color: #122033; }
            h1, h2 { margin-bottom: 12px; }
            .meta { color: #5d6b82; margin-bottom: 24px; }
            .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 28px; }
            .card { border: 1px solid #d4deeb; border-radius: 14px; padding: 16px; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; }
            th, td { border: 1px solid #d4deeb; padding: 10px; text-align: left; font-size: 14px; }
            th { background: #eef4fb; }
            .section { margin-top: 24px; }
          </style>
        </head>
        <body>
          <h1>Campus IT Support Report</h1>
          <p class="meta">Generated on ${formatDate(new Date().toISOString(), { hour: "numeric", minute: "2-digit" })}</p>
          <div class="grid">
            <div class="card"><strong>Total Tickets</strong><br>${stats.total}</div>
            <div class="card"><strong>Open</strong><br>${stats.open}</div>
            <div class="card"><strong>In Progress</strong><br>${stats.inProgress}</div>
            <div class="card"><strong>Completed</strong><br>${stats.done}</div>
          </div>
          <div class="section">
            <h2>Recent Tickets</h2>
            <table>
              <thead>
                <tr>
                  <th>Ticket</th><th>Requester</th><th>Status</th><th>Priority</th><th>Department</th>
                </tr>
              </thead>
              <tbody>
                ${tickets
                  .slice(0, 10)
                  .map(
                    (ticket) => `
                      <tr>
                        <td>${ticket.ticket_number}</td>
                        <td>${ticket.requester_name}</td>
                        <td>${ticket.status}</td>
                        <td>${ticket.priority}</td>
                        <td>${ticket.department}</td>
                      </tr>
                    `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `;

    const reportWindow = window.open("", "_blank", "width=1100,height=820");
    if (!reportWindow) {
      showToast("error", "Popup blocked", "Allow popups in the browser to print the report.");
      return;
    }

    reportWindow.document.open();
    reportWindow.document.write(html);
    reportWindow.document.close();
    showToast("info", "Print opened", "The printable report has been opened.");
  }

  if (!hasSupabaseEnv) {
    return <SetupScreen />;
  }

  if (loadingApp) {
    return (
      <>
        <Toast toast={toast} onClose={() => setToast(null)} />
        <main className="auth-shell">
          <div className="auth-card">
            <LoadingBlock label="Checking session" />
          </div>
        </main>
      </>
    );
  }

  if (!session) {
    return (
      <>
        <Toast toast={toast} onClose={() => setToast(null)} />
        <AuthScreen
          mode={authMode}
          setMode={setAuthMode}
          form={authForm}
          setForm={setAuthForm}
          onSubmit={handleAuthSubmit}
          isSubmitting={authBusy}
        />
      </>
    );
  }

  return (
    <main className="app-shell">
      <Toast toast={toast} onClose={() => setToast(null)} />

      <NotificationPanel
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        items={notifications}
      />

      <TicketModal
        ticket={selectedTicket}
        onClose={() => {
          setSelectedTicket(null);
          setCommentText("");
        }}
        onEdit={handleEditTicket}
        onDelete={handleDeleteTicket}
        onStatusChange={handleStatusChange}
        onCommentSubmit={handleAddComment}
        commentText={commentText}
        setCommentText={setCommentText}
        isAdmin={isAdmin}
      />

      <AnimatePresence>
        {mobileNavOpen ? (
          <motion.div
            className="mobile-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileNavOpen(false)}
          />
        ) : null}
      </AnimatePresence>

      <aside className={`sidebar ${compactSidebar ? "is-compact" : ""} ${mobileNavOpen ? "is-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-badge">
            <ShieldCheck size={20} />
          </div>
          {!compactSidebar ? (
            <div>
              <strong>Campus IT Support</strong>
              <span>Service Management</span>
            </div>
          ) : null}
        </div>

        <nav className="sidebar-nav">
          <SidebarLink
            active={view === "dashboard"}
            icon={<LayoutDashboard size={18} />}
            label="Dashboard"
            compact={compactSidebar}
            onClick={() => {
              setView("dashboard");
              setMobileNavOpen(false);
            }}
          />
          <SidebarLink
            active={view === "tickets"}
            icon={<ClipboardList size={18} />}
            label="Ticket Queue"
            compact={compactSidebar}
            onClick={() => {
              setView("tickets");
              setMobileNavOpen(false);
            }}
          />
          <SidebarLink
            active={view === "my-tickets"}
            icon={<User size={18} />}
            label="My Tickets"
            compact={compactSidebar}
            onClick={() => {
              setView("my-tickets");
              setMobileNavOpen(false);
            }}
          />
          <SidebarLink
            active={view === "new"}
            icon={<Plus size={18} />}
            label="Submit Ticket"
            compact={compactSidebar}
            onClick={() => {
              setView("new");
              setMobileNavOpen(false);
            }}
          />
          <SidebarLink
            active={view === "board"}
            icon={<FolderKanban size={18} />}
            label="Board"
            compact={compactSidebar}
            onClick={() => {
              setView("board");
              setMobileNavOpen(false);
            }}
          />
          <SidebarLink
            active={view === "reports"}
            icon={<FileText size={18} />}
            label="Reports"
            compact={compactSidebar}
            onClick={() => {
              setView("reports");
              setMobileNavOpen(false);
            }}
          />
          <SidebarLink
            active={view === "settings"}
            icon={<Settings size={18} />}
            label="Settings"
            compact={compactSidebar}
            onClick={() => {
              setView("settings");
              setMobileNavOpen(false);
            }}
          />
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="avatar avatar-blue">
              {profile?.full_name?.slice(0, 1)?.toUpperCase() || "U"}
            </div>
            {!compactSidebar ? (
              <div>
                <strong>{profile?.full_name || session.user.email}</strong>
                <span>{isAdmin ? "Administrator" : "Requester"}</span>
              </div>
            ) : null}
          </div>

          <button type="button" className="ghost-button" onClick={handleLogout}>
            <LogOut size={16} />
            {!compactSidebar ? <span>Logout</span> : null}
          </button>
        </div>
      </aside>

      <section className="workspace">
        <Header
          title={appTitle(view, editingTicket)}
          subtitle={
            view === "dashboard"
              ? "Monitor queue health, assignee load, and response risk."
              : view === "tickets"
              ? "Search, filter, update, and review current support requests."
              : view === "my-tickets"
              ? "Track the requests created under your account."
              : view === "new"
              ? "Capture complete incident details for faster triage."
              : view === "board"
              ? "Move tickets across workflow stages."
              : view === "reports"
              ? "Generate a clean operational summary from live ticket data."
              : "Review workspace settings and application security posture."
          }
          onMenu={() => setMobileNavOpen(true)}
          onThemeToggle={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
          onNotifications={() => setNotificationsOpen((prev) => !prev)}
          theme={theme}
          notificationCount={notifications.length}
        />

        <div className="workspace-body">
          {appError ? (
            <Panel title="Connection Issue" subtitle="The workspace could not complete a database operation.">
              <p className="muted">{appError}</p>
              <div className="form-actions">
                <button type="button" className="primary-button" onClick={loadWorkspace}>
                  <LoaderCircle size={16} />
                  Retry
                </button>
              </div>
            </Panel>
          ) : null}

          <div className="workspace-actions">
            <div className="inline-badges">
              <Badge tone="blue">Supabase connected</Badge>
              <Badge tone="green">{isAdmin ? "Administrator" : "Requester"}</Badge>
              <Badge tone="slate">{tickets.length} total ticket(s)</Badge>
            </div>

            <div className="inline-actions">
              <button
                type="button"
                className="ghost-button"
                onClick={() => setCompactSidebar((prev) => !prev)}
              >
                <Menu size={16} />
                {compactSidebar ? "Expand nav" : "Compact nav"}
              </button>
              <button type="button" className="primary-button" onClick={handleExportCsv}>
                <Download size={16} />
                Export CSV
              </button>
            </div>
          </div>

          {loadingTickets ? <LoadingBlock label="Refreshing ticket data" /> : null}

          {!loadingTickets && (view === "tickets" || view === "my-tickets") ? (
            <>
              <QuickFilters
                filters={filters}
                setFilters={setFilters}
                search={search}
                setSearch={setSearch}
                technicians={technicians}
                isAdmin={isAdmin}
              />

              <TicketTable
                tickets={paginatedTickets}
                currentPage={page}
                totalPages={totalPages}
                onPageChange={setPage}
                onView={(ticket) => {
                  setSelectedTicket(ticket);
                  setCommentText("");
                }}
                onEdit={handleEditTicket}
                onDelete={handleDeleteTicket}
                onStatusChange={handleStatusChange}
                isAdmin={isAdmin}
              />
            </>
          ) : null}

          {!loadingTickets && view === "dashboard" ? (
            <DashboardView
              stats={stats}
              urgentTickets={urgentTickets}
              technicianLoad={technicianLoad}
              openTicket={(ticket) => {
                setSelectedTicket(ticket);
                setCommentText("");
              }}
            />
          ) : null}

          {!loadingTickets && view === "new" ? (
            <div className="two-column">
              <TicketForm
                form={ticketForm}
                onChange={handleTicketFormChange}
                onSubmit={handleTicketSubmit}
                onCancel={resetTicketForm}
                editingTicket={editingTicket}
                isAdmin={isAdmin}
                technicians={technicians}
              />

              <Panel title="Submission Standards" subtitle="Write tickets that can be routed and resolved quickly.">
                <div className="guide-list">
                  <div className="guide-item">
                    <Badge tone="blue">1</Badge>
                    <p>Use an exact subject line that identifies the affected service, room, or device.</p>
                  </div>
                  <div className="guide-item">
                    <Badge tone="blue">2</Badge>
                    <p>Include the location and department so IT can prioritize impact correctly.</p>
                  </div>
                  <div className="guide-item">
                    <Badge tone="blue">3</Badge>
                    <p>Choose the right priority level. Critical and high should reflect actual service disruption.</p>
                  </div>
                  <div className="guide-item">
                    <Badge tone="blue">4</Badge>
                    <p>Document follow-up findings in comments instead of replacing the original incident description.</p>
                  </div>
                </div>
              </Panel>
            </div>
          ) : null}

          {!loadingTickets && view === "board" ? (
            <div className="board-grid">
              {statuses.map((status) => (
                <BoardColumn
                  key={status}
                  title={status}
                  status={status}
                  tickets={boardTickets.filter((ticket) => ticket.status === status)}
                  onView={(ticket) => {
                    setSelectedTicket(ticket);
                    setCommentText("");
                  }}
                  onDrop={handleBoardDrop}
                  isAdmin={isAdmin}
                />
              ))}
            </div>
          ) : null}

          {!loadingTickets && view === "reports" ? (
            <ReportsView
              stats={stats}
              categoryRows={categoryRows}
              statusRows={statusRows}
              onExport={handleExportCsv}
              onPrint={handlePrintReport}
            />
          ) : null}

          {!loadingTickets && view === "settings" ? (
            <SettingsView
              onThemeToggle={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              theme={theme}
              compactSidebar={compactSidebar}
              setCompactSidebar={setCompactSidebar}
              isAdmin={isAdmin}
            />
          ) : null}
        </div>
      </section>
    </main>
  );
}
