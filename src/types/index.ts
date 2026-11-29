export type Role = 'Admin' | 'Doctor' | 'Nurse';
export type Gender = 'Male' | 'Female' | 'Other';
export type Priority = 'Low' | 'Medium' | 'High' | 'Critical';
export type PatientStatus = 'Stable' | 'Under Observation' | 'Critical' | 'Recovering' | 'Discharged';
export type DoctorAvailability = 'Available' | 'In Surgery' | 'On Leave' | 'Off Duty';
export type StaffStatus = 'Active' | 'Inactive';
export type FacilityType = 'ICU' | 'General Ward' | 'Emergency' | 'Private Room' | 'Observation Unit';
export type ProgressParameter = 'Heart Rate' | 'Temperature' | 'Blood Pressure' | 'Oxygen Saturation';
export type ProgressEntryStatus = 'Normal' | 'Watch' | 'Concerning';
export type EmergencySeverity = 'Critical' | 'High' | 'Medium';
export type EmergencyStatus = 'Active' | 'Being Handled' | 'Resolved';
export type NotificationType = 'Emergency Alert' | 'Doctor Assignment' | 'Follow-up Reminder' | 'Progress Update' | 'Facility Availability';

export interface AuthUser {
  id: string;
  name: string;
  role: Role;
  email: string;
  avatarInitials: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  phone: string;
  email: string;
  address: string;
  medicalHistory: string;
  condition: string;
  status: PatientStatus;
  priority: Priority;
  admissionDate: string;
  assignedDoctorId: string | null;
  facilityId: string | null;
  dietPlanId: string | null;
  progressPercent: number;
  requiresAttention: boolean;
  lastUpdate: string;
  nextFollowUp: string | null;
}

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  department: string;
  availability: DoctorAvailability;
  contactPhone: string;
  contactEmail: string;
  status: StaffStatus;
}

export interface Facility {
  id: string;
  name: string;
  type: FacilityType;
  totalCapacity: number;
  occupied: number;
}

export interface DietPlan {
  id: string;
  name: string;
  patientId: string | null;
  dietaryRestrictions: string;
  meals: { breakfast: string; lunch: string; dinner: string; snacks: string };
  notes: string;
  adherencePercent: number;
  createdDate: string;
}

export interface ProgressEntry {
  id: string;
  patientId: string;
  date: string;
  parameter: ProgressParameter;
  value: string;
  notes: string;
  status: ProgressEntryStatus;
}

export interface EmergencyRecord {
  id: string;
  patientId: string;
  severity: EmergencySeverity;
  trigger: string;
  reason: string;
  time: string;
  assignedDoctorId: string | null;
  facilityId: string | null;
  notes: string;
  status: EmergencyStatus;
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  time: string;
  read: boolean;
  patientId: string | null;
}

export interface AIWorkflowAssessment {
  priority: Priority;
  reason: string;
  recommendedAction: string;
  monitoringFrequency: string;
  followUpWindow: string;
  recommendFacilityReview: boolean;
  requiresFollowUp: boolean;
  generatedAt: string;
}

export interface Handover {
  id: number;
  patientId: string;
  ownerId: string;
  createdBy: string;
  task: string;
  dueAt: string;
  createdAt: string;
  acknowledgedAt: string | null;
}
export interface StaffMember { id: string; name: string; role: Role }
