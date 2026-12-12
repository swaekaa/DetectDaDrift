import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner is required'],
    },
    provider: {
      type: String,
      required: [true, 'Provider is required'],
      enum: ['aws', 'gcp', 'azure', 'kubernetes', 'github', 'gitlab', 'docker'],
    },
    environment: {
      type: String,
      required: [true, 'Environment is required'],
      enum: ['dev', 'staging', 'prod'],
    },
  },
  {
    timestamps: true,
  }
);

projectSchema.index({ owner: 1, name: 1 }, { unique: true });

const Project = mongoose.model('Project', projectSchema);

export default Project;
