import express, { type NextFunction, type Request, type Response } from 'express'
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { AppError, globalErrorHandling } from './common/utils/globalErrorHandling';
import authRouter from './modules/auth/auth.controller.js';
import userRouter from "./modules/users/user.controller.js";
import ConnectionDB from './DB/connectionDB.js';
import ConnectRedis from './DB/connection.redis.js';

const app = express()
const port = 3000

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
})



const bootstrap = async () => {
  app.use(express.json(), cors(), helmet(), limiter)

  await ConnectionDB()
  await ConnectRedis()

  app.use("/auth",authRouter);
  app.use("/users", userRouter);

  app.get('/', (req: Request, res: Response, next: NextFunction) => {
    res.status(200).json({ message: "hello on my app" })
  })

  app.use("{/*demo}", (req: Request, res: Response, next: NextFunction) => {
    throw new AppError(`Url:${req.originalUrl} with method:${req.method} not found`, 404)
    
  })

  app.use(globalErrorHandling)

  app.listen(port, () => console.log(`Example app listening on port ${port}!`))
}

export default bootstrap;