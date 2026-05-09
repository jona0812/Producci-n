import { Router } from "express";
import inyectorasCtr from "../controllers/cInyectoras.js";
import { verificarToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.get('/consultar_informacion', verificarToken, inyectorasCtr.getInformacion);
router.get('/reporte_por_maquinas', verificarToken, inyectorasCtr.getReportePorMaquina);
router.post('/crear', verificarToken, inyectorasCtr.crearInyectora);

export default router;