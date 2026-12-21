import { Router } from 'express';
import { ManualSeason } from '../../../shared/types';
import { requireAdmin } from '../auth/authMiddleware';
import { updateConfig } from '../config/configStore';
import { asyncHandler } from '../lib/asyncHandler';
import { getSeasonalStatus } from '../seasons/seasonCalendar';

const MANUAL_SEASONS: ManualSeason[] = ['none', 'christmas', 'newyear', 'easter'];

const router = Router();
router.use(requireAdmin);

router.get('/admin/settings/seasonal', (_req, res) => {
  res.json(getSeasonalStatus());
});

router.put(
  '/admin/settings/seasonal',
  asyncHandler(async (req, res) => {
    const { autoEnabled, manualSeason } = req.body as {
      autoEnabled?: unknown;
      manualSeason?: unknown;
    };
    if (autoEnabled !== undefined && typeof autoEnabled !== 'boolean') {
      res.status(400).json({ error: 'autoEnabled muss true oder false sein' });
      return;
    }
    if (manualSeason !== undefined && !MANUAL_SEASONS.includes(manualSeason as ManualSeason)) {
      res.status(400).json({ error: 'manualSeason muss none, christmas, newyear oder easter sein' });
      return;
    }
    await updateConfig((cfg) => {
      if (autoEnabled !== undefined) cfg.seasonal.autoEnabled = autoEnabled;
      if (manualSeason !== undefined) cfg.seasonal.manualSeason = manualSeason as ManualSeason;
      return cfg;
    });
    res.json(getSeasonalStatus());
  })
);

export default router;
