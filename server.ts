import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/database.ts';

async function startServer() {
  await db.init();

  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'ironpulse-athletics' });
  });

  app.get('/api/plans', async (_req, res) => {
    try {
      const plans = await db.getPlans();
      res.json(plans);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/trainers', async (_req, res) => {
    try {
      const trainers = await db.getTrainers();
      res.json(trainers);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/sessions', async (_req, res) => {
    try {
      const sessions = await db.getSessions();
      res.json(sessions);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/join', async (req, res) => {
    try {
      const { full_name, email, phone, emergency_contact, plan_id, payment_method, auto_renew } = req.body ?? {};
      if (!full_name || !email || !phone || !plan_id) {
        return res.status(400).json({ error: 'Full name, email, phone, and membership plan are required.' });
      }
      const result = await db.joinMember({
        full_name: String(full_name),
        email: String(email),
        phone: String(phone),
        emergency_contact: String(emergency_contact || phone),
        plan_id: Number(plan_id),
        payment_method: payment_method || 'card',
        auto_renew: auto_renew !== false,
      });
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/sessions/:id/book', async (req, res) => {
    try {
      const sessionId = Number(req.params.id);
      const { email } = req.body ?? {};
      if (!Number.isFinite(sessionId) || !email) {
        return res.status(400).json({ error: 'Valid session ID and member email are required.' });
      }
      const result = await db.bookSession(sessionId, String(email));
      res.status(201).json(result);
    } catch (err) {
      res.status(409).json({ error: (err as Error).message });
    }
  });

  app.get('/api/member/lookup', async (req, res) => {
    try {
      const email = String(req.query.email ?? '').trim();
      if (!email) {
        return res.status(400).json({ error: 'Please provide an email address.' });
      }
      const portalData = await db.lookupMemberPortal(email);
      if (!portalData) {
        return res.status(404).json({ error: 'No member record found for that email address.' });
      }
      res.json(portalData);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/member/checkin', async (req, res) => {
    try {
      const { email, zone_entered } = req.body ?? {};
      if (!email) {
        return res.status(400).json({ error: 'Member email is required.' });
      }
      const record = await db.checkInMember(String(email), String(zone_entered || 'Strength Floor'));
      res.status(201).json(record);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/member/bookings/:id/cancel', async (req, res) => {
    try {
      const bookingId = Number(req.params.id);
      if (!Number.isFinite(bookingId)) {
        return res.status(400).json({ error: 'Invalid booking ID.' });
      }
      await db.cancelBooking(bookingId);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/overview', async (_req, res) => {
    try {
      const overview = await db.getAdminOverview();
      res.json(overview);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.get('/api/admin/attendance', async (_req, res) => {
    try {
      const attendance = await db.getAdminAttendance();
      res.json(attendance);
    } catch (err) {
      res.status(500).json({ error: (err as Error).message });
    }
  });

  app.post('/api/admin/renew', async (req, res) => {
    try {
      const { member_id, plan_id, payment_method } = req.body ?? {};
      if (!member_id) {
        return res.status(400).json({ error: 'member_id is required.' });
      }
      const result = await db.renewMemberSubscription(
        Number(member_id),
        plan_id ? Number(plan_id) : undefined,
        payment_method || 'desk',
      );
      res.status(201).json(result);
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`IronPulse Athletics server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start IronPulse Athletics server:', err);
  process.exit(1);
});
