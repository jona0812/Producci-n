import mongoose from "mongoose";

const retencionDespresadoSchema = new mongoose.Schema({
  encargado: { type: mongoose.Types.ObjectId, ref: "colaboradores", required: true },
  maquina_id: { type: mongoose.Types.ObjectId, ref: "Maquina", required: true },
  granja: { type: String, required: true },
  granja_id: {type: Number, required: true},
  retencion: { type: Number, required: true }, 
  plaquetero: { type: Number, required: true },
  tanque: { type: Number, required: true },
  pulmon: { type: Number, required: true },
  avance: { type: Number, required: true },
  presion: { type: Number, required: true }, 
  velocidad_linea_hz: { type: Number, required: false},
  ganchos_por_minuto: { type: Number, required: false },
  minutos_por_vuelta: { type: Number, required: false },
  salmuera_de: { type: mongoose.Types.ObjectId, ref: "salmueras", required: true },
  temperatura_salmuera_recilculada: { type: Number, required: true },
  detalle_muestras: [
    {
      muestra: { type: Number, required: true },
      producto: { type: String, required: true },
      temperatura_producto_antes_inyeccion: { type: Number, required: true },
      peso_producto_sin_marinar: { type: Number, required: true },
      peso_producto_marinado: { type: Number, required: true },
      temperatura_producto_marinado: { type: Number, required: true },
      porcentaje_marinado_inicial: { type: Number, required: true },
      peso_producto_congelado: { type: Number, required: true },
      porcentaje_total_de_inyeccion_40: { type: Number, required: true },
      merma_de_inyeccion_total: { type: Number, required: true },
      porcentaje_retencion_de_inyeccion_tecnas: { type: Number, required: true },
      peso_producto_salida_trolley: { type: Number, required: false },
      temperatura_producto_salida_trolley: { type: Number, required: false },
      _id: false
    },
  ]
},
{
  timestamps: { createdAt: "created_at", updatedAt: "updated_at" }
});

const RetencionDespresado = mongoose.model('retenciones_despresado', retencionDespresadoSchema);

export default RetencionDespresado;
