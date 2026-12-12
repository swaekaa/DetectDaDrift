import { AppError } from '../utils/AppError.js';
import Project from '../models/Project.js';
import Snapshot from '../models/Snapshot.js';
import Scan from '../models/Scan.js';
import DriftFinding from '../models/DriftFinding.js';
import AuditLog from '../models/AuditLog.js';

export async function listProjects(ownerId) {
  return Project.find({ owner: ownerId }).sort({ createdAt: -1 }).lean();
}

export async function createProject(ownerId, data) {
  try {
    const project = await Project.create({ ...data, owner: ownerId });
    return project.toObject();
  } catch (err) {
    if (err && err.code === 11000) {
      throw new AppError('A project with this name already exists', 409, 'DUPLICATE_PROJECT_NAME');
    }
    throw err;
  }
}

export async function updateProject(projectId, data) {
  try {
    const project = await Project.findByIdAndUpdate(projectId, { $set: data }, {
      new: true,
      runValidators: true,
    }).lean();
    return project;
  } catch (err) {
    if (err && err.code === 11000) {
      throw new AppError('A project with this name already exists', 409, 'DUPLICATE_PROJECT_NAME');
    }
    throw err;
  }
}

export async function deleteProject(projectId) {
  await Promise.all([
    DriftFinding.deleteMany({ projectId }),
    Scan.deleteMany({ projectId }),
    Snapshot.deleteMany({ projectId }),
    AuditLog.deleteMany({ projectId }),
    Project.findByIdAndDelete(projectId),
  ]);
}
