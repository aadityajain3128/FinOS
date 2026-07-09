import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import dashboardRouter from "./dashboard";
import chatRouter from "./chat";
import taxRouter from "./tax";
import gstRouter from "./gst";
import accountingRouter from "./accounting";
import auditRouter from "./audit";
import complianceRouter from "./compliance";
import documentsRouter from "./documents";
import organizationsRouter from "./organizations";
import reportsRouter from "./reports";
import integrationsRouter from "./integrations";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(dashboardRouter);
router.use(chatRouter);
router.use(taxRouter);
router.use(gstRouter);
router.use(accountingRouter);
router.use(auditRouter);
router.use(complianceRouter);
router.use(documentsRouter);
router.use(organizationsRouter);
router.use(reportsRouter);
router.use(integrationsRouter);

export default router;
