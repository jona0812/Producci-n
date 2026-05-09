import { Router } from "express";
import maquinasCtr from "../controllers/cMaquinas.js";

const router = Router();

router.get("/", maquinasCtr.getMaquinas);

export default router;
