import mongoose from "mongoose";
import RetencionEntero from "../models/mRetencionEntero.js";

const retencionEnteroCtr = {};

retencionEnteroCtr.registrar_planilla_dia = async (req, res) => {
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

    if (!encargado || !maquina_id || !granja || !granja_id || !retencion || !plaquetero || !tanque || !salmuera_de) {
      return res.status(400).json({ message: "Faltan campos requeridos" });
    }

    const nuevo = await RetencionEntero.create({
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
    const nuevoConDatos = await RetencionEntero.findById(nuevo._id)
      .populate('encargado', 'nombre')
      .populate('maquina_id', 'documento')
      .populate('salmuera_de', 'descripcion');

    return res
      .status(200)
      .json({ message: "Registrado exitosamente", body: nuevoConDatos });
  } catch (error) {
    console.error("Error al registrar retención entero: " + error.message);
    return res
      .status(500)
      .json({ message: "Error en el servidor" + error.message, status: 500 });
  }
};

retencionEnteroCtr.registrar_muestra = async (req, res) => {
  try {

    const { _id, muestra, tem_salida_chiller, peso_inicial_salida_chiller, peso_despues_escurrido, peso_producto_marinado, peso_producto_congelado, peso_producto_salida_trolley, temperatura_producto_salida_trolley, temperatura_producto_marinado } = req.body;

    if (!mongoose.Types.ObjectId.isValid(_id) || !tem_salida_chiller || !peso_inicial_salida_chiller || !peso_despues_escurrido || !peso_producto_marinado || !peso_producto_congelado || !temperatura_producto_marinado) {

      return res.status(400).json({ message: "Faltan campos requeridos" });

    }

    const registro = await RetencionEntero.findById(_id);

    if (!registro) {
      return res.status(404).json({ message: "Registro no encontrado" });
    }

    const porcentaje_escurrido_en_linea = ((peso_despues_escurrido - peso_inicial_salida_chiller) / peso_inicial_salida_chiller) * 100;
    const gramos_ganados_iny = peso_producto_marinado - peso_despues_escurrido;
    const porcentaje_marinado_inicial = ((peso_producto_marinado - peso_despues_escurrido) / peso_despues_escurrido) * 100;
    const gramos_perdidos_escurrido = peso_producto_congelado - peso_producto_marinado;
    const porcentaje_total_de_inyeccion_cuarenta = (peso_producto_congelado - peso_despues_escurrido) / peso_despues_escurrido * 100;
    const merma_inyeccion_total = (peso_producto_marinado - peso_producto_congelado) / peso_producto_marinado * 100;
    const porcentaje_retencion_de_inyeccion_tecnas = ((porcentaje_total_de_inyeccion_cuarenta) / porcentaje_marinado_inicial) * 100;

    registro.detalle_muestras.push({
      muestra,
      temperatura_pollo_salida_chiller: tem_salida_chiller,
      peso_inicial_salida_chiller,
      peso_despues_escurrido,
      porcentaje_escurrido_en_linea,
      peso_producto_marinado,
      gramos_ganados_iny,
      temperatura_producto_marinado,
      porcentaje_marinado_inicial,
      peso_producto_congelado,
      gramos_perdidos_escurrido,
      porcentaje_total_de_inyeccion_cuarenta,
      merma_inyeccion_total,
      porcentaje_retencion_de_inyeccion_tecnas,
      peso_producto_salida_trolley,
      temperatura_producto_salida_trolley
    });

    await registro.save();

    return res.status(200).json({ message: "Muestra registrada exitosamente" });
  } catch (error) {
    console.error("Error al registrar muestra: " + error.message);
    return res.status(500).json({ message: "Error en el servidor" + error.message, status: 500 });
  }

};

retencionEnteroCtr.validar_planilla_dia = async (req, res) => {
  try {
    const hoy = new Date();
    const fecha_inicio = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 0, 0, 0, 0);
    const fecha_fin = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 23, 59, 59, 999);

    const existeRegistro = await RetencionEntero.findOne({
      created_at: { $gte: fecha_inicio, $lte: fecha_fin }
    }).populate('encargado', 'nombre').populate('maquina_id', 'documento').populate('salmuera_de', 'descripcion');

    return res.status(200).json({ message: "Validación de retención del día", body: existeRegistro });

  } catch (error) {
    console.error("Error al validar retención entero del día:", error.message);
    return res.status(500).json({ message: "Error en el servidor", status: 500 });
  }
}

retencionEnteroCtr.informacion_mes_corriente = async (req, res) => {
  try {

    console.log("Iniciando proceso de consulta para el mes corriente...");

    const { fecha_inicio, fecha_fin } = req.query;
    let fecha_inicial, fecha_final;
    let informacion_por_dia = {};
    let informacion_por_dia_final = [];


    if (fecha_inicio && fecha_fin) {
      fecha_inicial = new Date(fecha_inicio);
      fecha_inicial.setHours(0, 0, 0, 0);
      fecha_final = new Date(fecha_fin);
      fecha_final.setHours(23, 59, 59, 999);
    } else {
      const hoy = new Date();
      fecha_inicial = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      fecha_final = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 23, 59, 59, 999);
    }



    const registros = await RetencionEntero.find({
      created_at: { $gte: fecha_inicial, $lte: fecha_final }
    }).populate('encargado', 'nombre').populate('maquina_id', 'documento').populate('salmuera_de', 'descripcion');

    if (!registros || registros.length === 0) {
      console.log("NO se encontraron registros para el mes corriente. ");

      return res.status(404).json({ message: "No se encontraron registros para el mes corriente" });
    }

    const composPromedio = [
      'temperatura_pollo_salida_chiller',
      'peso_inicial_salida_chiller',
      'peso_despues_escurrido',
      'porcentaje_escurrido_en_linea',
      'peso_producto_marinado',
      'temperatura_producto_marinado',
      'porcentaje_marinado_inicial',
      'peso_producto_congelado',
      'gramos_perdidos_escurrido',
      'porcentaje_total_de_inyeccion_cuarenta',
      'merma_inyeccion_total',
      'porcentaje_retencion_de_inyeccion_tecnas',
      'gramos_ganados_iny'
    ];

    console.log("Procesando los registros encontrados...");

    registros.forEach(registro => {
      const fecha = registro.created_at.toISOString().split('T')[0];

      if (!informacion_por_dia[fecha]) {
        informacion_por_dia[fecha] = {
          _id: registro._id,
          granja: registro.granja,
          encargado: registro.encargado,
          maquina_id: registro.maquina_id,
          salmuera_de: registro.salmuera_de,
          muestras_dia: registro.detalle_muestras.length,
          fecha: registro.created_at,
          informacion_maquina: [{
            velocidad_linea_hz: registro.velocidad_linea_hz,
            ganchos_por_minuto: registro.ganchos_por_minuto,
            minutos_por_vuelta: registro.minutos_por_vuelta,
            temperatura_salmuera_recilculada: registro.temperatura_salmuera_recilculada,
          }],
          informacion_muestreo: [
            {
              retencion: registro.retencion,
              plaquetero: registro.plaquetero,
              tanque: registro.tanque,
              pulmon: registro.pulmon,
              avance: registro.avance,
              presion: registro.presion,
            },
          ],
          muestras: [],
          totales_dia: {},
        };

        // Inicializar los campos de suma a 0
        composPromedio.forEach(campo => {
          informacion_por_dia[fecha].totales_dia[campo] = 0;
        });
      }

      informacion_por_dia[fecha].muestras.push(...registro.detalle_muestras);
      console.log("Generando sumas por dia");

      // Sumar todos los valores de los detalles para ese día
      registro.detalle_muestras.forEach(muestra => {
        composPromedio.forEach(campo => {
          if (muestra[campo] !== undefined) {
            informacion_por_dia[fecha].totales_dia[campo] += muestra[campo];
          }
        });
      });
    });

    Object.entries(informacion_por_dia).forEach(([fecha, value]) => {

      
      value.totales_dia.temperatura_pollo_salida_chiller = value.totales_dia.temperatura_pollo_salida_chiller / value.muestras_dia;
      value.totales_dia.peso_inicial_salida_chiller = value.totales_dia.peso_inicial_salida_chiller / value.muestras_dia;
      value.totales_dia.peso_despues_escurrido = value.totales_dia.peso_despues_escurrido / value.muestras_dia;
      value.totales_dia.porcentaje_escurrido_en_linea = value.totales_dia.porcentaje_escurrido_en_linea / value.muestras_dia;
      value.totales_dia.peso_producto_marinado = value.totales_dia.peso_producto_marinado / value.muestras_dia;
      value.totales_dia.temperatura_producto_marinado = value.totales_dia.temperatura_producto_marinado / value.muestras_dia;
      value.totales_dia.porcentaje_marinado_inicial = value.totales_dia.porcentaje_marinado_inicial / value.muestras_dia;
      value.totales_dia.gramos_ganados_iny = value.totales_dia.gramos_ganados_iny / value.muestras_dia;
      value.totales_dia.peso_producto_congelado = value.totales_dia.peso_producto_congelado/  value.muestras_dia;
      value.totales_dia.gramos_perdidos_escurrido = value.totales_dia.gramos_perdidos_escurrido / value.muestras_dia;
      value.totales_dia.porcentaje_total_de_inyeccion_cuarenta= value.totales_dia.porcentaje_total_de_inyeccion_cuarenta / value.muestras_dia;
      value.totales_dia.merma_inyeccion_total = value.totales_dia.merma_inyeccion_total / value.muestras_dia;
      value.totales_dia.porcentaje_retencion_de_inyeccion_tecnas = value.totales_dia.porcentaje_retencion_de_inyeccion_tecnas / value.muestras_dia;
    });
 
    /* Haciendo totales con los valores calculados */
    Object.entries(informacion_por_dia).forEach(([fecha, value]) => {
      value.totales_dia.porcentaje_escurrido_en_linea = (value.totales_dia.peso_despues_escurrido - value.totales_dia.peso_inicial_salida_chiller) / value.totales_dia.peso_inicial_salida_chiller * 100;
      value.totales_dia.gramos_ganados_iny = value.totales_dia.peso_producto_marinado - value.totales_dia.peso_despues_escurrido;
      value.totales_dia.porcentaje_marinado_inicial = (value.totales_dia.peso_producto_marinado - value.totales_dia.peso_despues_escurrido) / value.totales_dia.peso_despues_escurrido * 100;
      value.totales_dia.gramos_perdidos_escurrido = value.totales_dia.peso_producto_congelado - value.totales_dia.peso_producto_marinado;
      value.totales_dia.porcentaje_total_de_inyeccion_cuarenta = (value.totales_dia.peso_producto_congelado - value.totales_dia.peso_despues_escurrido) / value.totales_dia.peso_despues_escurrido * 100;
      value.totales_dia.merma_inyeccion_total = (value.totales_dia.peso_producto_marinado - value.totales_dia.peso_producto_congelado) / value.totales_dia.peso_producto_marinado * 100;
      value.totales_dia.porcentaje_retencion_de_inyeccion_tecnas = (value.totales_dia.porcentaje_total_de_inyeccion_cuarenta / value.totales_dia.porcentaje_marinado_inicial) * 100;
    });

    Object.entries(informacion_por_dia).forEach(([fecha, value]) => {
      informacion_por_dia_final.push(value);
    });
    
    return res.status(200).json({ message: "Información del mes corriente", body: informacion_por_dia_final });
  } catch (error) {
    console.error("Error al obtener información del mes corriente:", error.message);
    return res.status(500).json({ message: "Error en el servidor", status: 500 });
  }
}

export default retencionEnteroCtr;
