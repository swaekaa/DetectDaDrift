import * as projectService from '../services/projectService.js';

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
    res.status(200).json({ success: true, data: project });
  } catch (err) {
    next(err);
  }
}

export async function deleteProject(req, res, next) {
  try {
    await projectService.deleteProject(req.project._id);
    res.status(200).json({ success: true, data: { message: 'Project deleted' } });
  } catch (err) {
    next(err);
  }
}
