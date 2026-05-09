import { Router } from "express";
import retencionEnteroCtr from "../controllers/cRetencionEntero.js";
import { verificarToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.post('/registrar', verificarToken, retencionEnteroCtr.registrar_planilla_dia);
router.post('/registrar-muestra', verificarToken, retencionEnteroCtr.registrar_muestra);
router.get('/validar-dia', verificarToken, retencionEnteroCtr.validar_planilla_dia);
router.get('/informacion-mes-corriente', verificarToken, retencionEnteroCtr.informacion_mes_corriente);

export default router;
