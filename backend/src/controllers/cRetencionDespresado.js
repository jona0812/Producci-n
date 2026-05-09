import RetencionDespresado from "../models/mRetencionDespresado.js";
import Salmuera from "../models/mSalmueras.js";
import mongoose from "mongoose";
import "../models/mMaquina.js";

const retencionDespresadoCtr = {};

retencionDespresadoCtr.registrar = async (req, res) => {
  try {
    const {
      encargado,
      maquina_id,
      granja,
      granja_id,
      retencion,
      plaquetero,
      tanque,
      pulmon,
      avance,
      presion,
      velocidad_linea_hz,
      ganchos_por_minuto,
      minutos_por_vuelta,
      salmuera_de,
      temperatura_salmuera_recilculada,
    } = req.body;

    if (!encargado || !maquina_id || !granja || !granja_id || !salmuera_de) {
      return res.status(400).json({ message: "Faltan campos requeridos" });
    }

    const nuevo = await RetencionDespresado.create({
      encargado,
      maquina_id,
      granja,
      granja_id,
      retencion,
      plaquetero,
      tanque,
      pulmon,
      avance,
      presion,
      velocidad_linea_hz,
      ganchos_por_minuto,
      minutos_por_vuelta,
      salmuera_de,
      temperatura_salmuera_recilculada,
    });

    // Hacer populate para devolver datos completos
    const nuevoConDatos = await RetencionDespresado.findById(nuevo._id)
      .populate('encargado', 'nombre')
      .populate('maquina_id', 'documento')
      .populate('salmuera_de', 'descripcion');

    return res
      .status(200)
      .json({ message: "Registrado exitosamente", body: nuevoConDatos });
  } catch (error) {
    console.error("Error al registrar retención despresado: " + error.message);
    return res
      .status(500)
      .json({ message: "Error en el servidor", status: 500 });
  }
};

retencionDespresadoCtr.registrarMuestra = async (req, res) => {
  try {
    const {
      _id,
      muestra,
      producto,
      temperatura_producto_antes_inyeccion,
      peso_producto_sin_marinar,
      peso_producto_marinado,
      temperatura_producto_marinado,
      peso_producto_salida_trolley,
      temperatura_producto_salida_trolley,
      peso_producto_congelado,
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(_id)) {
      return res.status(400).json({ message: "El id proporcionado no es válido" });
    }

    if (
      !muestra ||
      !producto ||
      !temperatura_producto_antes_inyeccion ||
      !peso_producto_sin_marinar ||
      !peso_producto_marinado ||
      !temperatura_producto_marinado || 
      !peso_producto_congelado
    ) {
      return res.status(400).json({ message: "Faltan campos requeridos" });
    }

    const registro = await RetencionDespresado.findById(_id);

    if (!registro) {
      return res.status(404).json({ message: "Registro de retención despresado no encontrado" });
    }

    const porcentaje_marinado_inicial = ((peso_producto_marinado - peso_producto_sin_marinar) / peso_producto_sin_marinar) * 100;
    const porcentaje_total_de_inyeccion_40 = ((peso_producto_congelado - peso_producto_sin_marinar) / peso_producto_sin_marinar) * 100;
    const merma_de_inyeccion_total = porcentaje_marinado_inicial - porcentaje_total_de_inyeccion_40;
    const porcentaje_retencion_de_inyeccion_tecnas = (porcentaje_total_de_inyeccion_40 / porcentaje_marinado_inicial) * 100;

    registro.detalle_muestras.push({
      muestra,
      producto,
      temperatura_producto_antes_inyeccion,
      peso_producto_sin_marinar,
      peso_producto_marinado,
      temperatura_producto_marinado,
      porcentaje_marinado_inicial,
      peso_producto_congelado,
      porcentaje_total_de_inyeccion_40,
      merma_de_inyeccion_total,
      porcentaje_retencion_de_inyeccion_tecnas,
      peso_producto_salida_trolley,
      temperatura_producto_salida_trolley,
    });

    await registro.save();

    return res.status(200).json({ message: "Muestra registrada exitosamente", body: registro });
  } catch (error) {
    console.error("Error al registrar muestras: " + error.message);
    return res
      .status(500)
      .json({
        message: "Error en el servidor al registrar muestras",
        status: 500,
      });
  }
};

retencionDespresadoCtr.reporteMensual = async (req, res) => {
  try {
    const { fechaDesde, fechaHasta } = req.query;
    
    let fecha_inicio, fecha_fin;
    
    if (fechaDesde && fechaHasta) {
      // Si vienen fechas desde el frontend, usarlas
      fecha_inicio = new Date(fechaDesde);
      fecha_inicio.setHours(0, 0, 0, 0);
      fecha_fin = new Date(fechaHasta);
      fecha_fin.setHours(23, 59, 59, 999);
    } else {
      // Si no, usar el mes actual como antes
      const hoy = new Date();
      fecha_inicio = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      fecha_fin = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 23, 59, 59, 999);
    }

    console.log("fechas", fecha_inicio, fecha_fin);
    
    const registros = await RetencionDespresado.find({
      created_at: { $gte: fecha_inicio, $lte: fecha_fin }
    }).populate('encargado', 'nombre').populate('maquina_id', 'documento').populate('salmuera_de', 'descripcion');

    const camposPromedio = [
      'temperatura_producto_antes_inyeccion',
      'peso_producto_sin_marinar',
      'peso_producto_marinado',
      'temperatura_producto_marinado',
      'porcentaje_marinado_inicial',
      'peso_producto_congelado',
      'porcentaje_total_de_inyeccion_40',
      'merma_de_inyeccion_total',
      'porcentaje_retencion_de_inyeccion_tecnas',
    ];

    const informacionPorDia = {};

    console.log(registros ,"registros");
    
    registros.forEach(registro => {
      const fecha = registro.created_at.toISOString().split('T')[0];
      
      if (!informacionPorDia[fecha]) {
        informacionPorDia[fecha] = { muestras: [], granja: registro.granja, encargado: registro.encargado, maquina_id: registro.maquina_id, salmuera_de: registro.salmuera_de, _id: registro._id, granja_id: registro.granja_id, granja: registro.granja, maquina: registro.maquina_id };
      }
      informacionPorDia[fecha].muestras.push(...registro.detalle_muestras);
    });

    const promediosPorDia = Object.entries(informacionPorDia).map(([fecha, datos]) => {
      const { muestras } = datos;
      const cantidad = muestras.length;

      const promedios = {};
      camposPromedio.forEach(campo => {
        const suma = muestras.reduce((acc, muestra) => acc + (muestra[campo] || 0), 0);
        promedios[campo] = cantidad > 0 ? parseFloat((suma / cantidad).toFixed(2)) : 0;
      });
      console.log(datos);
      
      return {
        fecha,
        cantidad_muestras: cantidad,
        promedios,
        _id: datos._id,
        granja: datos.granja,
        maquina: datos.maquina_id?.documento ?? '—'
      };
    });

    return res.status(200).json({ message: "Reporte mensual", body: promediosPorDia });

  } catch (error) {

    console.error("Error al consultar reporte mensual:", error.message);
    return res.status(500).json({ message: "Error en el servidor", status: 500 });

  }
}

retencionDespresadoCtr.consultarPorId = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "El id proporcionado no es válido" });
    }

    const registro = await RetencionDespresado.findById(id)
      .populate('encargado', 'nombre')
      .populate('maquina_id', 'documento')
      .populate('salmuera_de', 'descripcion');

    if (!registro) {
      return res.status(404).json({ message: "Registro no encontrado" });
    }

    return res.status(200).json({ message: "Registro encontrado", body: registro });
  } catch (error) {
    console.error("Error al consultar registro por id:", error.message);
    return res.status(500).json({ message: "Error en el servidor", status: 500 });
  }
};

retencionDespresadoCtr.validarRetencionDia = async(req, res) => {
  try {
    const hoy = new Date();
    const fecha_inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0, 0);
    const fecha_fin = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 23, 59, 59, 999);

    const existeRegistro = await RetencionDespresado.findOne({
      created_at: { $gte: fecha_inicio, $lte: fecha_fin }
    }).populate('encargado', 'nombre').populate('maquina_id', 'documento').populate('salmuera_de', 'descripcion');

    return res.status(200).json({ message: "Validación de retención del día", body: existeRegistro });

  } catch (error) {
    console.error("Error al validar retención del día:", error.message);
    return res.status(500).json({ message: "Error en el servidor", status: 500 });
  }
}

retencionDespresadoCtr.consultarSalmueras = async(req, res) => {
  try {
    const salmueras = await Salmuera.find({ estado: 1 }).select('_id descripcion').sort({ descripcion: 1 });
    return res.status(200).json({ message: "Salmueras consultadas exitosamente", body: salmueras });
  } catch (error) {
    console.error("Error al consultar salmueras:", error.message);
    return res.status(500).json({ message: "Error en el servidor", status: 500 });
  }
}



export default retencionDespresadoCtr;
