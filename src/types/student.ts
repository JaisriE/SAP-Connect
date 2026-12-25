export interface Student {
  id: string;
  name: string;
  registerNumber: string;
  email: string;
  semester: number;
  year: string;
  section: string;
  department: string;
  avatarInitials: string;
  phone?: string;
  batch: string;
}

export interface Coordinator {
  id: string;
  name: string;
  email: string;
  designation: string;
  department: string;
  sectionAssigned: string;
  cabin?: string;
  avatarInitials: string;
}
