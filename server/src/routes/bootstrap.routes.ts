import { Router } from 'express';
import { getGuestSessionHeader, type AuthenticatedRequest } from '../middleware/auth.js';
import { loadBootstrapData } from '../utils/bootstrapData.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const authedReq = req as AuthenticatedRequest;
    const guestSessionId = getGuestSessionHeader(req);
    const data = await loadBootstrapData(authedReq.user ?? null, guestSessionId);
    res.json({ ok: true, data });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ ok: false, error: 'Gagal memuat data dari MySQL.' });
  }
});

export default router;
