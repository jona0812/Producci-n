import { Router } from "express";
import procesoCtr from "../controllers/cProceso.js";
import { verificarToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.get("/listarProcesos",verificarToken , procesoCtr.listarProcesos);
router.post("/crearProceso", verificarToken ,procesoCtr.crearProceso);
router.put("/editarProceso/:id", verificarToken , procesoCtr.editarProceso);
router.delete("/eliminarProceso/:id", verificarToken ,procesoCtr.eliminarProceso);

export default router;
