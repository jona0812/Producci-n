import mongoose from "mongoose";

// Catálogo de defectos de proceso
const defectoProcesoSchema = new mongoose.Schema(
	{
		descripcion: { type: String, required: true },
	}
);

const DefectoProceso = mongoose.model("defectos_proceso",defectoProcesoSchema);

export default DefectoProceso;
