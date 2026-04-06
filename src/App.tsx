import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from 'firebase/auth';
import { doc, onSnapshot, setDoc, serverTimestamp, getDocFromServer } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import { UserProfile } from './types';
import { Button } from './components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from './components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner';
import { LogIn, LogOut, User as UserIcon, MessageSquare, Search, BookOpen, Sparkles, Wallet as WalletIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Components
import ProfileForm from './components/ProfileForm';
import SwipeDiscovery from './components/SwipeDiscovery';
import MatchesList from './components/MatchesList';
import SessionsList from './components/SessionsList';
import LearningHub from './components/LearningHub';
import Wallet from './components/Wallet';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('discover');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) {
        setProfile(null);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    const unsubscribe = onSnapshot(doc(db, 'users', user.uid), (docSnap) => {
      if (docSnap.exists()) {
        setProfile(docSnap.data() as UserProfile);
      } else {
        setProfile(null);
      }
      setLoading(false);
    }, (error) => {
      console.error('Firestore Error:', error);
      toast.error('Failed to load profile');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  // Test connection
  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. ");
        }
      }
    };
    testConnection();
  }, []);

  const handleLogin = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      toast.success('Logged in successfully');
    } catch (error: any) {
      console.error('Login Error:', error);
      if (error.code === 'auth/network-request-failed') {
        toast.error('Network error. Please check your internet connection or browser settings (e.g., disable ad-blockers).', {
          duration: 6000
        });
      } else if (error.code === 'auth/popup-blocked') {
        toast.error('Login popup was blocked by your browser. Please allow popups for this site.');
      } else {
        toast.error('Failed to login: ' + (error.message || 'Unknown error'));
      }
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout Error:', error);
      toast.error('Failed to logout');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full text-center space-y-8"
        >
          <div className="space-y-2">
            <h1 className="text-5xl font-bold tracking-tighter text-primary">SkillSwap</h1>
            <p className="text-slate-500 text-lg">Trade skills, grow together. Hyperlocal & Global.</p>
          </div>
          
          <Card className="border-none shadow-xl bg-white/80 backdrop-blur">
            <CardHeader>
              <CardTitle>Welcome Back</CardTitle>
              <CardDescription>Sign in to start matching with experts and learners.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={handleLogin} className="w-full h-12 text-lg gap-2" size="lg">
                <LogIn className="w-5 h-5" />
                Sign in with Google
              </Button>
            </CardContent>
          </Card>
        </motion.div>
        <Toaster />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 md:p-8">
        <div className="max-w-2xl mx-auto">
          <ProfileForm user={user} onComplete={() => setActiveTab('discover')} />
        </div>
        <Toaster />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-primary tracking-tight">SkillSwap</h1>
          
          <div className="flex items-center gap-4">
            <Avatar className="h-8 w-8 border">
              <AvatarImage src={user.photoURL || ''} />
              <AvatarFallback>{user.displayName?.[0]}</AvatarFallback>
            </Avatar>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="w-5 h-5 text-slate-500" />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-4 md:p-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full h-full flex flex-col">
          <TabsList className="grid grid-cols-6 w-full max-w-2xl mx-auto mb-8">
            <TabsTrigger value="discover" className="gap-2">
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline">Discover</span>
            </TabsTrigger>
            <TabsTrigger value="matches" className="gap-2">
              <MessageSquare className="w-4 h-4" />
              <span className="hidden sm:inline">Matches</span>
            </TabsTrigger>
            <TabsTrigger value="sessions" className="gap-2">
              <BookOpen className="w-4 h-4" />
              <span className="hidden sm:inline">Sessions</span>
            </TabsTrigger>
            <TabsTrigger value="learning" className="gap-2">
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Hub</span>
            </TabsTrigger>
            <TabsTrigger value="wallet" className="gap-2">
              <WalletIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Wallet</span>
            </TabsTrigger>
            <TabsTrigger value="profile" className="gap-2">
              <UserIcon className="w-4 h-4" />
              <span className="hidden sm:inline">Profile</span>
            </TabsTrigger>
          </TabsList>

          <AnimatePresence mode="wait">
            {activeTab === 'discover' && (
              <TabsContent key="discover" value="discover" className="flex-1 mt-0">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="h-full"
                >
                  <SwipeDiscovery currentUser={profile} />
                </motion.div>
              </TabsContent>
            )}

            {activeTab === 'matches' && (
              <TabsContent key="matches" value="matches" className="flex-1 mt-0">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <MatchesList currentUser={profile} />
                </motion.div>
              </TabsContent>
            )}

            {activeTab === 'sessions' && (
              <TabsContent key="sessions" value="sessions" className="flex-1 mt-0">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <SessionsList currentUser={profile} />
                </motion.div>
              </TabsContent>
            )}

            {activeTab === 'learning' && (
              <TabsContent key="learning" value="learning" className="flex-1 mt-0">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <LearningHub profile={profile} />
                </motion.div>
              </TabsContent>
            )}

            {activeTab === 'wallet' && (
              <TabsContent key="wallet" value="wallet" className="flex-1 mt-0">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <Wallet profile={profile} />
                </motion.div>
              </TabsContent>
            )}

            {activeTab === 'profile' && (
              <TabsContent key="profile" value="profile" className="flex-1 mt-0">
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                >
                  <ProfileForm user={user} initialData={profile} />
                </motion.div>
              </TabsContent>
            )}
          </AnimatePresence>
        </Tabs>
      </main>

      <Toaster position="top-center" />
    </div>
  );
}
