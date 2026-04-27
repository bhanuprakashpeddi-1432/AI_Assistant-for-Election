import Workflow from '../models/Workflow.js';
import WorkflowStep from '../models/WorkflowStep.js';
import UserProgress from '../models/UserProgress.js';
import logger from '../config/logger.js';

/**
 * Get all active workflows, optionally filtered by role.
 */
export const getWorkflows = async (role) => {
  const filter = { isActive: true };
  if (role && role !== 'admin') {
    filter.$or = [{ targetRole: role }, { targetRole: 'all' }];
  }

  const workflows = await Workflow.find(filter)
    .populate('electionId', 'name status electionDay')
    .lean();

  return workflows;
};

/**
 * Get a single workflow with all its steps.
 */
export const getWorkflowWithSteps = async (workflowId) => {
  const workflow = await Workflow.findById(workflowId)
    .populate('electionId', 'name status electionDay')
    .lean();

  if (!workflow) {
    const error = new Error('Workflow not found.');
    error.status = 404;
    throw error;
  }

  const steps = await WorkflowStep.find({ workflowId })
    .sort({ order: 1 })
    .lean();

  return { ...workflow, steps };
};

/**
 * Start a workflow for a user.
 */
export const startWorkflow = async (userId, workflowId) => {
  const workflow = await Workflow.findById(workflowId);
  if (!workflow || !workflow.isActive) {
    const error = new Error('Workflow not found or inactive.');
    error.status = 404;
    throw error;
  }

  // Get first step
  const firstStep = await WorkflowStep.findOne({ workflowId })
    .sort({ order: 1 });

  if (!firstStep) {
    const error = new Error('Workflow has no steps configured.');
    error.status = 400;
    throw error;
  }

  // Upsert progress (resume if already exists)
  let progress = await UserProgress.findOne({ userId, workflowId });

  if (progress && progress.status === 'completed') {
    // Reset to allow re-doing a completed workflow
    progress.status = 'in_progress';
    progress.currentStepId = firstStep._id;
    progress.completedSteps = [];
    progress.startedAt = new Date();
    progress.completedAt = null;
    progress.lastActivityAt = new Date();
    await progress.save();
  } else if (!progress) {
    progress = await UserProgress.create({
      userId,
      workflowId,
      currentStepId: firstStep._id,
      status: 'in_progress',
      startedAt: new Date(),
    });
  }

  logger.info(`User ${userId} started workflow ${workflowId}`);
  return progress;
};

/**
 * Advance to next step / complete current step.
 */
export const advanceStep = async (userId, workflowId, stepData = {}) => {
  const progress = await UserProgress.findOne({ userId, workflowId });
  if (!progress) {
    const error = new Error('No progress found. Please start the workflow first.');
    error.status = 400;
    throw error;
  }

  if (progress.status === 'completed') {
    const error = new Error('This workflow is already completed.');
    error.status = 400;
    throw error;
  }

  // Get all steps ordered
  const steps = await WorkflowStep.find({ workflowId }).sort({ order: 1 });
  const currentStepIndex = steps.findIndex(
    s => s._id.toString() === progress.currentStepId.toString()
  );

  if (currentStepIndex === -1) {
    const error = new Error('Current step not found in workflow.');
    error.status = 400;
    throw error;
  }

  // Mark current step as completed
  progress.completedSteps.push({
    stepId: progress.currentStepId,
    completedAt: new Date(),
    data: stepData,
  });

  // Advance or complete
  if (currentStepIndex < steps.length - 1) {
    progress.currentStepId = steps[currentStepIndex + 1]._id;
    progress.status = 'in_progress';
  } else {
    progress.status = 'completed';
    progress.completedAt = new Date();
  }

  progress.lastActivityAt = new Date();
  await progress.save();

  logger.info(`User ${userId} advanced in workflow ${workflowId}: step ${currentStepIndex + 1}/${steps.length}`);

  return {
    progress,
    isCompleted: progress.status === 'completed',
    currentStep: progress.status !== 'completed' ? steps[currentStepIndex + 1] : null,
    totalSteps: steps.length,
    completedCount: progress.completedSteps.length,
  };
};

/**
 * Get user's progress for a specific workflow.
 */
export const getUserProgress = async (userId, workflowId) => {
  const progress = await UserProgress.findOne({ userId, workflowId })
    .populate('currentStepId')
    .lean();

  if (!progress) return null;

  const steps = await WorkflowStep.find({ workflowId }).sort({ order: 1 }).lean();

  return {
    ...progress,
    steps,
    completedCount: progress.completedSteps.length,
    totalSteps: steps.length,
    percentComplete: Math.round((progress.completedSteps.length / steps.length) * 100),
  };
};

/**
 * Get all workflow progress for a user.
 */
export const getAllUserProgress = async (userId) => {
  const progressList = await UserProgress.find({ userId })
    .populate('workflowId', 'name type icon')
    .populate('currentStepId', 'title order')
    .lean();

  return progressList;
};

/**
 * Admin: create a new workflow with steps.
 */
export const createWorkflow = async (workflowData, stepsData) => {
  const workflow = await Workflow.create(workflowData);

  if (stepsData && stepsData.length > 0) {
    const steps = stepsData.map((step, idx) => ({
      ...step,
      workflowId: workflow._id,
      order: step.order ?? idx + 1,
    }));
    await WorkflowStep.insertMany(steps);
  }

  logger.info(`Workflow created: ${workflow.name} (${workflow._id})`);
  return workflow;
};

/**
 * Admin: update a workflow.
 */
export const updateWorkflow = async (workflowId, updates) => {
  const workflow = await Workflow.findByIdAndUpdate(workflowId, updates, {
    new: true,
    runValidators: true,
  });

  if (!workflow) {
    const error = new Error('Workflow not found.');
    error.status = 404;
    throw error;
  }

  return workflow;
};
