import { useEffect, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  FolderGit2,
  Plus,
  Pencil,
  Trash2,
  ArrowRight,
  Search,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  listProjects,
  createProject,
  updateProject,
  deleteProject,
} from '../services/projectService.js';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ConfirmModal from '../components/ui/ConfirmModal.jsx';
import { formatDateTime, getApiErrorMessage } from '../utils/formatters.js';

const PROVIDERS = ['aws', 'gcp', 'azure', 'kubernetes', 'github', 'gitlab', 'docker'];
const ENVIRONMENTS = ['dev', 'staging', 'prod'];

const INITIAL_FORM = {
  name: '',
  description: '',
  provider: 'aws',
  environment: 'prod',
};

export default function Projects() {
  const { refreshWorkspaceMeta } = useOutletContext() || {};
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get('q') || '');

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setSearch(searchParams.get('q') || '');
  }, [searchParams]);

  async function loadProjects() {
    setLoading(true);
    setError('');
    try {
      const data = await listProjects();
      setProjects(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to fetch projects.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  function openCreateModal() {
    setEditingProject(null);
    setForm(INITIAL_FORM);
    setFormError('');
    setModalOpen(true);
  }

  function openEditModal(project) {
    setEditingProject(project);
    setForm({
      name: project.name,
      description: project.description || '',
      provider: project.provider,
      environment: project.environment,
    });
    setFormError('');
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setFormError('');
    setSaving(true);
    try {
      if (editingProject) {
        await updateProject(editingProject._id, form);
      } else {
        await createProject(form);
      }
      setModalOpen(false);
      await loadProjects();
      refreshWorkspaceMeta?.();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Failed to save project.'));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProject(deleteTarget._id);
      setDeleteTarget(null);
      await loadProjects();
      refreshWorkspaceMeta?.();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete project.'));
    } finally {
      setDeleting(false);
    }
  }

  const filtered = projects.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.provider.toLowerCase().includes(q) ||
      p.environment.toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Infrastructure Projects</h2>
          <p className="text-xs text-inkMuted">
            Isolate desired and observed snapshots, drift scans, and audit logs per stack.
          </p>
        </div>
      </div>

      {/* SnowUI Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-borderSubtle bg-surface px-3 py-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#95A4FC] px-3 py-1.5 text-xs font-semibold text-[#1C1C1C] hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Project</span>
          </button>
          <span className="text-xs text-inkMuted">
            {filtered.length} {filtered.length === 1 ? 'project' : 'projects'}
          </span>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-inkMuted" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              const val = e.target.value;
              setSearch(val);
              setSearchParams(val ? { q: val } : {}, { replace: true });
            }}
            placeholder="Filter projects..."
            className="w-48 rounded-lg border border-borderSubtle bg-canvas py-1.5 pl-8 pr-3 text-xs text-ink placeholder-inkMuted focus:border-inkMuted focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading projects..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title={projects.length === 0 ? 'No infrastructure projects yet' : 'No matching projects'}
          description={
            projects.length === 0
              ? 'Create your first project to start uploading Terraform (.tf) or JSON configuration snapshots.'
              : 'Try clearing or adjusting your search query.'
          }
          action={
            projects.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#95A4FC] px-3.5 py-2 text-xs font-semibold text-[#1C1C1C] hover:opacity-90"
              >
                <Plus className="h-4 w-4" />
                <span>Create First Project</span>
              </button>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => (
            <div
              key={project._id}
              className="flex flex-col justify-between rounded-2xl border border-borderSubtle bg-surface p-5 transition-colors hover:border-inkMuted/40"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to={`/projects/${project._id}`}
                    className="text-sm font-semibold text-ink hover:underline"
                  >
                    {project.name}
                  </Link>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(project)}
                      title="Edit project"
                      className="rounded-md p-1 text-inkMuted hover:bg-surfaceMuted hover:text-ink"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
                      title="Delete project"
                      className="rounded-md p-1 text-inkMuted hover:bg-surfaceMuted hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <span className="rounded-md bg-[#E3F5FF] px-2 py-0.5 font-mono text-[11px] font-medium uppercase text-[#1C1C1C]">
                    {project.provider}
                  </span>
                  <span className="rounded-md bg-[#E5ECF6] px-2 py-0.5 font-mono text-[11px] font-medium uppercase text-[#1C1C1C]">
                    {project.environment}
                  </span>
                </div>

                <p className="mt-3 line-clamp-2 text-xs text-inkMuted">
                  {project.description || 'No description provided.'}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-borderSubtle pt-3 text-xs">
                <span className="text-[11px] text-inkMuted">
                  {formatDateTime(project.createdAt)}
                </span>
                <Link
                  to={`/projects/${project._id}`}
                  className="inline-flex items-center gap-1 font-medium text-ink hover:underline"
                >
                  <span>Open</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-borderSubtle bg-surface p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-borderSubtle pb-3">
              <h3 className="text-sm font-semibold text-ink">
                {editingProject ? 'Edit Project' : 'Create Project'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-md p-1 text-inkMuted hover:bg-surfaceMuted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-400">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-inkMuted">Project Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="prod-aws-networking"
                  className="mt-1 w-full rounded-xl border border-borderSubtle bg-canvas px-3 py-2 text-sm text-ink focus:border-inkMuted focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-inkMuted">Provider</label>
                  <select
                    value={form.provider}
                    onChange={(e) => setForm((f) => ({ ...f, provider: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-borderSubtle bg-canvas px-3 py-2 text-sm text-ink focus:border-inkMuted focus:outline-none"
                  >
                    {PROVIDERS.map((p) => (
                      <option key={p} value={p}>
                        {p.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-inkMuted">Environment</label>
                  <select
                    value={form.environment}
                    onChange={(e) => setForm((f) => ({ ...f, environment: e.target.value }))}
                    className="mt-1 w-full rounded-xl border border-borderSubtle bg-canvas px-3 py-2 text-sm text-ink focus:border-inkMuted focus:outline-none"
                  >
                    {ENVIRONMENTS.map((env) => (
                      <option key={env} value={env}>
                        {env.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-inkMuted">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Optional context about this infrastructure stack..."
                  className="mt-1 w-full rounded-xl border border-borderSubtle bg-canvas px-3 py-2 text-sm text-ink focus:border-inkMuted focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-borderSubtle bg-canvas px-3.5 py-1.5 text-xs font-medium text-ink hover:bg-surfaceMuted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#95A4FC] px-4 py-1.5 text-xs font-semibold text-[#1C1C1C] hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingProject ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Deleting "${deleteTarget?.name}" will permanently delete all associated snapshots, scans, drift findings, and project audit logs.`}
        confirmLabel="Delete Project"
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
