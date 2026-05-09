import mongoose from "mongoose";

const salmuераSchema = new mongoose.Schema({
  descripcion: { type: String, required: true },
  estado: { type: Number, required: true },
  encargado: { type: mongoose.Types.ObjectId, ref: "colaboradores", required: true },
},
{
  timestamps: { createdAt: "created_at", updatedAt: "updated_at" }
});

const Salmuera = mongoose.model('salmueras', salmuераSchema);

export default Salmuera;
