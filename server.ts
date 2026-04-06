import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import bodyParser from 'body-parser';
import Stripe from 'stripe';
import admin from 'firebase-admin';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Firebase Admin
// We'll try to use the local config if available, otherwise assume env vars
const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
let firebaseConfig: any = {};
if (fs.existsSync(configPath)) {
  firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
}

if (!admin.apps.length) {
  admin.initializeApp({
    projectId: firebaseConfig.projectId || process.env.FIREBASE_PROJECT_ID,
  });
}

const db = admin.firestore();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-01-27.acacia' as any,
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());

  // Webhook needs raw body
  app.post('/api/webhook', bodyParser.raw({ type: 'application/json' }), async (req, res) => {
    const sig = req.headers['stripe-signature'];
    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        (sig as string) || '',
        process.env.STRIPE_WEBHOOK_SECRET || ''
      );
    } catch (err: any) {
      console.error(`Webhook Error: ${err.message}`);
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const userId = session.metadata?.userId;
      const amount = session.amount_total ? session.amount_total / 100 : 0;

      if (userId) {
        const userRef = db.collection('users').doc(userId);
        await db.runTransaction(async (transaction) => {
          const userDoc = await transaction.get(userRef);
          if (!userDoc.exists) throw new Error("User not found");
          
          const currentBalance = userDoc.data()?.walletBalance || 0;
          transaction.update(userRef, {
            walletBalance: currentBalance + amount
          });

          const transRef = db.collection('transactions').doc();
          transaction.set(transRef, {
            userId,
            amount,
            type: 'top_up',
            status: 'completed',
            description: `Wallet top-up via Stripe`,
            stripeSessionId: session.id,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
          });
        });
        console.log(`Updated wallet for user ${userId} with $${amount}`);
      }
    }

    res.json({ received: true });
  });

  app.use(bodyParser.json());

  // Create Checkout Session for Top-up
  app.post('/api/create-checkout-session', async (req, res) => {
    const { userId, amount } = req.body;

    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [{
          price_data: {
            currency: 'usd',
            product_data: {
              name: 'SkillSwap Credits',
              description: `Top-up your wallet with ${amount} credits`,
            },
            unit_amount: amount * 100,
          },
          quantity: 1,
        }],
        mode: 'payment',
        success_url: `${req.headers.origin}/?tab=learning&topup=success`,
        cancel_url: `${req.headers.origin}/?tab=learning&topup=cancel`,
        metadata: { userId },
      });

      res.json({ url: session.url });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Internal Wallet Transfer (Split Payment)
  app.post('/api/pay-session', async (req, res) => {
    const { learnerId, teacherId, sessionId, amount } = req.body;
    const platformFeePercent = 0.1; // 10%

    try {
      await db.runTransaction(async (transaction) => {
        const learnerRef = db.collection('users').doc(learnerId);
        const teacherRef = db.collection('users').doc(teacherId);
        const sessionRef = db.collection('sessions').doc(sessionId);

        const [learnerDoc, teacherDoc, sessionDoc] = await Promise.all([
          transaction.get(learnerRef),
          transaction.get(teacherRef),
          transaction.get(sessionRef)
        ]);

        if (!learnerDoc.exists || !teacherDoc.exists || !sessionDoc.exists) {
          throw new Error("Missing records");
        }

        const learnerBalance = learnerDoc.data()?.walletBalance || 0;
        if (learnerBalance < amount) {
          throw new Error("Insufficient funds");
        }

        const fee = amount * platformFeePercent;
        const teacherAmount = amount - fee;

        // Update balances
        transaction.update(learnerRef, { walletBalance: learnerBalance - amount });
        transaction.update(teacherRef, { walletBalance: (teacherDoc.data()?.walletBalance || 0) + teacherAmount });
        
        // Update session
        transaction.update(sessionRef, { 
          paymentStatus: 'released',
          status: 'completed'
        });

        // Log transactions
        const lTransRef = db.collection('transactions').doc();
        transaction.set(lTransRef, {
          userId: learnerId,
          amount: -amount,
          type: 'payment',
          status: 'completed',
          description: `Payment for session ${sessionId}`,
          relatedUserId: teacherId,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        const tTransRef = db.collection('transactions').doc();
        transaction.set(tTransRef, {
          userId: teacherId,
          amount: teacherAmount,
          type: 'payment',
          status: 'completed',
          description: `Earnings from session ${sessionId} (after 10% fee)`,
          relatedUserId: learnerId,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      });

      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
