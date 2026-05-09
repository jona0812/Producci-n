import { Router } from "express";
import retencionDespresadoCtr from "../controllers/cRetencionDespresado.js";
import { verificarToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.post('/registrar', verificarToken, retencionDespresadoCtr.registrar);
router.post('/registrar-muestra', verificarToken, retencionDespresadoCtr.registrarMuestra);
router.get('/consultar-informacion-por-mes', verificarToken, retencionDespresadoCtr.reporteMensual);
router.get('/consultar/:id', verificarToken, retencionDespresadoCtr.consultarPorId);
router.get('/validar-retencion-dia', verificarToken, retencionDespresadoCtr.validarRetencionDia);
router.get('/consultar-salmueras', verificarToken, retencionDespresadoCtr.consultarSalmueras);

export default router;
