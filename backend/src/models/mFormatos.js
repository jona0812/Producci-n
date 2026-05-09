import mongoose from "mongoose";

const formatoSchema= new mongoose.Schema({
    proceso: {type: String },
    subproceso: {type: String },
    version: {type: String },
    nombre: {type: String },
    fecha: {type: String },
    estado: {type: Number },
},
{
    timestamps: {createdAt: "created_at", updatedAt: "updated_at"}
}
)