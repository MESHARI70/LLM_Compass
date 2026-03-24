import { Router, type IRouter } from "express";
import healthRouter from "./health";
import hardwareRouter from "./hardware";
import analyzeRouter from "./analyze";

const router: IRouter = Router();

router.use(healthRouter);
router.use(hardwareRouter);
router.use(analyzeRouter);

export default router;
