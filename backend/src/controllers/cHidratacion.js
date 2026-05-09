import Hidratacion from "../models/mHidratacion.js";
import Colaborador from "../models/mColaboradores.js";
import mongoose from "mongoose";


const hidratacionctr = {};

hidratacionctr.registrarHidratacionCompletaPruebas = async (req, res) => {
  try {
    // Buscar colaboradores existentes para usar como encargados
    const colaboradores = await Colaborador.find().limit(2);

    // Si no hay colaboradores, usar ObjectIds temporales (deberías tener colaboradores en la BD)
    const encargadoId1 = colaboradores[0]?._id || new mongoose.Types.ObjectId();
    const encargadoId2 = colaboradores[1]?._id || new mongoose.Types.ObjectId();

    const newHidratacion = [
      {
        granja: "Granja El Porvenir",
        viaje: 1,
        sexo: "Macho",
        edad: 6,
        detalle_hidratacion: [
          {
            numero_entrada: 1,
            n_ficho: 483,
            hora_entrada: "08:00",
            hora_salida: "10:00",
            diferencia_hora_entrada_salida: "02:00",
            peso_inicial: 85.5,
            peso_final: 88.2,
            diferencia_peso_inicial_final: 2.7,
            encargado_salida: encargadoId1,
            encargado_entrada: "María Gómez",
            estado: 1,
          },
          {
            numero_entrada: 2,
            n_ficho: 484,
            hora_entrada: "10:15",
            hora_salida: "12:15",
            diferencia_hora_entrada_salida: "02:00",
            peso_inicial: 90.0,
            peso_final: 92.8,
            diferencia_peso_inicial_final: 2.8,
            encargado_salida: encargadoId2,
            encargado_entrada: "Carlos López",
            estado: 1,
          },
        ],
      },
    ];

    await Hidratacion.insertMany(newHidratacion);
    console.log("Registros de hidratación de prueba creados exitosamente");

    return res.status(201).json({
      message: "Registros de hidratación creados exitosamente",
      count: newHidratacion.length,
    });
  } catch (error) {
    console.log("Error al registrar Hidratación", error.message);
    return res
      .status(400)
      .json({ message: "Error al registrar Hidratación: " + error.message });
  }
};

hidratacionctr.registrarFormatoHidratacion = async (req, res) => {
  try {
    const { granja, viaje, sexo, edad } = req.body;
    const usuarioId = req.userId;

    // Validar que los campos requeridos estén presentes
    if (!granja || !viaje || !sexo || !edad) {
      return res.status(400).json({
        message: "Faltan campos requeridos: granja, viaje, sexo, edad",
      });
    }

    if (!usuarioId) {
      return res.status(401).json({
        message: "Usuario no autenticado",
      });
    }

    // ⭐ VALIDACIÓN: Solo un registro por día (GLOBAL para todos los usuarios)
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

    const existingRecord = await Hidratacion.findOne({
      created_at: { 
        $gte: today,
        $lt: tomorrow
      }
    }).populate('usuario_id', 'nombre');

    if (existingRecord) {
      console.log(`[REGISTRAR HIDRATACIÓN] Ya existe un registro para hoy creado por usuario: ${existingRecord.usuario_id}`);
      return res.status(400).json({
        message: "Ya existe un registro de hidratación para hoy. Solo se permite un registro por día.",
        hasRecord: true,
        recordId: existingRecord._id,
        createdBy: existingRecord.usuario_id,
        data: existingRecord
      });
    }

    // Convertir usuarioId a ObjectId si es necesario
    const userObjectId = mongoose.Types.ObjectId.isValid(usuarioId) 
      ? new mongoose.Types.ObjectId(usuarioId) 
      : usuarioId;

    // Crear el formato de hidratación con detalle_hidratacion vacío
    const nuevoFormato = new Hidratacion({
      usuario_id: "6759a214ab49b4e1af46f988",
      granja,
      viaje,
      sexo,
      edad,
      detalle_hidratacion: [],
    });

    await nuevoFormato.save();

    // Poblar el usuario antes de devolverlo
    await nuevoFormato.populate('usuario_id', 'nombre');

    return res.status(200).json({
      message: "Formato de hidratación creado exitosamente",
      data: nuevoFormato,
    });
  } catch (error) {
    console.log("Error al registrar formato hidratación: " + error.message);
    return res.status(400).json({
      message: "Error al registrar formato hidratación: " + error.message,
    });
  }
};

hidratacionctr.validarHidratacionDia = async (req, res) => {
  try {
    // Obtener el inicio del día actual (00:00:00 UTC)
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    // Obtener el inicio del día siguiente (00:00:00 UTC del próximo día)
    const tomorrow = new Date(today);
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);

    console.log(`[VALIDAR HIDRATACIÓN] Validando: Hoy: ${today}, Mañana: ${tomorrow}`);

    // Buscar si existe CUALQUIER registro de hidratación para hoy (global, no por usuario)
    const existingRecord = await Hidratacion.findOne({
      created_at: { 
        $gte: today,
        $lt: tomorrow
      }
    }).populate('usuario_id', 'nombre');

    if (existingRecord) {
      return res.status(200).json({
        message: "Ya existe un registro de hidratación para hoy",
        body: existingRecord,
      });
    }

    return res.status(200).json({
      message: "No hay registros de hidratación para hoy. Puede ingresar datos.",
      hasRecord: false,
    });
  } catch (error) {
    console.log("Error al validar hidratación del día: " + error.message);
    return res.status(400).json({
      message: "Error al validar hidratación del día: " + error.message,
    });
  }
};

hidratacionctr.registrarDetalleHidratacion = async (req, res) => {
  try {
    const {
      idHidratacion,
      numero_entrada,
      numero_ficho,
      peso_inicial,
      encargado_entrada,
    } = req.body;

    // Validar que los campos requeridos estén presentes
    if (
      !idHidratacion ||
      numero_entrada == null ||
      numero_ficho == null ||
      numero_ficho === '' ||
      peso_inicial == null ||
      !encargado_entrada
    ) {
      return res.status(400).json({
        message:
          "Faltan campos requeridos: idHidratacion, numero_entrada, n_ficho, peso_inicial, encargado",
      });
    }

    const hidratacion = await Hidratacion.findById(idHidratacion);

    if (!hidratacion) {
      return res.status(404).json({
        message: "Registro de hidratación no encontrado",
      });
    }

    const nuevoDetalle = {
      numero_entrada,
      n_ficho: numero_ficho,
      hora_entrada: new Date().toISOString(),
      peso_inicial,
      encargado_entrada,
      estado: 1, // Estado 1 para indicar que el proceso está en curso
    };

    hidratacion.detalle_hidratacion.push(nuevoDetalle);
    await hidratacion.save();

    return res.status(200).json({
      message: "Detalle de hidratación registrado exitosamente",
      data: nuevoDetalle,
    });
  } catch (error) {
    console.log("Error al registrar detalle hidratación: " + error.message);
    return res.status(400).json({
      message: "Error al registrar detalle hidratación: " + error.message,
    });
  }
};

hidratacionctr.finalizarDetalleHidratacion = async (req, res) => {
  try {
    const {
      idHidratacion,
      numero_entrada,
      peso_final,
      encargado_salida,
      peso_inicial,
      hora_entrada,
    } = req.body;

    if (
      !idHidratacion ||
      !numero_entrada ||
      !peso_final ||
      !encargado_salida ||
      !peso_inicial ||
      !hora_entrada
    ) {
      return res.status(400).json({
        message:
          "Faltan campos requeridos: idHidratacion, numero_entrada, peso_final, encargado_salida, peso_inicial, hora_entrada",
      });
    }

    const hidratacion = await Hidratacion.findById(idHidratacion);

    if (!hidratacion) {
      return res.status(404).json({
        message: "Registro de hidratación no encontrado",
      });
    }

    const detalleIndex = hidratacion.detalle_hidratacion.findIndex(
      (detalle) => detalle.numero_entrada === numero_entrada,
    );
    const detalle = hidratacion.detalle_hidratacion[detalleIndex];

    detalle.hora_salida = new Date().toISOString();
    detalle.diferencia_hora_entrada_salida = new Date(
      new Date(detalle.hora_salida) - new Date(hora_entrada),
    )
      .toISOString()
      .slice(11, 19);
    detalle.peso_final = peso_final;
    detalle.diferencia_peso_inicial_final = peso_final - peso_inicial;
    detalle.encargado_salida = encargado_salida;
    detalle.hidratacion = (detalle.diferencia_peso_inicial_final / peso_inicial) * 100; // Calculamos el porcentaje de hidratación
    detalle.estado = 2; // Estado 2 para indicar que el proceso ha finalizado

    await hidratacion.save();

    return res.status(200).json({
      message: "Detalle de hidratación finalizado exitosamente",
      data: detalle,
    });
  } catch (error) {
    console.log("Error al finalizar detalle de hidratación", error.message);
    return res.status(400).json({
      message: "Error al finalizar detalle de hidratación: " + error.message,
    });
  }
};

hidratacionctr.consultarInformacionMesCorriente = async (req, res) => {
  try {
    let detalles_mes = [];
    let datos_resumen_mes = [];

    const yearParam = parseInt(req.query.year, 10);
    const monthParam = parseInt(req.query.month, 10);
    const fechaDesdeParam = req.query.fechaDesde;
    const fechaHastaParam = req.query.fechaHasta;

    let fechaInicioMes;
    let fechaFinMes;

    if (fechaDesdeParam && fechaHastaParam) {
      // Rango de fechas personalizado
      fechaInicioMes = new Date(fechaDesdeParam + 'T00:00:00');
      fechaFinMes = new Date(fechaHastaParam + 'T23:59:59.999');
    } else if (!Number.isNaN(yearParam) && !Number.isNaN(monthParam)) {
      // monthParam llega 1-12
      fechaInicioMes = new Date(yearParam, monthParam - 1, 1, 0, 0, 0, 0);
      // Último día del mes
      fechaFinMes = new Date(yearParam, monthParam, 0, 23, 59, 59, 999);
    } else {
      const fechaActual = new Date();
      fechaInicioMes = new Date(
        fechaActual.getFullYear(),
        fechaActual.getMonth(),
        1,
      );
      fechaFinMes = fechaActual;
    }

    const registros = await Hidratacion.find({
      created_at: {
        $gte: fechaInicioMes,
        $lte: fechaFinMes,
      },
    })
      .populate("detalle_hidratacion.encargado_salida", "nombre")
      .populate("detalle_hidratacion.encargado_entrada", "nombre")
      .lean();

    if (!registros) {
      return res.status(404).json({
        message:
          "No se encontraron registros de hidratación para el mes corriente",
        body: [],
      });
    }

    /* Hacemos cálculos de los valores que necesitamos  */
    registros.forEach((registro) => {
      registro._id = registro._id.toString();
      const detalleObj = {
        _id: registro._id,
        diferencia_tiempo_por_dia: [],
        diferencia_peso_por_dia: [],
        peso_inicial_por_dia: [],
        peso_final_por_dia: [],
        hidratacion: []
        
      };
      registro.detalle_hidratacion.forEach((detalle) => {
        detalleObj.diferencia_tiempo_por_dia.push(
          detalle.diferencia_hora_entrada_salida,
        );
        detalleObj.diferencia_peso_por_dia.push(
          detalle.diferencia_peso_inicial_final,
        );
        detalleObj.peso_inicial_por_dia.push(detalle.peso_inicial);
        detalleObj.peso_final_por_dia.push(detalle.peso_final);
        /* Para calcular el porcentaje de hidratación, lo hacemos con la diferencia de peso dividida por el peso inicial */
        detalleObj.hidratacion.push(detalle.diferencia_peso_inicial_final / detalle.peso_inicial);
      });
      /* Agregamos este mismo objeto a detalles_mes para hacer los cálculos del mes de manera más ágil */
      detalles_mes.push(detalleObj);
    });
    
    detalles_mes.forEach((detalle) => {
      const numero_registros = detalle.peso_inicial_por_dia.length;
      detalle.suma_peso_inicial_por_dia = detalle.peso_inicial_por_dia.reduce(
        (a, b) => a + b,
        0,
      );
      detalle.suma_peso_final_por_dia = detalle.peso_final_por_dia.reduce(
        (a, b) => a + b,
        0,
      );
      detalle.suma_diferencia_peso_por_dia =
        detalle.diferencia_peso_por_dia.reduce((a, b) => a + b, 0);
      detalle.conteo_numero_registros = numero_registros;
      detalle.promedio_peso_inicial_por_dia =
        detalle.suma_peso_inicial_por_dia / numero_registros;
      detalle.promedio_peso_final_por_dia =
        detalle.suma_peso_final_por_dia / numero_registros;
      detalle.promedio_diferencia_peso_por_dia =
        detalle.suma_diferencia_peso_por_dia / numero_registros;
      detalle.hidratacion = detalle.promedio_diferencia_peso_por_dia/ detalle.promedio_peso_inicial_por_dia;

      const tiemposEnSegundos =
        detalle.diferencia_tiempo_por_dia.map(hhmmssToSeconds);
      const sumaTiempos = tiemposEnSegundos.reduce((a, b) => a + b, 0);
      const promedioTiempos =
        tiemposEnSegundos.length > 0
          ? sumaTiempos / tiemposEnSegundos.length
          : 0;
      detalle.suma_tiempo_por_dia = secondsToHHMMSS(sumaTiempos);
      detalle.promedio_tiempo_por_dia = secondsToHHMMSS(promedioTiempos);
    });

    /* Le agregamos la información a la colección que le corresponde */

    registros.forEach((registro) => {
      const detalle = detalles_mes.find(
        (d) => d._id === registro._id.toString()
      );
      if (detalle) {
        registro.detalles_resumidos = {
          suma_peso_inicial_por_dia: detalle.suma_peso_inicial_por_dia,
          suma_peso_final_por_dia: detalle.suma_peso_final_por_dia,
          suma_diferencia_peso_por_dia: detalle.suma_diferencia_peso_por_dia,
          conteo_numero_registros: detalle.conteo_numero_registros,
          promedio_peso_inicial_por_dia: detalle.promedio_peso_inicial_por_dia,
          promedio_peso_final_por_dia: detalle.promedio_peso_final_por_dia,
          promedio_diferencia_peso_por_dia: detalle.promedio_diferencia_peso_por_dia,
          suma_tiempo_por_dia: detalle.suma_tiempo_por_dia,
          promedio_tiempo_por_dia: detalle.promedio_tiempo_por_dia,
          hidratacion: detalle.hidratacion
        };
        datos_resumen_mes.push(registro.detalles_resumidos);
      }
    });
    
    /* Acumular los valores para hacer los totales */
    const cantidad_datos = datos_resumen_mes.length;

    let totales = {
      /* Promedios: suma de los promedios diarios / cantidad de días */
      promedio_peso_inicial: datos_resumen_mes.reduce((a, b) => a + b.promedio_peso_inicial_por_dia, 0) / cantidad_datos,
      promedio_peso_final: datos_resumen_mes.reduce((a, b) => a + b.promedio_peso_final_por_dia, 0) / cantidad_datos,
      promedio_diferencia_peso: datos_resumen_mes.reduce((a, b) => a + b.promedio_diferencia_peso_por_dia, 0) / cantidad_datos,
      promedio_hidratacion: datos_resumen_mes.reduce((a, b) => a + b.hidratacion, 0) / cantidad_datos,
      /* Tiempos */
      suma_tiempo_por_dia: secondsToHHMMSS(datos_resumen_mes.reduce((a, b) => a + hhmmssToSeconds(b.suma_tiempo_por_dia), 0)),
      promedio_tiempo_por_dia: secondsToHHMMSS(datos_resumen_mes.reduce((a, b) => a + hhmmssToSeconds(b.promedio_tiempo_por_dia), 0) / cantidad_datos),
    };

    /* Hidratación total: promedio de diferencia de peso / promedio de peso inicial */
    totales.hidratacion = totales.promedio_diferencia_peso / totales.promedio_peso_inicial;

  
    return res.status(200).json({
      message: "Información del mes corriente obtenida exitosamente",
      data: registros,
      totales: totales
    });
  } catch (error) {
    console.log(
      "Error al consultar informacion del mes corriente",
      error.message,
    );
    return res.status(400).json({
      message:
        "Error al consultar informacion del mes corriente: " + error.message,
    });
  }
};

hidratacionctr.consultarAniosConDatos = async (req, res) => {
  try {
    const resultados = await Hidratacion.aggregate([
      {
        $group: {
          _id: { $year: "$created_at" },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    const years = resultados.map((r) => r._id).filter((y) => y);

    return res.status(200).json({
      message: "Años con datos obtenidos exitosamente",
      data: years,
    });
  } catch (error) {
    console.log("Error al consultar años con datos", error.message);
    return res.status(400).json({
      message: "Error al consultar años con datos: " + error.message,
      data: [],
    });
  }
};

function hhmmssToSeconds(hhmmss) {
  if (!hhmmss || typeof hhmmss !== "string") return 0;
  const [hh, mm, ss] = hhmmss.split(":").map(Number);
  if ([hh, mm, ss].some((n) => Number.isNaN(n))) return 0;
  return hh * 3600 + mm * 60 + ss;
}

function secondsToHHMMSS(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return [hours, minutes, seconds]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

hidratacionctr.cambioHora = async (req, res) => {
  try {
    const { idHidratacion, numero_entrada, hora_entrada, hora_salida } = req.body;
    
    const registro = await Hidratacion.findById(idHidratacion);
    const detalle = registro.detalle_hidratacion.find(d => d.numero_entrada === numero_entrada);
    
    detalle.hora_entrada = hora_entrada;
    detalle.hora_salida = hora_salida;
    const diffMs = new Date(hora_salida) - new Date(hora_entrada);
    detalle.diferencia_hora_entrada_salida = new Date(diffMs).toISOString().slice(11, 19);
    
    await registro.save();
    
    res.status(200).json({
      message: 'Horas actualizadas',
      data: { detalle_actualizado: detalle }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export default hidratacionctr;
