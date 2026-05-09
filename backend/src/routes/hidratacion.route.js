import { Router } from "express";
import hidratacionctr from "../controllers/cHidratacion.js";
import { verificarToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.post('/registrar_hidratacion', verificarToken , hidratacionctr.registrarFormatoHidratacion);
router.get('/validar_hidratacion_dia', verificarToken , hidratacionctr.validarHidratacionDia);
router.post('/registrar_detalle_hidratacion', verificarToken , hidratacionctr.registrarDetalleHidratacion);
router.post('/finalizar_detalle_hidratacion',verificarToken , hidratacionctr.finalizarDetalleHidratacion);
router.get('/consultar_informacion', verificarToken, hidratacionctr.consultarInformacionMesCorriente);
router.get('/consultar_anios', verificarToken, hidratacionctr.consultarAniosConDatos);
router.put('/actualizar_horas_detalle', verificarToken, hidratacionctr.cambioHora);

export default router;  