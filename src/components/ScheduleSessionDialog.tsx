import { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, Match } from '../types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';
import { Calendar, Clock, DollarSign } from 'lucide-react';

interface ScheduleSessionDialogProps {
  match: Match & { otherUser: UserProfile };
  currentUser: UserProfile;
  onClose: () => void;
}

export default function ScheduleSessionDialog({ match, currentUser, onClose }: ScheduleSessionDialogProps) {
  const [price, setPrice] = useState(match.type === 'hire' ? '25' : '0');
  const [duration, setDuration] = useState('60');
  const [date, setDate] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSchedule = async () => {
    if (!date) return toast.error('Please select a date and time');
    
    setLoading(true);
    try {
      await addDoc(collection(db, 'sessions'), {
        matchId: match.id,
        teacherId: match.type === 'hire' ? match.otherUser.uid : currentUser.uid, // Simplified logic
        learnerId: match.type === 'hire' ? currentUser.uid : match.otherUser.uid,
        price: Number(price),
        duration: Number(duration),
        status: 'scheduled',
        paymentStatus: Number(price) > 0 ? 'unpaid' : 'released',
        scheduledAt: new Date(date),
        createdAt: serverTimestamp(),
      });

      toast.success('Session scheduled successfully!');
      onClose();
    } catch (error) {
      console.error('Schedule Error:', error);
      toast.error('Failed to schedule session');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Schedule Session</DialogTitle>
          <DialogDescription>
            Set up a {match.type} session with {match.otherUser.displayName}.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="date">Date & Time</Label>
            <div className="relative">
              <Calendar className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
              <Input 
                id="date" 
                type="datetime-local" 
                className="pl-10" 
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="duration">Duration (mins)</Label>
              <div className="relative">
                <Clock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <Select value={duration} onValueChange={setDuration}>
                  <SelectTrigger className="pl-10">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 mins</SelectItem>
                    <SelectItem value="60">60 mins</SelectItem>
                    <SelectItem value="90">90 mins</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="price">Price (Credits)</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                <Input 
                  id="price" 
                  type="number" 
                  className="pl-10" 
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  disabled={match.type === 'barter'}
                />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSchedule} disabled={loading}>
            {loading ? 'Scheduling...' : 'Schedule Session'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
