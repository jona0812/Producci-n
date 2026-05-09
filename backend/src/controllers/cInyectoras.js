import Inyectoras from "../models/mInyectoras.js";
import { mongoose, Types } from "mongoose";
import Colaborador from "../models/mColaboradores.js";

const inyectorasCtr = {};

inyectorasCtr.getInformacion = async (req, res) => {
  try {

    const inyectoras = await Inyectoras.find().populate({path : 'encargado', select : 'cedula nombre'}).sort({ fecha: -1, _id: -1 });
    return res.status(200).json({ mensaje: "success", body: inyectoras });

  }catch (error) {
  
    console.error("Error al obtener información de inyectoras" + error.message);
    return res.status(500).json({ mensaje: "Error del servidor" });

  }
};

inyectorasCtr.crearInyectora = async (req, res) => {
  try {
    const {
      fecha,
      hora,
      csalmtqinyeccion,
      csalmretorno,
      cenfriadordeplacas,
      cinicialsinmarinar,
      pesoinicial,
      ctemperaturademarinado,
      pesofinal,
      avance,
      presion,
      porcentajeinyeccion,
      ctanquepulmon,
      equipo,
      tipo,
      observaciones,
      encargado
    } = req.body;

    // Validar campos requeridos
    if (!fecha || !hora || !encargado) {
      return res.status(400).json({ 
        mensaje: "Error", 
        error: "Los campos fecha, hora y encargado son obligatorios" 
      });
    }

    // Crear nueva inyectora
    const nuevaInyectora = new Inyectoras({
      fecha: new Date(fecha),
      hora,
      csalmtqinyeccion,
      csalmretorno,
      cenfriadordeplacas,
      cinicialsinmarinar,
      pesoinicial,
      ctemperaturademarinado,
      pesofinal,
      avance,
      presion,
      porcentajeinyeccion,
      ctanquepulmon,
      equipo,
      tipo,
      observaciones,
      encargado
    });

    const inyectoraGuardada = await nuevaInyectora.save();
    
    // Mostrar en consola del servidor
    console.log('NUEVA INYECTORA GUARDADA:', inyectoraGuardada);

    return res.status(200).json({ 
      mensaje: "Inyectora creada exitosamente", 
      body: inyectoraGuardada 
    });
  } catch (error) {
    console.error("Error al crear inyectora:", error.message);
    return res.status(500).json({ 
      mensaje: "Error del servidor", 
      error: error.message 
    });
  }
};

inyectorasCtr.getReportePorMaquina = async (req, res) => {
  console.log("Generando reporte por máquina...", req.query);

  try {
    // Agregar los registros por equipo y por mes
    const report = await Inyectoras.aggregate([
      {
        $group: {
          _id: {
            equipo: "$equipo",
            año: { $year: "$fecha" },
            mes: { $month: "$fecha" }
          },
          cantidad: { $sum: 1 }
        }
      },
      {
        $sort: {
          "_id.año": -1,
          "_id.mes": -1,
          "_id.equipo": 1
        }
      },
      {
        $group: {
          _id: {
            año: "$_id.año",
            mes: "$_id.mes"
          },
          equipos: {
            $push: {
              equipo: "$_id.equipo",
              cantidad: "$cantidad"
            }
          },
          totalMes: { $sum: "$cantidad" }
        }
      },
      {
        $sort: {
          "_id.año": -1,
          "_id.mes": -1
        }
      }
    ]);
    console.log(report, "mmm");
    
    return res.status(200).json({ 
      mensaje: "success", 
      body: report 
    });
  } catch (error) {
    console.error("Error en getReportePorMaquina:", error);
    return res.status(500).json({
      mensaje: "Error del servidor",
      error: error.message
    });
  }
};

export default inyectorasCtr;
