import mongoose from 'mongoose';

const driftFindingSchema = new mongoose.Schema(
  {
    scanId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Scan',
      required: true,
      index: true,
    },
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    resourceId: {
      type: String,
      required: true,
    },
    resourceType: {
      type: String,
      required: true,
    },
    attributePath: {
      type: String,
      required: true,
    },
    changeType: {
      type: String,
      required: true,
      enum: [
        'resource_added',
        'resource_removed',
        'attribute_added',
        'attribute_removed',
        'attribute_modified',
        'type_mismatch',
        'unknown_value',
      ],
    },
    oldValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    newValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    severity: {
      type: String,
      required: true,
      enum: ['critical', 'high', 'medium', 'low', 'info'],
    },
    ruleId: {
      type: String,
      required: true,
    },
    explanation: {
      type: String,
      required: true,
    },
    recommendation: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['open', 'acknowledged', 'resolved', 'ignored'],
      default: 'open',
    },
  },
  {
    timestamps: true,
  }
);

driftFindingSchema.index({ scanId: 1, severity: 1 });
driftFindingSchema.index({ projectId: 1, severity: 1, createdAt: -1 });
driftFindingSchema.index({ scanId: 1, resourceId: 1 });

const DriftFinding = mongoose.model('DriftFinding', driftFindingSchema);

export default DriftFinding;

