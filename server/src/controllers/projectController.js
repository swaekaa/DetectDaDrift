import * as projectService from '../services/projectService.js';
import { recordAuditLog } from '../services/auditService.js';

export async function listProjects(req, res, next) {
  try {
    const projects = await projectService.listProjects(req.user._id);
    res.status(200).json({ success: true, data: projects });
  } catch (err) {
    next(err);
  }
}

export async function createProject(req, res, next) {
  try {
    const project = await projectService.createProject(req.user._id, req.body);
    await recordAuditLog({
      userId: req.user._id,
      projectId: project._id,
      action: 'PROJECT_CREATED',
      entityType: 'project',
      entityId: project._id,
      metadata: { name: project.name, provider: project.provider, environment: project.environment },
    });
    res.status(201).json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
}

export async function getProject(req, res) {
  res.status(200).json({ success: true, data: req.project });
}

export async function updateProject(req, res, next) {
  try {
    const project = await projectService.updateProject(req.project._id, req.body);
    await recordAuditLog({
      userId: req.user._id,
      projectId: project._id,
      action: 'PROJECT_UPDATED',
      entityType: 'project',
      entityId: project._id,
      metadata: { updatedFields: Object.keys(req.body) },
    });
    res.status(200).json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
}

export async function deleteProject(req, res, next) {
  try {
    const projectName = req.project.name;
    const projectId = req.project._id;
    await projectService.deleteProject(projectId);
    await recordAuditLog({
      userId: req.user._id,
      projectId: null,
      action: 'PROJECT_DELETED',
      entityType: 'project',
      entityId: projectId,
      metadata: { name: projectName },
    });
    res.status(200).json({ success: true, data: { message: 'Project deleted' } });
  } catch (err) {
    next(err);
  }
}
