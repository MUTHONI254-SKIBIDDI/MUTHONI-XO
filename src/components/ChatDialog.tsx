import React, { useState, useEffect, useRef } from 'react';
import { collection, query, where, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, Match, Message } from '../types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Send, X, Smile, Paperclip } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

interface ChatDialogProps {
  match: Match & { otherUser: UserProfile };
  currentUser: UserProfile;
  onClose: () => void;
}

export default function ChatDialog({ match, currentUser, onClose }: ChatDialogProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = query(
      collection(db, 'matches', match.id, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Message));
      setMessages(msgData);
      setTimeout(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    });

    return () => unsubscribe();
  }, [match.id]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    setSending(true);
    try {
      await addDoc(collection(db, 'matches', match.id, 'messages'), {
        matchId: match.id,
        senderId: currentUser.uid,
        text: newMessage.trim(),
        createdAt: serverTimestamp()
      });
      setNewMessage('');
    } catch (error) {
      console.error('Send Message Error:', error);
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white w-full max-w-2xl h-[80vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
      >
        <div className="p-4 border-b flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 border">
              <AvatarImage src={match.otherUser.photoURL} />
              <AvatarFallback>{match.otherUser.displayName[0]}</AvatarFallback>
            </Avatar>
            <div>
              <h3 className="font-bold">{match.otherUser.displayName}</h3>
              <p className="text-xs text-slate-500">Expert in {match.otherUser.skillsToTeach[0]?.name}</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="w-5 h-5 text-slate-500" />
          </Button>
        </div>

        <ScrollArea className="flex-1 p-4 bg-slate-50/30">
          <div className="space-y-4">
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`flex ${msg.senderId === currentUser.uid ? 'justify-end' : 'justify-start'}`}
              >
                <div 
                  className={`max-w-[80%] p-3 rounded-2xl text-sm shadow-sm ${
                    msg.senderId === currentUser.uid 
                      ? 'bg-primary text-white rounded-tr-none' 
                      : 'bg-white text-slate-800 rounded-tl-none border border-slate-100'
                  }`}
                >
                  {msg.text}
                  <div className={`text-[10px] mt-1 opacity-70 ${msg.senderId === currentUser.uid ? 'text-right' : 'text-left'}`}>
                    {msg.createdAt?.toDate ? msg.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}
                  </div>
                </div>
              </div>
            ))}
            <div ref={scrollRef} />
          </div>
        </ScrollArea>

        <form onSubmit={handleSendMessage} className="p-4 border-t bg-white flex items-center gap-2">
          <Button type="button" variant="ghost" size="icon" className="text-slate-400">
            <Paperclip className="w-5 h-5" />
          </Button>
          <Input 
            value={newMessage} 
            onChange={(e) => setNewMessage(e.target.value)} 
            placeholder="Type your message..." 
            className="flex-1 rounded-full border-slate-200 focus-visible:ring-primary"
          />
          <Button type="button" variant="ghost" size="icon" className="text-slate-400">
            <Smile className="w-5 h-5" />
          </Button>
          <Button type="submit" size="icon" className="rounded-full h-10 w-10 shadow-lg shadow-primary/20" disabled={sending}>
            <Send className="w-5 h-5" />
          </Button>
        </form>
      </motion.div>
    </div>
  );
}
