import mongoose from "mongoose";

const inyectorasSchema = new mongoose.Schema(
  {
    fecha: { type: Date, required: true },
    hora: { type: String, required: true },
    csalmtqinyeccion: { type: mongoose.Types.Decimal128,
      get: v => v ? Number(v.toString()) : null
     },
    csalmretorno: { type: mongoose.Types.Decimal128,
      get: v => v ? Number(v.toString()) : null
     },
    cenfriadordeplacas: { type: mongoose.Types.Decimal128,
      get: v => v ? Number(v.toString()) : null
     },
    cinicialsinmarinar: { type: mongoose.Types.Decimal128,
      get: v => v ? Number(v.toString()) : null
     },
    pesoinicial: { type: Number },
    ctemperaturademarinado: { type: mongoose.Types.Decimal128,
      get: v => v ? Number(v.toString()) : null
     },
    pesofinal: { type: Number },
    avance: { type: mongoose.Types.Decimal128,
      get: v => v ? Number(v.toString()) : null
     },
    presion: { type: mongoose.Types.Decimal128,
      get: v => v ? Number(v.toString()) : null
     },
    porcentajeinyeccion: { type: mongoose.Types.Decimal128,
      get: v => v ? Number(v.toString()) : null
     },
    ctanquepulmon: { type: mongoose.Types.Decimal128,
      get: v => v ? Number(v.toString()) : null
     },
    equipo: {type: String },
    tipo: { type: String },
    observaciones: { type: String },

    encargado: {
      type: mongoose.Types.ObjectId,
      ref: "colaboradores",
      required: true,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: { getters:true},
    toObject: {getters:true}
  }
);

const Inyectoras = mongoose.model('Inyectoras', inyectorasSchema);

export default Inyectoras;
