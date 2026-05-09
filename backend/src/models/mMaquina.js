import mongoose from "mongoose";

const maquinaSchema = new mongoose.Schema({
  documento: { type: String, required: true }
}, { collection: 'maquina' });

const Maquina = mongoose.model('Maquina', maquinaSchema, 'maquina'); // Especifica el nombre de la colección como 'maquina'

export default Maquina;
