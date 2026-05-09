import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    cedula: { type: Number, required: true, unique: true },
    nombre: { type: String, required: true },
    clave: { type: String },
    isAdmin: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: "createdAt", updatedAt: "updatedAt" },
  }
);

const Colaborador = mongoose.model("colaboradores", userSchema);
export default Colaborador;
