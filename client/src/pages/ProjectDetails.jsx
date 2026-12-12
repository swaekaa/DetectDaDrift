import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Upload,
  Play,
  FileCode2,
  Eye,
  X,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { getProject } from '../services/projectService.js';
import {
  listProjectSnapshots,
  uploadSnapshotFile,
  createSnapshotFromContent,
  getSnapshot,
} from '../services/snapshotService.js';
import { createScan, listProjectScans } from '../services/scanService.js';
import { listProjectAuditLogs } from '../services/auditService.js';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { formatBytes, formatDateTime, getApiErrorMessage } from '../utils/formatters.js';

const SAMPLE_DESIRED_HCL = `resource "aws_db_instance" "orders" {
  instance_class      = "db.t3.small"
  publicly_accessible = false
  storage_encrypted   = true
}

resource "aws_instance" "web" {
  instance_type = "t3.micro"
  monitoring    = true
  tags = {
    Env   = "prod"
    Owner = "platform"
  }
}`;

const SAMPLE_OBSERVED_HCL = `resource "aws_db_instance" "orders" {
  instance_class      = "db.t3.small"
  publicly_accessible = true
  storage_encrypted   = true
}

resource "aws_instance" "web" {
  instance_type = "t3.large"
  monitoring    = false
  tags = {
    Env   = "prod"
    Owner = "hotfix-user"
  }
}

resource "aws_iam_role" "debug_temp" {
  name = "emergency-debug-role"
}`;

export default function ProjectDetails() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { refreshWorkspaceMeta } = useOutletContext() || {};

  const [project, setProject] = useState(null);
  const [snapshots, setSnapshots] = useState([]);
  const [scans, setScans] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');

  const [uploadMode, setUploadMode] = useState('paste');
  const [sourceType, setSourceType] = useState('desired');
  const [format, setFormat] = useState('hcl');
  const [label, setLabel] = useState('');
  const [content, setContent] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState(null);

  const [desiredSnapshotId, setDesiredSnapshotId] = useState('');
  const [observedSnapshotId, setObservedSnapshotId] = useState('');
  const [runningScan, setRunningScan] = useState(false);
  const [scanError, setScanError] = useState('');

  const [inspectedSnapshot, setInspectedSnapshot] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);

  const loadWorkspace = useCallback(async () => {
    setPageError('');
    try {
      const [proj, snapRes, scanRes, auditRes] = await Promise.all([
        getProject(projectId),
        listProjectSnapshots(projectId, { limit: 50 }),
        listProjectScans(projectId, { limit: 20 }),
        listProjectAuditLogs(projectId, { limit: 20 }),
      ]);
      const snapList = snapRes.data || [];
      setProject(proj);
      setSnapshots(snapList);
      setScans(scanRes.data || []);
      setAuditLogs(auditRes.data || []);

      const latestDesired = snapList.find((s) => s.sourceType === 'desired');
      const latestObserved = snapList.find((s) => s.sourceType === 'observed');
      setDesiredSnapshotId((prev) => prev || latestDesired?._id || '');
      setObservedSnapshotId((prev) => prev || latestObserved?._id || '');
    } catch (err) {
      setPageError(getApiErrorMessage(err, 'Failed to load project workspace.'));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  async function handleUploadSnapshot(e) {
    e.preventDefault();
    setUploadFeedback(null);
    setUploading(true);

    try {
      let created;
      if (uploadMode === 'file') {
        if (!file) {
          throw new Error('Please choose a .tf or .json file to upload.');
        }
        const fd = new FormData();
        fd.append('sourceType', sourceType);
        fd.append('format', format);
        if (label.trim()) fd.append('label', label.trim());
        fd.append('file', file);
        created = await uploadSnapshotFile(projectId, fd);
      } else {
        created = await createSnapshotFromContent(projectId, {
          sourceType,
          format,
          label: label.trim(),
          content,
        });
      }

      setUploadFeedback({
        type: 'success',
        text: `Snapshot v${created.version} (${created.sourceType}) ingested — ${created.resourceCount} resources normalized.`,
      });
      setLabel('');
      setFile(null);

      if (created.sourceType === 'desired') setDesiredSnapshotId(created._id);
      if (created.sourceType === 'observed') setObservedSnapshotId(created._id);
      await loadWorkspace();
      refreshWorkspaceMeta?.();
    } catch (err) {
      setUploadFeedback({
        type: 'error',
        text: getApiErrorMessage(err, 'Failed to ingest snapshot.'),
      });
    } finally {
      setUploading(false);
    }
  }

  async function handleRunScan(e) {
    e.preventDefault();
    setScanError('');
    if (!desiredSnapshotId || !observedSnapshotId) {
      setScanError('Select both a Desired snapshot and an Observed snapshot.');
      return;
    }
    if (desiredSnapshotId === observedSnapshotId) {
      setScanError('Desired and Observed snapshots must be different versions.');
      return;
    }

    setRunningScan(true);
    try {
      const scan = await createScan(projectId, { desiredSnapshotId, observedSnapshotId });
      refreshWorkspaceMeta?.();
      navigate(`/scans/${scan._id}`);
    } catch (err) {
      setScanError(getApiErrorMessage(err, 'Failed to run drift scan.'));
    } finally {
      setRunningScan(false);
    }
  }

  async function handleInspectSnapshot(snapshotId) {
    setInspectLoading(true);
    try {
      const full = await getSnapshot(snapshotId);
      setInspectedSnapshot(full);
    } catch (err) {
      setPageError(getApiErrorMessage(err, 'Unable to load snapshot details.'));
    } finally {
      setInspectLoading(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading project workspace..." />;

  if (pageError && !project) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-inkMuted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Projects</span>
        </Link>
        <div className="flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{pageError}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-inkMuted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Projects</span>
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-semibold text-ink">{project.name}</h2>
            <span className="rounded-md bg-[#E3F5FF] px-2 py-0.5 font-mono text-[11px] font-medium uppercase text-[#1C1C1C]">
              {project.provider}
            </span>
            <span className="rounded-md bg-[#E5ECF6] px-2 py-0.5 font-mono text-[11px] font-medium uppercase text-[#1C1C1C]">
              {project.environment}
            </span>
          </div>
          {project.description && (
            <p className="mt-1 text-xs text-inkMuted">{project.description}</p>
          )}
        </div>

        <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-500">
          Snapshot Comparison Mode — Observed configs represent uploaded/simulated states, not live cloud polling.
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-2xl border border-borderSubtle bg-surface p-5 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-borderSubtle pb-3">
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-[#95A4FC]" />
              <h3 className="text-sm font-semibold text-ink">
                Upload Configuration Snapshot
              </h3>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setUploadMode('paste');
                  setSourceType('desired');
                  setFormat('hcl');
                  setLabel('v-desired-demo');
                  setContent(SAMPLE_DESIRED_HCL);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-borderSubtle bg-canvas px-2.5 py-1 text-[11px] text-ink hover:bg-surfaceMuted"
              >
                <Sparkles className="h-3 w-3" />
                <span>Sample Desired .tf</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadMode('paste');
                  setSourceType('observed');
                  setFormat('hcl');
                  setLabel('v-observed-demo');
                  setContent(SAMPLE_OBSERVED_HCL);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-borderSubtle bg-canvas px-2.5 py-1 text-[11px] text-ink hover:bg-surfaceMuted"
              >
                <Sparkles className="h-3 w-3" />
                <span>Sample Observed .tf</span>
              </button>
            </div>
          </div>

          {uploadFeedback && (
            <div
              className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-xs ${
                uploadFeedback.type === 'success'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-400'
              }`}
            >
              {uploadFeedback.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{uploadFeedback.text}</span>
            </div>
          )}

          <form onSubmit={handleUploadSnapshot} className="mt-4 space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-inkMuted">Snapshot Role</label>
                <select
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-borderSubtle bg-canvas px-2.5 py-2 text-xs text-ink focus:border-inkMuted focus:outline-none"
                >
                  <option value="desired">Desired (IaC Baseline)</option>
                  <option value="observed">Observed (Actual / Simulated)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-inkMuted">Format</label>
                <select
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-borderSubtle bg-canvas px-2.5 py-2 text-xs text-ink focus:border-inkMuted focus:outline-none"
                >
                  <option value="hcl">Terraform HCL (.tf)</option>
                  <option value="tf_json">Terraform JSON (.tf.json)</option>
                  <option value="canonical_json">Canonical JSON</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-inkMuted">Label (optional)</label>
                <input
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="e.g. main-branch"
                  className="mt-1 w-full rounded-xl border border-borderSubtle bg-canvas px-2.5 py-2 text-xs text-ink focus:border-inkMuted focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setUploadMode('paste')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  uploadMode === 'paste'
                    ? 'bg-surfaceMuted text-ink'
                    : 'bg-canvas text-inkMuted hover:text-ink'
                }`}
              >
                Paste Configuration
              </button>
              <button
                type="button"
                onClick={() => setUploadMode('file')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  uploadMode === 'file'
                    ? 'bg-surfaceMuted text-ink'
                    : 'bg-canvas text-inkMuted hover:text-ink'
                }`}
              >
                Upload .tf / .json File
              </button>
            </div>

            {uploadMode === 'paste' ? (
              <textarea
                rows={8}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder='resource "aws_instance" "web" {&#10;  instance_type = "t3.micro"&#10;}'
                className="w-full rounded-xl border border-borderSubtle bg-canvas p-3 font-mono text-xs text-ink placeholder-inkMuted focus:border-inkMuted focus:outline-none"
              />
            ) : (
              <div className="rounded-xl border border-dashed border-borderSubtle bg-canvas p-5 text-center">
                <input
                  type="file"
                  accept=".tf,.json"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="mx-auto block text-xs text-ink file:mr-3 file:rounded-lg file:border-0 file:bg-[#95A4FC] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#1C1C1C]"
                />
                <p className="mt-2 text-[11px] text-inkMuted">
                  Max size 2 MB. Accepted extensions: .tf, .tf.json, .json
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#95A4FC] px-4 py-2 text-xs font-semibold text-[#1C1C1C] hover:opacity-90 disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? 'Parsing & Saving...' : 'Save Immutable Snapshot'}</span>
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-borderSubtle bg-surface p-5 lg:col-span-2">
          <div className="flex items-center gap-2 border-b border-borderSubtle pb-3">
            <Play className="h-4 w-4 text-emerald-500" />
            <h3 className="text-sm font-semibold text-ink">Run Drift Scan</h3>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-inkMuted">
            Select a Desired baseline snapshot and an Observed snapshot to execute deterministic structural drift comparison and security risk classification.
          </p>

          {scanError && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-400">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{scanError}</span>
            </div>
          )}

          <form onSubmit={handleRunScan} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-inkMuted">
                Desired Snapshot (Baseline)
              </label>
              <select
                value={desiredSnapshotId}
                onChange={(e) => setDesiredSnapshotId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-borderSubtle bg-canvas px-2.5 py-2 text-xs text-ink focus:border-inkMuted focus:outline-none"
              >
                <option value="">Select desired snapshot...</option>
                {snapshots.map((s) => (
                  <option key={s._id} value={s._id}>
                    v{s.version} [{s.sourceType}] {s.label ? `- ${s.label}` : ''} ({s.resourceCount} res)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-inkMuted">
                Observed Snapshot (Target)
              </label>
              <select
                value={observedSnapshotId}
                onChange={(e) => setObservedSnapshotId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-borderSubtle bg-canvas px-2.5 py-2 text-xs text-ink focus:border-inkMuted focus:outline-none"
              >
                <option value="">Select observed snapshot...</option>
                {snapshots.map((s) => (
                  <option key={s._id} value={s._id}>
                    v{s.version} [{s.sourceType}] {s.label ? `- ${s.label}` : ''} ({s.resourceCount} res)
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={runningScan || snapshots.length < 2}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#BAEDBD] px-4 py-2 text-xs font-semibold text-[#1C1C1C] hover:opacity-90 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{runningScan ? 'Analyzing Drift...' : 'Execute Drift Scan'}</span>
            </button>
          </form>
        </section>
      </div>

      <section className="rounded-2xl border border-borderSubtle bg-surface p-5">
        <div className="mb-4 flex items-center gap-2">
          <FileCode2 className="h-4 w-4 text-[#B1E3FF]" />
          <h3 className="text-sm font-semibold text-ink">
            Immutable Snapshot History ({snapshots.length})
          </h3>
        </div>

        {snapshots.length === 0 ? (
          <EmptyState
            icon={FileCode2}
            title="No snapshots uploaded yet"
            description="Use the form above (or click Sample Desired / Sample Observed) to create your first configuration snapshot."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-borderSubtle text-[11px] font-medium text-inkMuted">
                <tr>
                  <th className="py-2.5 pr-4">Version</th>
                  <th className="py-2.5 pr-4">Role</th>
                  <th className="py-2.5 pr-4">Origin / Format</th>
                  <th className="py-2.5 pr-4">Label</th>
                  <th className="py-2.5 pr-4">Resources</th>
                  <th className="py-2.5 pr-4">SHA-256</th>
                  <th className="py-2.5 pr-4">Created</th>
                  <th className="py-2.5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle">
                {snapshots.map((snap) => (
                  <tr key={snap._id} className="hover:bg-surfaceMuted/50">
                    <td className="py-2.5 pr-4 font-mono font-semibold text-ink">
                      v{snap.version}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-md px-2 py-0.5 font-medium capitalize ${
                          snap.sourceType === 'desired'
                            ? 'bg-[#BAEDBD] text-[#1C1C1C]'
                            : 'bg-[#E5ECF6] text-[#1C1C1C]'
                        }`}
                      >
                        {snap.sourceType}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-inkMuted">
                      {snap.ingestionOrigin} ({snap.format})
                    </td>
                    <td className="py-2.5 pr-4 text-ink">{snap.label || '—'}</td>
                    <td className="py-2.5 pr-4 font-mono text-ink">{snap.resourceCount}</td>
                    <td className="py-2.5 pr-4 font-mono text-inkMuted">
                      {snap.contentHash?.slice(0, 12)}… ({formatBytes(snap.rawSizeBytes)})
                    </td>
                    <td className="py-2.5 pr-4 text-inkMuted">
                      {formatDateTime(snap.createdAt)}
                    </td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleInspectSnapshot(snap._id)}
                        disabled={inspectLoading}
                        className="inline-flex items-center gap-1 rounded-lg border border-borderSubtle bg-canvas px-2 py-1 text-ink hover:bg-surfaceMuted"
                      >
                        <Eye className="h-3 w-3" />
                        <span>View AST</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-borderSubtle bg-surface p-5">
          <h3 className="mb-3 text-sm font-semibold text-ink">
            Project Scans ({scans.length})
          </h3>
          {scans.length === 0 ? (
            <p className="text-xs text-inkMuted">No scans executed for this project yet.</p>
          ) : (
            <div className="divide-y divide-borderSubtle">
              {scans.map((scan) => (
                <Link
                  key={scan._id}
                  to={`/scans/${scan._id}`}
                  className="flex items-center justify-between py-2.5 text-xs hover:bg-surfaceMuted/40"
                >
                  <div>
                    <p className="font-mono text-ink">
                      v{scan.desiredSnapshotId?.version ?? '?'} → v{scan.observedSnapshotId?.version ?? '?'}
                    </p>
                    <p className="text-[11px] text-inkMuted">
                      {formatDateTime(scan.completedAt || scan.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-ink">
                      {scan.summary?.totalFindings ?? 0} findings
                    </span>
                    {(scan.summary?.bySeverity?.critical ?? 0) > 0 && (
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-400">
                        {scan.summary.bySeverity.critical}C
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-borderSubtle bg-surface p-5">
          <h3 className="mb-3 text-sm font-semibold text-ink">
            Recent Project Audit Events ({auditLogs.length})
          </h3>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-inkMuted">No audit events recorded yet.</p>
          ) : (
            <div className="divide-y divide-borderSubtle">
              {auditLogs.slice(0, 8).map((log) => (
                <div key={log._id} className="flex items-center justify-between py-2.5 text-xs">
                  <span className="font-mono text-ink">{log.action}</span>
                  <span className="text-[11px] text-inkMuted">
                    {formatDateTime(log.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {inspectedSnapshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-borderSubtle bg-surface p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-borderSubtle pb-3">
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Snapshot v{inspectedSnapshot.version} ({inspectedSnapshot.sourceType})
                </h3>
                <p className="font-mono text-[11px] text-inkMuted">
                  SHA-256: {inspectedSnapshot.contentHash}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedSnapshot(null)}
                className="rounded-lg p-1 text-inkMuted hover:bg-surfaceMuted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {inspectedSnapshot.parseWarnings?.length > 0 && (
              <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-500">
                <p className="font-semibold">Parse Warnings:</p>
                <ul className="mt-1 list-disc pl-4">
                  {inspectedSnapshot.parseWarnings.map((w, idx) => (
                    <li key={idx} className="font-mono text-[11px]">{w}</li>
                  ))}
                </ul>
              </div>
            )}

            <pre className="mt-4 max-h-[55vh] overflow-auto rounded-xl border border-borderSubtle bg-canvas p-4 font-mono text-xs text-ink">
              {JSON.stringify(inspectedSnapshot.normalizedConfiguration, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
