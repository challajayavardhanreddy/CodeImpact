import mongoose from 'mongoose'
import { types, relations, levels } from '../../../shared/domain.js'
const { Schema, model } = mongoose
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true, immutable: true })
const required = { type: String, trim: true, required: true }
const choice = (values) => ({ ...required, enum: values })
const owned = { owner: ref('User'), project: ref('Project') }
const options = { timestamps: true, versionKey: false }
const user = new Schema(
  {
    name: required,
    email: { ...required, lowercase: true, unique: true },
    passwordHash: { ...required, select: false },
  },
  options,
)
const project = new Schema(
  { owner: ref('User'), name: required, description: String, stack: String, github: String },
  options,
)
project.index({ owner: 1, updatedAt: -1 })
const component = new Schema(
  {
    ...owned,
    name: required,
    key: { ...required, select: false },
    type: choice(types),
    description: String,
    technology: String,
    filePath: String,
    criticality: choice(levels),
  },
  options,
)
component.index({ project: 1, key: 1 }, { unique: true })
component.index({ owner: 1, project: 1 })
const dependency = new Schema(
  { ...owned, source: ref('Component'), target: ref('Component'), type: choice(relations) },
  options,
)
dependency.index({ project: 1, source: 1, target: 1 }, { unique: true })
dependency.index({ owner: 1, project: 1, target: 1 })
// Only summary fields are indexed. Reports are append-only through the API.
const analysis = new Schema(
  {
    ...owned,
    componentName: { ...required, immutable: true },
    level: { ...choice(levels), immutable: true },
    score: { type: Number, required: true, min: 0, max: 100, immutable: true },
    affected: { type: Number, required: true, immutable: true },
    snapshot: { type: Schema.Types.Mixed, required: true, immutable: true },
  },
  options,
)
analysis.index({ owner: 1, project: 1, createdAt: -1 })
analysis.index({ owner: 1, createdAt: -1 })
export const User = model('User', user)
export const Project = model('Project', project)
export const Component = model('Component', component)
export const Dependency = model('Dependency', dependency)
export const Analysis = model('Analysis', analysis)
export async function connect(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 7000 })
  await Promise.all([User, Project, Component, Dependency, Analysis].map((m) => m.init()))
}
