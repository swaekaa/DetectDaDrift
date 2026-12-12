import mongoose from 'mongoose';

const scanSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    desiredSnapshotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Snapshot',
      required: true,
    },
    observedSnapshotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Snapshot',
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    summary: {
      totalFindings: { type: Number, default: 0 },
      resourcesCompared: { type: Number, default: 0 },
      addedResources: { type: Number, default: 0 },
      removedResources: { type: Number, default: 0 },
      modifiedResources: { type: Number, default: 0 },
      unchangedResources: { type: Number, default: 0 },
      bySeverity: {
        critical: { type: Number, default: 0 },
        high: { type: Number, default: 0 },
        medium: { type: Number, default: 0 },
        low: { type: Number, default: 0 },
        info: { type: Number, default: 0 },
      },
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: {
      type: Date,
    },
    durationMs: {
      type: Number,
    },
    error: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

scanSchema.index({ projectId: 1, createdAt: -1 });
scanSchema.index({ triggeredBy: 1, createdAt: -1 });

const Scan = mongoose.model('Scan', scanSchema);

export default Scan;

