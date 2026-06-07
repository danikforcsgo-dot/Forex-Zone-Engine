import { Router, type IRouter } from "express";
import healthRouter from "./health";
import pairsRouter from "./pairs";
import zonesRouter from "./zones";
import signalsRouter from "./signals";
import journalRouter from "./journal";
import alertsRouter from "./alerts";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(pairsRouter);
router.use(zonesRouter);
router.use(signalsRouter);
router.use(journalRouter);
router.use(alertsRouter);
router.use(dashboardRouter);

export default router;
