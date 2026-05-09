import { Router } from "express";
import colaboradoresCtr from "../controllers/cColaboradores.js"
import { verificarToken } from "../middlewares/auth.middleware.js";

const router = Router();

router.get('/listarColaboradores', verificarToken,colaboradoresCtr.listarColaboradores);
router.get('/encriptacion',  verificarToken,colaboradoresCtr.encriptarPass);
router.post('/guardarColaborador',  verificarToken,colaboradoresCtr.guardarColaborador);
router.put('/actualizarColaborador/:id', verificarToken, colaboradoresCtr.actualizarColaborador);


export default router;