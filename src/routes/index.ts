import { Router } from "express";
import { authRouter } from "../modules/auth/auth.routes.js";
import { chatRouter } from "../modules/chat/chat.routes.js";
import { contactRouter } from "../modules/contact/contact.routes.js";
import { donorsRouter } from "../modules/donors/donors.routes.js";
import { fundingsRouter } from "../modules/fundings/fundings.routes.js";
import { requestsRouter } from "../modules/requests/requests.routes.js";
import { statsRouter } from "../modules/stats/stats.routes.js";
import { usersRouter } from "../modules/users/users.routes.js";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/donors", donorsRouter);
apiRouter.use("/requests", requestsRouter);
apiRouter.use("/fundings", fundingsRouter);
apiRouter.use("/stats", statsRouter);
apiRouter.use("/chat", chatRouter);
apiRouter.use("/contact", contactRouter);
