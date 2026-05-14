import { Router, type IRouter } from "express";
import healthRouter from "./health";
import feedRouter from "./feed";
import postsRouter from "./posts";
import usersRouter from "./users";
import notificationsRouter from "./notifications";
import messagesRouter from "./messages";

const router: IRouter = Router();

router.use(healthRouter);
router.use(feedRouter);
router.use(postsRouter);
router.use(usersRouter);
router.use(notificationsRouter);
router.use(messagesRouter);

export default router;
