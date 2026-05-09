import { Router } from "express";
import defectosCtr from "../controllers/cDefectosCanales.js";
import { verificarToken } from "../middlewares/auth.middleware.js";
 

const router = Router();

router.post('/registrar-canales-defectos', verificarToken,defectosCtr.guardarCanalesDefectos);

router.get('/consultar-registros-hoy', verificarToken, defectosCtr.consultarRegistrosHoy);
router.get('/consultar-granjas', defectosCtr.consultarGranjas);
router.get('/consultar-defectos-granja', verificarToken, defectosCtr.consultarDefectosGranja);
router.get('/consultar-defectos-proceso', verificarToken, defectosCtr.consultarDefectosProceso);
router.put('/actualizar-granja-hoy', verificarToken, defectosCtr.actualizarGranjaRegistrosHoy);
router.get('/exportar-defectos-canales',  defectosCtr.exportInformacion);
router.get('/defectos-canales-mes', verificarToken,defectosCtr.reporteDefectosCanalesXmes);
router.get('/defectos-canales-detalle' , defectosCtr.reporteDefectosCanalesDetalle);

export default router;