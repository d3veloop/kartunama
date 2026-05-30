export interface Contact {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  jobTitle: string;
  address: string;
  website: string;
  notes: string;
  cardPhoto: string; // Base64 data Url
  industry: string;
  location: string;
  projectPriority: 'High' | 'Medium' | 'Low' | string;
  userId: string;
  createdAt: any; // Firestore Timestamp
  updatedAt: any; // Firestore Timestamp
  customClassifications?: Record<string, string>;
}

export interface UserSettings {
  userId: string;
  industries: string[];
  locations: string[];
  projectPriorities: string[];
  customTaxonomies?: Record<string, string[]>;
  updatedAt: any; // Firestore Timestamp
}
