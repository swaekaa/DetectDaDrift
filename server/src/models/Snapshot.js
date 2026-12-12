import mongoose from 'mongoose';

const snapshotSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    version: {
      type: Number,
      required: true,
      min: 1,
    },
    label: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    sourceType: {
      type: String,
      required: true,
      enum: ['desired', 'observed'],
    },
    ingestionOrigin: {
      type: String,
      required: true,
      enum: ['uploaded_hcl', 'uploaded_json', 'pasted_hcl', 'pasted_json', 'simulated_observed'],
    },
    format: {
      type: String,
      required: true,
      enum: ['hcl', 'tf_json', 'canonical_json'],
    },
    originalFilename: {
      type: String,
      trim: true,
      default: '',
    },
    rawSizeBytes: {
      type: Number,
      required: true,
      min: 0,
      max: 2 * 1024 * 1024,
    },
    contentHash: {
      type: String,
      required: true,
    },
    normalizedConfiguration: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    resourceCount: {
      type: Number,
      required: true,
      min: 0,
    },
    parseWarnings: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

snapshotSchema.index({ projectId: 1, version: -1 }, { unique: true });
snapshotSchema.index({ projectId: 1, sourceType: 1, createdAt: -1 });

// Snapshots are immutable records; reject update operations
function blockSnapshotMutation() {
  throw new Error('Snapshots are immutable and cannot be modified');
}
snapshotSchema.pre('findOneAndUpdate', blockSnapshotMutation);
snapshotSchema.pre('updateOne', blockSnapshotMutation);
snapshotSchema.pre('updateMany', blockSnapshotMutation);

const Snapshot = mongoose.model('Snapshot', snapshotSchema);

export default Snapshot;

