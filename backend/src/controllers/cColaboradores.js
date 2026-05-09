import Colaboradores from "../models/mColaboradores.js";
import bcrypt from "bcrypt";
import mongoose from "mongoose";

const colaboradoresCtr = {};

colaboradoresCtr.listarColaboradores = async (req, res) => {
  try {
    console.log("en colaboradors listar");

    let colaboradores = await Colaboradores.find();

    return res.status(200).json({ message: "success", body: colaboradores });

  } catch (error) {

    console.error("Error al consultar colaboradores" + error.message);
    return res.status(500).json({message:' Error en el servidor '})

  }
};

colaboradoresCtr.encriptarPass = async (req, res) => {
  try {
    let colaboradores = await Colaboradores.find();
    if (!colaboradores) {
      return res.status(204).json({
        message: "no se encontraron colaboradores",
        status: 204,
        body: [],
      });
    }

    for (let index = 0; index < colaboradores.length; index++) {
      console.log(colaboradores[index].clave);
      console.log(colaboradores[index]);
      const id = colaboradores[index]._id;
      const clave = colaboradores[index].clave;
      const contrasenaHash = await bcrypt.hash(clave, 10);
      console.log("clave encriptada", contrasenaHash);

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({ mensaje: "Id no válido" });
      }

      const actualizado = await Colaboradores.findByIdAndUpdate(
        id,
        { $set: { clave: contrasenaHash } },
        {
          new: true,
          runValidators: true,
          context: "query",
        }
      );

      console.log(actualizado);

      if (!actualizado) {
        return res.status(404).json({ message: "Colaborador no encontrado" });
      }
      /* const contrasenaHas= await bcrypt.hash(element.clave, 10); */
    }

    console.log("Hola desdes encriptar pass");

    return res.status(200).json({ message: "success", body: colaboradores });
  } catch (error) {
    return res.status(404).json({ status: 404, message: error.message });
  }
};

colaboradoresCtr.guardarColaborador = async (req, res) => {
  
  try {
    let informacion = req.body;
    let clave = informacion.clave;
    let isAdmin = informacion.isAdmin;
    let cedula = informacion.cedula;
    let nombre= informacion.nombre;
    let contrasenaHash = await bcrypt.hash(clave, 10);

    const guardar_colaborador = await Colaboradores.create({
    cedula: cedula,
    nombre: nombre,
    clave: contrasenaHash,
    isAdmin: isAdmin,
  });
  return res.status(200).json({ message: "success", body: guardar_colaborador });
  } catch (error) {
    
    return res.status(500).json({ message: "Error al guardar colaborador: " + error.message });
  }
  
};

colaboradoresCtr.actualizarColaborador = async (req, res) => {
  try {
    const { id } = req.params;
    const { cedula, nombre, isAdmin } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Id no válido" });
    }

    const actualizado = await Colaboradores.findByIdAndUpdate(
      id,
      { $set: { cedula, nombre, isAdmin } },
      {
        new: true,
        runValidators: true,
        context: "query",
      }
    );

    return res.status(200).json({ message: "success", body: actualizado });
  } catch (error) {
    return res.status(404).json({ status: 404, message: error.message });
  }
};

export default colaboradoresCtr;
