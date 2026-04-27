import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Election from '../src/models/Election.js';
import Workflow from '../src/models/Workflow.js';
import WorkflowStep from '../src/models/WorkflowStep.js';
import User from '../src/models/User.js';

dotenv.config();

const seed = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/election_assistant';
  await mongoose.connect(uri);
  console.log('Connected to MongoDB for seeding...');

  // Clear existing data
  await Promise.all([
    Election.deleteMany({}),
    Workflow.deleteMany({}),
    WorkflowStep.deleteMany({}),
    User.deleteMany({}),
  ]);

  try {
    await User.collection.dropIndex('airtableUserId_1');
    console.log('Dropped old airtableUserId_1 index');
  } catch (err) {
    // Index might not exist, ignore
  }

  // Seed elections (migrated from electionDates.json)
  const election = await Election.create({
    name: 'General Election 2026',
    type: 'general',
    state: 'National',
    registrationDeadline: new Date('2026-10-05'),
    earlyVotingStart: new Date('2026-10-20'),
    electionDay: new Date('2026-11-03'),
    status: 'upcoming',
    metadata: { description: 'National General Election 2026' },
  });

  // Seed Voter Registration Workflow
  const voterWf = await Workflow.create({
    name: 'Voter Registration',
    description: 'Register as a new voter in your constituency',
    type: 'voter_registration',
    targetRole: 'voter',
    electionId: election._id,
    icon: '🗳️',
    estimatedMinutes: 30,
  });

  await WorkflowStep.insertMany([
    { workflowId: voterWf._id, order: 1, title: 'Check Eligibility', description: 'Verify your eligibility to vote', instructions: '1. You must be an Indian citizen\n2. You must be 18 years or older on the qualifying date\n3. You must be a resident of the constituency', helpText: 'Indian citizens aged 18+ on Jan 1 of the qualifying year are eligible', estimatedMinutes: 2 },
    { workflowId: voterWf._id, order: 2, title: 'Gather Documents', description: 'Prepare required identity documents', instructions: '1. Proof of age (Birth certificate, Passport, etc.)\n2. Proof of address (Aadhaar, Utility bill, etc.)\n3. Recent passport-size photograph', requiresDocument: true, documentType: 'aadhaar', helpText: 'Keep Aadhaar card and one address proof ready', estimatedMinutes: 5 },
    { workflowId: voterWf._id, order: 3, title: 'Fill Form 6', description: 'Complete the voter registration form', instructions: '1. Download Form 6 from the ECI website or visit your nearest ERO\n2. Fill in personal details accurately\n3. Attach required photographs and documents', helpText: 'Form 6 is available online at nvsp.in', estimatedMinutes: 15 },
    { workflowId: voterWf._id, order: 4, title: 'Submit Application', description: 'Submit your completed application', instructions: '1. Submit online at nvsp.in OR\n2. Submit at your nearest Electoral Registration Office\n3. Collect the acknowledgment receipt', helpText: 'Online submission is faster; keep the reference number', estimatedMinutes: 5 },
    { workflowId: voterWf._id, order: 5, title: 'Verification', description: 'Await verification by the Electoral Officer', instructions: '1. A Booth Level Officer (BLO) may visit for verification\n2. Keep your documents ready\n3. Check status online using your reference number', helpText: 'Verification usually takes 2-4 weeks', estimatedMinutes: 3 },
  ]);

  // Seed Candidate Nomination Workflow
  const candWf = await Workflow.create({
    name: 'Candidate Nomination',
    description: 'File your nomination as an election candidate',
    type: 'candidate_nomination',
    targetRole: 'candidate',
    electionId: election._id,
    icon: '📋',
    estimatedMinutes: 60,
  });

  await WorkflowStep.insertMany([
    { workflowId: candWf._id, order: 1, title: 'Eligibility Check', description: 'Verify candidate eligibility', instructions: '1. Must be a registered voter\n2. Minimum age: 25 years (Lok Sabha/Assembly)\n3. No criminal disqualifications under RPA 1951', estimatedMinutes: 5 },
    { workflowId: candWf._id, order: 2, title: 'Gather Nomination Documents', description: 'Prepare all required documents', instructions: '1. Form 2A (Nomination Paper)\n2. Affidavit (Form 26)\n3. Security deposit receipt\n4. Party authorization (if applicable)', requiresDocument: true, documentType: 'other', estimatedMinutes: 15 },
    { workflowId: candWf._id, order: 3, title: 'Pay Security Deposit', description: 'Deposit the required security amount', instructions: '1. General: ₹25,000 (Assembly), ₹25,000 (Lok Sabha)\n2. SC/ST: ₹12,500 (Assembly), ₹12,500 (Lok Sabha)\n3. Pay at the designated treasury', estimatedMinutes: 10 },
    { workflowId: candWf._id, order: 4, title: 'File Nomination', description: 'Submit nomination papers to Returning Officer', instructions: '1. Submit during the nomination period\n2. Get nomination form attested by proposer\n3. Submit to the Returning Officer in person', estimatedMinutes: 20 },
    { workflowId: candWf._id, order: 5, title: 'Scrutiny', description: 'Await scrutiny of nomination', instructions: '1. Scrutiny happens on the designated date\n2. You may be asked to clarify/provide additional information\n3. Accepted nominations are published', estimatedMinutes: 5 },
  ]);

  // Seed admin user
  const existingAdmin = await User.findOne({ email: 'admin@election.gov.in' });
  if (!existingAdmin) {
    await User.create({
      name: 'Admin',
      email: 'admin@election.gov.in',
      passwordHash: 'admin123456',
      role: 'admin',
      preferredLanguage: 'en',
    });
    console.log('Admin user created: admin@election.gov.in / admin123456');
  }

  console.log('Seed complete!');
  console.log(`  - 1 election created`);
  console.log(`  - 2 workflows created (voter registration + candidate nomination)`);
  console.log(`  - 10 workflow steps created`);
  await mongoose.disconnect();
};

seed().catch(err => { console.error('Seed error:', err); process.exit(1); });
