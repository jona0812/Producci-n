import Proceso from "../models/mProceso.js";
import mongoose from "mongoose";

const procesoCtr = {};

procesoCtr.listarProcesos = async (req, res) => {
  try {
    let procesos = await Proceso.find();

    return res.status(200).json({ message: "Success", body: procesos });
  } catch (error) {
    console.error("Error al consultar procesos" + error.message);
  }
};

procesoCtr.crearProceso = async (req, res) => {
  try {
    const { nombre } = req.body;

    if (!nombre || !nombre.trim()) {
      return res
        .status(400)
        .json({ message: "El nombre del proceso es requerido" });
    }

    const nuevoProceso = new Proceso({
      nombre: nombre.trim(),
      estado: true, // true = Activo por defecto
    });

    await nuevoProceso.save();

    return res.status(201).json({
      message: "Proceso creado exitosamente",
      body: nuevoProceso,
    });
  } catch (error) {
    console.error("Error al crear proceso: " + error.message);
    return res.status(500).json({
      message: "Error al crear proceso",
      error: error.message,
    });
  }
};

procesoCtr.editarProceso = async (req, res) => {
  try {
    const { id } = req.params;
    const { nombre } = req.body;

    if (!nombre || !nombre.trim()) {
      return res
        .status(400)
        .json({ message: "El nombre del proceso es requerido" });
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID inválido" });
    }

    const procesoActualizado = await Proceso.findByIdAndUpdate(
      id,
      { nombre: nombre.trim() },
      { new: true }
    );

    if (!procesoActualizado) {
      return res.status(404).json({ message: "Proceso no encontrado" });
    }

    return res.status(200).json({
      message: "Proceso actualizado exitosamente",
      body: procesoActualizado,
    });
  } catch (error) {
    console.error("Error al editar proceso: " + error.message);
    return res.status(500).json({
      message: "Error al editar proceso",
      error: error.message,
    });
  }
};

procesoCtr.eliminarProceso = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "ID inválido" });
    }

    const procesoEliminado = await Proceso.findByIdAndDelete(id);

    if (!procesoEliminado) {
      return res.status(404).json({ message: "Proceso no encontrado" });
    }

    return res.status(200).json({
      message: "Proceso eliminado exitosamente",
      body: procesoEliminado,
    });
  } catch (error) {
    console.error("Error al eliminar proceso: " + error.message);
    return res.status(500).json({
      message: "Error al eliminar proceso",
      error: error.message,
    });
  }
};

export default procesoCtr;
