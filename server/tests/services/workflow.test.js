import { describe, it, expect, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import Workflow from '../../src/models/Workflow.js';
import WorkflowStep from '../../src/models/WorkflowStep.js';
import User from '../../src/models/User.js';
import Election from '../../src/models/Election.js';
import * as wfService from '../../src/services/workflowService.js';

describe('Workflow Service', () => {
  let userId, electionId, workflowId;

  beforeEach(async () => {
    // Create test election
    const election = await Election.create({
      name: 'Test Election',
      type: 'general',
      registrationDeadline: new Date('2027-01-01'),
      electionDay: new Date('2027-02-01'),
      status: 'upcoming',
    });
    electionId = election._id;

    // Create test user
    const user = await User.create({
      name: 'Test User',
      email: 'wf-test@example.com',
      passwordHash: 'HashedPass1!',
      role: 'voter',
    });
    userId = user._id;

    // Create workflow + steps
    const wf = await Workflow.create({
      name: 'Test Workflow',
      type: 'voter_registration',
      targetRole: 'voter',
      electionId,
      isActive: true,
    });
    workflowId = wf._id;

    await WorkflowStep.insertMany([
      { workflowId, order: 1, title: 'Step 1', description: 'First step' },
      { workflowId, order: 2, title: 'Step 2', description: 'Second step' },
      { workflowId, order: 3, title: 'Step 3', description: 'Third step' },
    ]);
  });

  describe('getWorkflows', () => {
    it('should return active workflows', async () => {
      const workflows = await wfService.getWorkflows('voter');
      expect(workflows.length).toBeGreaterThan(0);
    });

    it('should filter by role', async () => {
      await Workflow.create({
        name: 'Admin Only',
        type: 'custom',
        targetRole: 'candidate',
        isActive: true,
      });

      const voterWorkflows = await wfService.getWorkflows('voter');
      expect(voterWorkflows.every(w => w.targetRole === 'voter' || w.targetRole === 'all')).toBe(true);
    });
  });

  describe('getWorkflowWithSteps', () => {
    it('should return workflow with ordered steps', async () => {
      const result = await wfService.getWorkflowWithSteps(workflowId);
      expect(result.name).toBe('Test Workflow');
      expect(result.steps).toHaveLength(3);
      expect(result.steps[0].order).toBe(1);
      expect(result.steps[2].order).toBe(3);
    });

    it('should throw for non-existent workflow', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      await expect(wfService.getWorkflowWithSteps(fakeId))
        .rejects.toThrow('Workflow not found');
    });
  });

  describe('startWorkflow', () => {
    it('should create progress for a user', async () => {
      const progress = await wfService.startWorkflow(userId, workflowId);
      expect(progress.status).toBe('in_progress');
      expect(progress.currentStepId).toBeDefined();
    });

    it('should be idempotent for in-progress workflow', async () => {
      await wfService.startWorkflow(userId, workflowId);
      const progress = await wfService.startWorkflow(userId, workflowId);
      expect(progress.status).toBe('in_progress');
    });
  });

  describe('advanceStep', () => {
    beforeEach(async () => {
      await wfService.startWorkflow(userId, workflowId);
    });

    it('should advance to next step', async () => {
      const result = await wfService.advanceStep(userId, workflowId, {});
      expect(result.isCompleted).toBe(false);
      expect(result.completedCount).toBe(1);
    });

    it('should complete workflow after all steps', async () => {
      await wfService.advanceStep(userId, workflowId, {});
      await wfService.advanceStep(userId, workflowId, {});
      const result = await wfService.advanceStep(userId, workflowId, {});
      expect(result.isCompleted).toBe(true);
    });

    it('should throw if workflow not started', async () => {
      const fakeUser = new mongoose.Types.ObjectId();
      await expect(wfService.advanceStep(fakeUser, workflowId, {}))
        .rejects.toThrow('No progress found');
    });
  });

  describe('getUserProgress', () => {
    it('should return null for no progress', async () => {
      const result = await wfService.getUserProgress(userId, workflowId);
      expect(result).toBeNull();
    });

    it('should return progress with steps', async () => {
      await wfService.startWorkflow(userId, workflowId);
      const result = await wfService.getUserProgress(userId, workflowId);
      expect(result).toBeDefined();
      expect(result.totalSteps).toBe(3);
      expect(result.percentComplete).toBe(0);
    });
  });
});
