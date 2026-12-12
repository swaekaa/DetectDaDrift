import { AppError } from '../utils/AppError.js';
import mongoose from 'mongoose';
import Project from '../models/Project.js';

export async function ownershipMiddleware(req, _res, next) {
  try {
    const { projectId } = req.params;
    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      return next(new AppError('Invalid project ID', 400, 'BAD_REQUEST'));
    }
    const project = await Project.findById(projectId).lean();
    if (!project) {
      return next(new AppError('Project not found', 404, 'NOT_FOUND'));
    }
    if (req.user._id.toString() !== project.owner.toString()) {
      return next(new AppError('Not authorized to access this project', 403, 'FORBIDDEN'));
    }
    req.project = project;
    next();
  } catch (err) {
    next(err);
  }
}

export { ownershipMiddleware as requireProjectOwnership };