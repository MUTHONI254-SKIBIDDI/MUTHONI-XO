export interface Skill {
  name: string;
  level: 'Beginner' | 'Intermediate' | 'Expert';
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  bio?: string;
  location?: { lat: number; lng: number };
  skillsToTeach: Skill[];
  skillsToLearn: string[];
  isVerified?: boolean;
  trustScore?: number;
  walletBalance: number;
  stripeAccountId?: string;
  createdAt: any;
}

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  type: 'top_up' | 'payment' | 'payout' | 'referral' | 'refund';
  status: 'pending' | 'completed' | 'failed';
  description: string;
  stripeSessionId?: string;
  stripePayoutId?: string;
  relatedUserId?: string;
  createdAt: any;
}

export interface Match {
  id: string;
  users: string[];
  type: 'barter' | 'hire';
  status: 'pending' | 'active' | 'completed';
  createdAt: any;
}

export interface Message {
  id: string;
  matchId: string;
  senderId: string;
  text: string;
  createdAt: any;
}

export interface Session {
  id: string;
  matchId: string;
  teacherId: string;
  learnerId: string;
  price: number;
  status: 'scheduled' | 'paid' | 'completed' | 'disputed';
  paymentStatus: 'unpaid' | 'escrow' | 'released' | 'refunded';
  scheduledAt: any;
  duration: number;
}
