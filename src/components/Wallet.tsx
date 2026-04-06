import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { UserProfile, Transaction } from '../types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Wallet as WalletIcon, Plus, ArrowUpRight, ArrowDownLeft, History, CreditCard, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';

interface WalletProps {
  profile: UserProfile;
}

export default function Wallet({ profile }: WalletProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [toppingUp, setToppingUp] = useState(false);

  useEffect(() => {
    const q = query(
      collection(db, 'transactions'),
      where('userId', '==', profile.uid),
      orderBy('createdAt', 'desc'),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const transData = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Transaction));
      setTransactions(transData);
      setLoading(false);
    }, (error) => {
      console.error('Transactions Error:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [profile.uid]);

  const handleTopUp = async (amount: number) => {
    setToppingUp(true);
    try {
      const response = await fetch('/api/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: profile.uid, amount }),
      });
      
      const { url, error } = await response.json();
      if (error) throw new Error(error);
      
      if (url) {
        window.location.href = url;
      }
    } catch (error: any) {
      console.error('Top-up Error:', error);
      toast.error('Failed to initiate top-up: ' + error.message);
    } finally {
      setToppingUp(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Balance Card */}
        <Card className="md:col-span-2 bg-primary text-primary-foreground overflow-hidden relative">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <WalletIcon className="w-32 h-32" />
          </div>
          <CardHeader>
            <CardTitle className="text-primary-foreground/80 font-medium">Available Balance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-5xl font-bold tracking-tighter">
              ${profile.walletBalance.toFixed(2)}
            </div>
            <div className="flex gap-3">
              <Button 
                variant="secondary" 
                className="gap-2" 
                onClick={() => handleTopUp(20)}
                disabled={toppingUp}
              >
                {toppingUp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Top up $20
              </Button>
              <Button 
                variant="outline" 
                className="bg-white/10 border-white/20 hover:bg-white/20 text-white gap-2"
                onClick={() => handleTopUp(50)}
                disabled={toppingUp}
              >
                Top up $50
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Payout Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Payouts</CardTitle>
            <CardDescription>Withdraw your earnings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-lg border border-dashed text-center space-y-3">
              <CreditCard className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-sm text-slate-500">Connect your bank account to receive payouts.</p>
              <Button variant="outline" size="sm" className="w-full">Setup Stripe Connect</Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transaction History */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              <History className="w-5 h-5 text-primary" />
              Transaction History
            </CardTitle>
            <CardDescription>Your recent wallet activity</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-16 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              No transactions yet.
            </div>
          ) : (
            <div className="space-y-1">
              {transactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between p-4 hover:bg-slate-50 rounded-lg transition-colors border-b last:border-0">
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-full ${tx.amount > 0 ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-600'}`}>
                      {tx.amount > 0 ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                    </div>
                    <div>
                      <p className="font-medium">{tx.description}</p>
                      <p className="text-xs text-slate-500">
                        {tx.createdAt?.toDate ? tx.createdAt.toDate().toLocaleString() : 'Just now'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold ${tx.amount > 0 ? 'text-green-600' : 'text-slate-900'}`}>
                      {tx.amount > 0 ? '+' : ''}{tx.amount.toFixed(2)}
                    </p>
                    <Badge variant={tx.status === 'completed' ? 'secondary' : 'outline'} className="text-[10px] uppercase">
                      {tx.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
