import mongoose  from "mongoose";

const defectosCanales = new mongoose.Schema({

    defecto_granja: { type: Boolean, required: true },
    defecto_proceso: { type: Boolean, required: true },
    canales: { type: Number, required: true },
    defecto_descripcion: { type: String, required: true },
    granja: { type: String, required: true },
    granja_id: {type: Number , required: true},
    total: { type: String, required: true },
    fecha: { type: Date, required: true },
    defecto_id: { type: mongoose.Types.ObjectId, required: false },
    encargado: {
        type: mongoose.Types.ObjectId,
        ref: "colaboradores",
        required: true
    }
},
{
    timestamps: {createdAt: "created_at", updatedAt: "updated_at"},
    toJSON: {getters:true},
    toObject: {getters: true}
}

);

const Defectos = mongoose.model('defectos_canales', defectosCanales);

export default Defectos;