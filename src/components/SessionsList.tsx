import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, Session } from '../types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Calendar, Clock, CheckCircle, AlertCircle, BookOpen, CreditCard } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';

interface SessionsListProps {
  currentUser: UserProfile;
}

export default function SessionsList({ currentUser }: SessionsListProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'sessions'),
      where('learnerId', '==', currentUser.uid)
    );
    // Also need teacherId query, but Firestore doesn't support OR in array-contains easily without multiple queries or composite indexes
    // For MVP, just show as learner
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const sessData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Session));
      setSessions(sessData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [currentUser.uid]);

  const handlePay = async (session: Session) => {
    if (currentUser.walletBalance < session.price) {
      return toast.error('Insufficient wallet balance. Please top up in the Wallet tab.');
    }

    try {
      const response = await fetch('/api/pay-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          learnerId: currentUser.uid,
          teacherId: session.teacherId,
          sessionId: session.id,
          amount: session.price
        }),
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      toast.success('Session paid successfully!');
    } catch (error: any) {
      console.error('Payment Error:', error);
      toast.error('Payment failed: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map(i => (
          <div key={i} className="h-32 w-full bg-slate-100 rounded-xl animate-pulse"></div>
        ))}
      </div>
    );
  }

  if (sessions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center space-y-4 bg-white rounded-3xl border border-slate-100 shadow-sm">
        <div className="bg-primary/10 p-6 rounded-full">
          <BookOpen className="w-12 h-12 text-primary" />
        </div>
        <h2 className="text-xl font-bold">No sessions scheduled</h2>
        <p className="text-slate-500 max-w-xs">Match with experts and learners to start scheduling your first SkillSwap session!</p>
        <Button variant="outline" className="mt-4">Browse Experts</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Your Learning Journey</h2>
        <Badge variant="secondary" className="px-3 py-1">{sessions.length} Active Sessions</Badge>
      </div>

      <div className="grid gap-4">
        {sessions.map((session) => (
          <motion.div
            key={session.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="overflow-hidden border-slate-200 hover:shadow-lg transition-all group">
              <div className="h-2 bg-primary/20 group-hover:bg-primary transition-colors" />
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge className={
                        session.status === 'completed' ? 'bg-green-500' : 
                        session.status === 'paid' ? 'bg-blue-500' : 'bg-amber-500'
                      }>
                        {session.status.toUpperCase()}
                      </Badge>
                      <span className="text-sm font-medium text-slate-500">
                        {session.price === 0 ? 'Barter Swap' : `$${session.price} Session`}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold">Advanced Python Mentorship</h3>
                    <div className="flex items-center gap-4 text-sm text-slate-500">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        <span>{session.scheduledAt?.toDate ? session.scheduledAt.toDate().toLocaleDateString() : 'TBD'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        <span>{session.duration} mins</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {session.price > 0 && session.paymentStatus === 'unpaid' && (
                      <Button 
                        className="flex-1 md:flex-none gap-2 bg-green-600 hover:bg-green-700"
                        onClick={() => handlePay(session)}
                      >
                        <CreditCard className="w-4 h-4" />
                        Pay ${session.price}
                      </Button>
                    )}
                    <Button variant="outline" className="flex-1 md:flex-none gap-2">
                      <AlertCircle className="w-4 h-4" />
                      Help
                    </Button>
                    <Button className="flex-1 md:flex-none gap-2" disabled={session.paymentStatus === 'unpaid' && session.price > 0}>
                      <CheckCircle className="w-4 h-4" />
                      Complete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
