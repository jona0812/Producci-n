import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';
import procesosRoutes from './routes/proceso.route.js';
import colaboradoresRoutes from './routes/colaboradores.route.js';
import authROutes from './routes/auth.routes.js';
import inyectorasRoutes from './routes/inyectoras.route.js';
import defectosRouter from './routes/defectosCanales.routes.js';
import maquinasRoutes from './routes/maquinas.route.js';
import hidratacionRoutes from './routes/hidratacion.route.js';
import retencionDespresadoRoutes from './routes/retencionDespresado.route.js';
import retencionEnteroRoutes from './routes/retencionEntero.route.js';
dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));


app.use('/api/maquinas', maquinasRoutes);
app.use('/api/proceso', procesosRoutes);
app.use('/api/colaboradores', colaboradoresRoutes);
app.use('/api/auth', authROutes);
app.use('/api/inyectoras', inyectorasRoutes);
app.use('/api/canalesdefectos', defectosRouter);
app.use('/api/hidratacion', hidratacionRoutes);
app.use('/api/retencion-despresado', retencionDespresadoRoutes);
app.use('/api/retencion-entero', retencionEnteroRoutes);

export default app; 