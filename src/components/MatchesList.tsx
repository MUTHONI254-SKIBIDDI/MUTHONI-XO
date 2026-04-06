import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, Match } from '../types';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { MessageSquare, Calendar, MoreHorizontal, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ChatDialog from './ChatDialog';
import ScheduleSessionDialog from './ScheduleSessionDialog';

interface MatchesListProps {
  currentUser: UserProfile;
}

export default function MatchesList({ currentUser }: MatchesListProps) {
  const [matches, setMatches] = useState<(Match & { otherUser: UserProfile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<(Match & { otherUser: UserProfile }) | null>(null);
  const [schedulingMatch, setSchedulingMatch] = useState<(Match & { otherUser: UserProfile }) | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'matches'),
      where('users', 'array-contains', currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const matchData = await Promise.all(snapshot.docs.map(async (matchDoc) => {
        const data = matchDoc.data() as Match;
        const otherUserId = data.users.find(id => id !== currentUser.uid);
        const userDoc = await getDoc(doc(db, 'users', otherUserId!));
        const otherUser = userDoc.data() as UserProfile;
        return { ...data, id: matchDoc.id, otherUser };
      }));
      setMatches(matchData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser.uid]);

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 w-full bg-slate-100 rounded-xl animate-pulse"></div>
        ))}
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center space-y-4">
        <div className="bg-slate-100 p-6 rounded-full">
          <User className="w-12 h-12 text-slate-400" />
        </div>
        <h2 className="text-xl font-bold">No matches yet</h2>
        <p className="text-slate-500 max-w-xs">Start swiping to find people who want to trade skills with you!</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold mb-4">Your Matches</h2>
      <div className="grid gap-4">
        {matches.map((match) => (
          <motion.div
            key={match.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="hover:shadow-md transition-shadow cursor-pointer border-slate-200">
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Avatar className="h-14 w-14 border-2 border-primary/10">
                    <AvatarImage src={match.otherUser.photoURL} />
                    <AvatarFallback>{match.otherUser.displayName[0]}</AvatarFallback>
                  </Avatar>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg">{match.otherUser.displayName}</h3>
                      <Badge variant="secondary" className="text-[10px] uppercase tracking-wider">
                        {match.type}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-500 line-clamp-1">
                      Wants to learn: {match.otherUser.skillsToLearn.join(', ')}
                    </p>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Button variant="outline" size="icon" onClick={(e) => { e.stopPropagation(); setSelectedMatch(match); }}>
                    <MessageSquare className="w-5 h-5 text-primary" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={(e) => { e.stopPropagation(); setSchedulingMatch(match); }}>
                    <Calendar className="w-5 h-5 text-slate-500" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {selectedMatch && (
        <ChatDialog 
          match={selectedMatch} 
          currentUser={currentUser} 
          onClose={() => setSelectedMatch(null)} 
        />
      )}

      {schedulingMatch && (
        <ScheduleSessionDialog 
          match={schedulingMatch} 
          currentUser={currentUser} 
          onClose={() => setSchedulingMatch(null)} 
        />
      )}
    </div>
  );
}
