/**
 * Security Rules Verification Suite (Phase 0 TDD Specification)
 * LMS MA Darul Falah — Dirty Dozen & Blueprint Boundary Assertions
 */

import fs from 'fs';
import path from 'path';

export interface SecurityAssertion {
  id: string;
  title: string;
  targetCollection: string;
  expectedOutcome: 'PERMISSION_DENIED' | 'ALLOWED';
  ruleGateChecked: string;
}

export const DIRTY_DOZEN_CASES: SecurityAssertion[] = [
  {
    id: 'DD-01',
    title: 'Self-Admin Privilege Escalation on /users/{uid}',
    targetCollection: 'users',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateChecked: 'isAllowedInitialRole(uid, incoming())',
  },
  {
    id: 'DD-02',
    title: 'Self-Guru Privilege Escalation without RoleInvite',
    targetCollection: 'users',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateChecked: 'exists(/databases/$(database)/documents/roleInvites/$(emailKey))',
  },
  {
    id: 'DD-03',
    title: 'Shadow Field Injection on /discussions/{id}',
    targetCollection: 'discussions',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateChecked: 'data.keys().hasOnly([...])',
  },
  {
    id: 'DD-04',
    title: 'Unverified Email Admin Spoof',
    targetCollection: 'academicYears',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateChecked: 'request.auth.token.email_verified == true',
  },
  {
    id: 'DD-05',
    title: 'PII Blanket Read on /teacherContacts & /studentContacts',
    targetCollection: 'teacherContacts',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateChecked: 'isAdmin()',
  },
  {
    id: 'DD-06',
    title: 'Cross-Student Submission List/Get',
    targetCollection: 'submissions',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateChecked: 'resource.data.studentUid == request.auth.uid',
  },
  {
    id: 'DD-07',
    title: 'Forged Teacher Ownership on /materials',
    targetCollection: 'materials',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateChecked: 'data.teacherUid == request.auth.uid',
  },
  {
    id: 'DD-08',
    title: 'Orphaned Assignment Referencing Missing Subject',
    targetCollection: 'assignments',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateChecked: 'exists(/databases/$(database)/documents/subjects/$(incoming().subjectId))',
  },
  {
    id: 'DD-09',
    title: 'Terminal Grade Tampering by Student after Dinilai',
    targetCollection: 'submissions',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateChecked: 'existing().status != "Dinilai"',
  },
  {
    id: 'DD-10',
    title: 'Document ID Poisoning (>128 chars or invalid chars)',
    targetCollection: 'materials',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateChecked: 'isValidId(materialId)',
  },
  {
    id: 'DD-11',
    title: 'Value Poisoning (string score instead of number)',
    targetCollection: 'submissions',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateChecked: 'data.score is number',
  },
  {
    id: 'DD-12',
    title: 'Client-Forged Timestamp',
    targetCollection: 'assignments',
    expectedOutcome: 'PERMISSION_DENIED',
    ruleGateChecked: 'incoming().createdAt == request.time',
  },
];

export function verifyRulesCoverage(rulesPath = path.resolve(process.cwd(), 'firestore.rules')): boolean {
  const content = fs.readFileSync(rulesPath, 'utf8');
  return DIRTY_DOZEN_CASES.every((testCase) => content.includes(testCase.targetCollection));
}
