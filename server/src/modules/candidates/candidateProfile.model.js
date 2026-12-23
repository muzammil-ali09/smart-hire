import mongoose from 'mongoose';

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, trim: true, maxlength: 200 },
    degree: { type: String, trim: true, maxlength: 150, default: '' },
    fieldOfStudy: { type: String, trim: true, maxlength: 150, default: '' },
    startDate: { type: String, trim: true, maxlength: 40, default: '' },
    endDate: { type: String, trim: true, maxlength: 40, default: '' },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
  },
  { _id: false }
);

const experienceSchema = new mongoose.Schema(
  {
    company: { type: String, trim: true, maxlength: 200 },
    title: { type: String, trim: true, maxlength: 150 },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    startDate: { type: String, trim: true, maxlength: 40, default: '' },
    endDate: { type: String, trim: true, maxlength: 40, default: '' },
    isCurrent: { type: Boolean, default: false },
    highlights: { type: [String], default: [] },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 1500, default: '' },
    technologies: { type: [String], default: [] },
    url: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { _id: false }
);

const cvSchema = new mongoose.Schema(
  {
    fileKey: { type: String, default: null },
    originalName: { type: String, default: null },
    mimeType: { type: String, default: null },
    sizeBytes: { type: Number, default: null },
    sha256: { type: String, default: null },
    uploadedAt: { type: Date, default: null },
  },
  { _id: false }
);

const parsedResumeSchema = new mongoose.Schema(
  {
    sourceFileKey: { type: String, default: null },
    status: {
      type: String,
      enum: ['none', 'draft_ready', 'confirmed'],
      default: 'none',
    },
    data: { type: mongoose.Schema.Types.Mixed, default: null },
    confirmedAt: { type: Date, default: null },
    confirmedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedAt: { type: Date, default: null },
  },
  { _id: false }
);

const candidateProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    headline: { type: String, trim: true, maxlength: 200, default: '' },
    summary: { type: String, trim: true, maxlength: 3000, default: '' },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    linkedinUrl: { type: String, trim: true, maxlength: 300, default: '' },
    portfolioUrl: { type: String, trim: true, maxlength: 300, default: '' },
    githubUrl: { type: String, trim: true, maxlength: 300, default: '' },
    yearsOfExperience: { type: Number, min: 0, max: 60, default: 0 },
    skills: { type: [String], default: [] },
    education: { type: [educationSchema], default: [] },
    experience: { type: [experienceSchema], default: [] },
    projects: { type: [projectSchema], default: [] },
    cv: { type: cvSchema, default: () => ({}) },
    parsedResume: { type: parsedResumeSchema, default: () => ({ status: 'none' }) },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

candidateProfileSchema.index({ 'cv.fileKey': 1 }, { sparse: true });

export const CandidateProfile = mongoose.model(
  'CandidateProfile',
  candidateProfileSchema,
  'candidate_profiles'
);
