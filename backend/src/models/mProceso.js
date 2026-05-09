import mongoose from "mongoose";

const procesoSchema = new mongoose.Schema(
  {
    nombre: { type: String },
    estado: { type: Boolean, default: true },
  },
  {
    timestamps: true,
  }
);

const Proceso = mongoose.model("Proceso", procesoSchema);

export default Proceso;
