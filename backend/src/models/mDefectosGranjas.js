import mongoose from "mongoose";

// Catálogo de defectos de granja
const defectoGranjaSchema = new mongoose.Schema(
  {
    descripcion: { type: String, required: true },
  }
);

const DefectoGranja = mongoose.model("defectos_granjas", defectoGranjaSchema);

export default DefectoGranja;