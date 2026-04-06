import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, getDoc, limit, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile } from '../types';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Heart, X, MapPin, Star, Info, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

interface SwipeDiscoveryProps {
  currentUser: UserProfile;
}

export default function SwipeDiscovery({ currentUser }: SwipeDiscoveryProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const fetchUsers = async () => {
      setLoading(true);
      try {
        const q = query(
          collection(db, 'users'), 
          where('uid', '!=', currentUser.uid),
          limit(20)
        );
        const querySnapshot = await getDocs(q);
        const fetchedUsers = querySnapshot.docs.map(doc => ({
          ...(doc.data() as UserProfile),
          uid: doc.id // Ensure we use the document ID as the UID
        }));
        
        setUsers(fetchedUsers);
      } catch (error) {
        console.error('Fetch Users Error:', error);
        toast.error('Failed to load potential matches');
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [currentUser.uid]);

  const handleSwipe = async (type: 'like' | 'pass') => {
    if (currentIndex >= users.length) return;

    const targetUser = users[currentIndex];
    
    try {
      // Record swipe
      await addDoc(collection(db, 'swipes'), {
        from: currentUser.uid,
        to: targetUser.uid,
        type,
        createdAt: serverTimestamp()
      });

      if (type === 'like') {
        // Check for mutual match
        const q = query(
          collection(db, 'swipes'),
          where('from', '==', targetUser.uid),
          where('to', '==', currentUser.uid),
          where('type', '==', 'like')
        );
        const mutualSnapshot = await getDocs(q);

        if (!mutualSnapshot.empty) {
          // It's a match!
          const matchId = [currentUser.uid, targetUser.uid].sort().join('_');
          await setDoc(doc(db, 'matches', matchId), {
            users: [currentUser.uid, targetUser.uid],
            type: 'barter', // Default to barter
            status: 'active',
            createdAt: serverTimestamp()
          });
          toast.success(`It's a Match with ${targetUser.displayName}!`, {
            description: 'You can now chat and schedule a session.',
            duration: 5000,
          });
        }
      }

      setCurrentIndex(prev => prev + 1);
    } catch (error) {
      console.error('Swipe Error:', error);
      toast.error('Failed to record choice');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <div className="animate-pulse bg-slate-200 h-96 w-full max-w-sm rounded-3xl"></div>
        <div className="flex gap-4">
          <div className="h-16 w-16 bg-slate-200 rounded-full animate-pulse"></div>
          <div className="h-16 w-16 bg-slate-200 rounded-full animate-pulse"></div>
        </div>
      </div>
    );
  }

  if (currentIndex >= users.length) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4">
        <div className="bg-primary/10 p-6 rounded-full">
          <Search className="w-12 h-12 text-primary" />
        </div>
        <h2 className="text-2xl font-bold">No more profiles</h2>
        <p className="text-slate-500 max-w-xs">Check back later for more experts and learners in your area.</p>
        <Button variant="outline" onClick={() => setCurrentIndex(0)}>Refresh Discovery</Button>
      </div>
    );
  }

  const activeUser = users[currentIndex];

  return (
    <div className="flex flex-col items-center space-y-8 max-w-sm mx-auto">
      <AnimatePresence mode="wait">
        <motion.div
          key={activeUser.uid}
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.1, opacity: 0, x: 100 }}
          className="w-full relative"
        >
          <Card className="overflow-hidden border-none shadow-2xl rounded-3xl bg-white">
            <div className="relative aspect-[3/4]">
              <img 
                src={activeUser.photoURL || `https://picsum.photos/seed/${activeUser.uid}/600/800`} 
                alt={activeUser.displayName}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black/80 via-black/40 to-transparent text-white">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-2xl font-bold">{activeUser.displayName}</h3>
                  {activeUser.isVerified && <Badge className="bg-blue-500 hover:bg-blue-600">Verified</Badge>}
                </div>
                <div className="flex items-center gap-1 text-sm opacity-90 mb-3">
                  <MapPin className="w-3 h-3" />
                  <span>Global</span>
                  <span className="mx-1">•</span>
                  <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                  <span>{activeUser.trustScore || 5.0} Trust Score</span>
                </div>
                
                <div className="space-y-3">
                  <div>
                    <p className="text-xs uppercase tracking-wider font-semibold opacity-70 mb-1">Can Teach</p>
                    <div className="flex flex-wrap gap-1">
                      {activeUser.skillsToTeach.map((s, idx) => (
                        <Badge key={`${s.name}-${s.level}-${idx}`} variant="secondary" className="bg-white/20 text-white border-none backdrop-blur-md">
                          {s.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider font-semibold opacity-70 mb-1">Wants to Learn</p>
                    <div className="flex flex-wrap gap-1">
                      {activeUser.skillsToLearn.map((s, idx) => (
                        <Badge key={`${s}-${idx}`} variant="outline" className="text-white border-white/30 backdrop-blur-md">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <CardContent className="p-6">
              <p className="text-slate-600 line-clamp-3 text-sm italic">
                "{activeUser.bio || "I'm excited to share my knowledge and learn something new!"}"
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </AnimatePresence>

      <div className="flex gap-6">
        <Button 
          size="lg" 
          variant="outline" 
          className="h-16 w-16 rounded-full border-2 border-slate-200 hover:bg-slate-100 hover:text-slate-900 transition-all shadow-lg"
          onClick={() => handleSwipe('pass')}
        >
          <X className="w-8 h-8" />
        </Button>
        <Button 
          size="lg" 
          className="h-16 w-16 rounded-full bg-primary hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
          onClick={() => handleSwipe('like')}
        >
          <Heart className="w-8 h-8 fill-white" />
        </Button>
      </div>
    </div>
  );
}
