import mongoose from "mongoose";

const hidratacionSchema = new mongoose.Schema({
  usuario_id: { type: mongoose.Types.ObjectId, ref: "colaboradores", required: true },
  granja: { type: String, required: true },
  viaje: { type: Number, required: true },
  sexo: { type: String, required: true },
  edad: { type: Number, required: true },
  detalle_hidratacion: [
    {
      numero_entrada: { type: Number, required: true },
      n_ficho: { type: String, required: true },
      hora_entrada: { type: String, required: true },
      hora_salida: { type: String },
      diferencia_hora_entrada_salida: { type: String },
      peso_inicial: { type: Number, required: true },
      peso_final: { type: Number },
      diferencia_peso_inicial_final: { type: Number },
      encargado_entrada: { type: mongoose.Types.ObjectId, ref: "colaboradores" },
      encargado_salida: { type: mongoose.Types.ObjectId, ref: "colaboradores" },
      hidratacion:{ type: Number },
      estado: { type: Number, required: true },
      _id: false
    },
  ]
},
{
    timestamps: {createdAt: "created_at", updatedAt: "updated_at"}
})
/* En estado 1 proceso 2 finalizado */
const Hidratacion = mongoose.model('hidratacion', hidratacionSchema);

export default Hidratacion;
