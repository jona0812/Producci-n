import Defectos from "../models/mDefectosCanales.js";
import DefectoGranja from "../models/mDefectosGranjas.js";
import DefectoProceso from "../models/mDefectoProceso.js";
import granjasService from "../services/granjas.service.js";
import defectosService from "../services/defectos.service.js";

const defectosCtr = {};

defectosCtr.guardarCanalesDefectos = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res
        .status(404)
        .json({ message: "No se recibieron los parámetros esperados" });
    }

    // 🔒 VALIDACIÓN DE LÍMITE EN EL SERVIDOR
    // Verificar cuántos registros hay en el día actual
    // Si no envían fecha, tomamos hoy para no romper la validación.
    const fechaRecibida = req.body.fecha
      ? new Date(req.body.fecha)
      : new Date();
    const fechaIso = fechaRecibida.toISOString().split("T")[0];
    const inicioDia = new Date(`${fechaIso}T00:00:00.000Z`);
    const finDia = new Date(`${fechaIso}T23:59:59.999Z`);

    // Contar y también obtener el máximo canal del día para evitar saltos o reinicios por localStorage
    const registrosDelDia = await Defectos.find({
      fecha: { $gte: inicioDia, $lt: finDia },
    })
      .select("canales")
      .lean();

    const LIMITE_CANALES_POR_DIA = 30;
    const maxCanal = registrosDelDia.reduce((max, item) => {
      const canal = Number(item?.canales) || 0;
      return canal > max ? canal : max;
    }, 0);

    const totalRegistros = registrosDelDia.length;

    if (
      totalRegistros >= LIMITE_CANALES_POR_DIA ||
      maxCanal >= LIMITE_CANALES_POR_DIA
    ) {
      const usados = Math.max(totalRegistros, maxCanal);
      console.log(
        `⛔ LÍMITE ALCANZADO: registros=${totalRegistros}, maxCanal=${maxCanal}`,
      );
      return res.status(400).json({
        message: `Límite de ${LIMITE_CANALES_POR_DIA} canales por día alcanzado`,
        status: 400,
        registrosDelDia: totalRegistros,
        maxCanal,
        limite: LIMITE_CANALES_POR_DIA,
        usados,
      });
    }

    // Forzar que el canal que se guarda sea el siguiente al máximo real en BD
    const canalGuardado = Math.min(maxCanal + 1, LIMITE_CANALES_POR_DIA);

    const granja = (req.body.granja ?? "").toString().trim() || "no disponible";
    const granja_id = req.body.granja_id ?? null;
    const defecto_id = req.body.defecto_id ?? null;

    const nuevo = await Defectos.create({
      defecto_granja: !!req.body.defecto_granja,
      defecto_proceso: !!req.body.defecto_proceso,
      canales: canalGuardado,
      defecto_descripcion: req.body.defecto_descripcion,
      granja,
      granja_id,
      defecto_id,
      total: req.body.total,
      encargado: req.body.encargado,
      fecha: new Date(req.body.fecha),
    });
    console.log("✅ DEFECTO GUARDADO:", nuevo);
    return res.status(200).json({
      message: "Registrado",
      body: nuevo,
      maxCanalGuardado: canalGuardado,
    });
  } catch (error) {
    console.error("Error al guardar canales defectos" + error.message);
    return res
      .status(500)
      .json({ message: "Error en el servidor", status: 500 });
  }
};

defectosCtr.consultarInformacion = async (req, res) => {
  try {
    const informacion = await Defectos.find().populate({
      path: "encargado",
      select: "cedula nombre",
    });
    if (!informacion) {
      return res
        .status(200)
        .json({ status: 200, body: [], menssage: "Sin información" });
    }
    console.log("Controller consultar defectos", informacion);
    return res
      .status(200)
      .json({ status: 200, message: "success", body: informacion });
  } catch (error) {
    console.error(
      "Error al consultar información de canales defectos" + error.message,
    );
    return res.status(500).json({});
  }
};

// Consulta los registros del día actual para sincronizar contadores en el front.
defectosCtr.consultarRegistrosHoy = async (_req, res) => {
  try {
    // Usamos el día en UTC para evitar desfases por zona horaria en fechas en formato YYYY-MM-DD
    const hoyIso = new Date().toISOString().split("T")[0]; // YYYY-MM-DD en UTC
    const inicioDia = new Date(`${hoyIso}T00:00:00.000Z`);
    const finDia = new Date(`${hoyIso}T23:59:59.999Z`);

    const registros = await Defectos.find({
      fecha: { $gte: inicioDia, $lt: finDia },
    })
      .sort({ canales: 1 })
      .populate({ path: "encargado", select: "cedula nombre" });

    const maxCanal = registros.reduce((max, item) => {
      const canal = Number(item?.canales) || 0;
      return canal > max ? canal : max;
    }, 0);

    return res.status(200).json({
      status: 200,
      message: "success",
      body: registros,
      count: registros.length,
      maxCanal,
    });
  } catch (error) {
    console.error("Error al consultar registros de hoy: " + error.message);
    return res.status(500).json({
      status: 500,
      message: "Error al consultar registros de hoy",
      body: [],
    });
  }
};

defectosCtr.consultarGranjas = async (req, res) => {
  try {
    let granjas = await granjasService.consultarGranjasActivas();

    if (!granjas) {
      return res
        .status(500)
        .json({ status: 500, message: "No se encontraron granjas", body: [] });
    }

    return res
      .status(200)
      .json({ status: 200, message: "success", body: granjas });
  } catch (error) {
    console.error("Error al consultar las granjas activas" + error.message);

    return res.status(500).json({
      status: 500,
      message: "Error al consultar las granjas",
      body: [],
    });
  }
};

defectosCtr.consultarDefectosGranja = async (_req, res) => {
  try {
    const lista = await DefectoGranja.find().sort({ descripcion: 1 });
    return res
      .status(200)
      .json({ status: 200, message: "success", body: lista });
  } catch (error) {
    console.error("Error al consultar defectos de granja: " + error.message);
    return res.status(500).json({
      status: 500,
      message: "Error al consultar defectos de granja",
      body: [],
    });
  }
};

defectosCtr.consultarDefectosProceso = async (_req, res) => {
  try {
    const lista = await DefectoProceso.find().sort({ descripcion: 1 });
    return res
      .status(200)
      .json({ status: 200, message: "success", body: lista });
  } catch (error) {
    console.error("Error al consultar defectos de proceso: " + error.message);
    return res.status(500).json({
      status: 500,
      message: "Error al consultar defectos de proceso",
      body: [],
    });
  }
};

defectosCtr.exportInformacion = async (req, res) => {
  try {
    const defectos = Defectos.find().cursor();
    await defectosService.exportarInformacion(defectos, res);
  } catch (error) {
    console.log("Error al exportar la información" + error.message);

    return res
      .status(500)
      .json({ status: 500, message: "Error en el servidor ", body: [] });
  }
};

defectosCtr.actualizarGranjaRegistrosHoy = async (req, res) => {
  try {
    const userId = req.userId;
    const granja = (req.body.granja ?? "").toString().trim();
    const granja_id = req.body.granja_id ?? null;

    if (!userId) {
      return res.status(401).json({ status: 401, message: "Sesión inválida" });
    }
    if (!granja || granja.length === 0 || granja_id === null) {
      return res
        .status(400)
        .json({ status: 400, message: "Parámetros de granja inválidos" });
    }

    const hoyIso = new Date().toISOString().split("T")[0];
    const inicioDia = new Date(`${hoyIso}T00:00:00.000Z`);
    const finDia = new Date(`${hoyIso}T23:59:59.999Z`);

    const filtro = {
      fecha: { $gte: inicioDia, $lt: finDia },
      encargado: userId,
    };

    const update = { $set: { granja, granja_id } };

    const resultado = await Defectos.updateMany(filtro, update);

    return res.status(200).json({
      status: 200,
      message: "Granja actualizada en registros de hoy",
      matchedCount: resultado.matchedCount ?? resultado.n ?? 0,
      modifiedCount: resultado.modifiedCount ?? resultado.nModified ?? 0,
    });
  } catch (error) {
    console.error(
      "Error al actualizar granja en registros de hoy: " + error.message,
    );
    return res
      .status(500)
      .json({ status: 500, message: "Error al actualizar granja", body: [] });
  }
};

defectosCtr.reporteDefectosCanalesXmes = async (req, res) => {
  try {
    const qYear = parseInt(req.query.year, 10);
    const qMonth = parseInt(req.query.month, 10); // 1-12

    const year = !isNaN(qYear) ? qYear : undefined;
    const month = !isNaN(qMonth) ? qMonth : undefined;

    // Delegamos la respuesta al servicio (envía la respuesta directamente)
    return await defectosService.reporteDefectosCanalesXmesResponder(req, res);
  } catch (error) {
    console.error(
      "Error al generar el reporte de defectos por canales y mes: " +
        error.message,
    );
    return res
      .status(500)
      .json({ status: 500, message: "Error al generar el reporte", body: [] });
  }
};

defectosCtr.reporteDefectosCanalesDetalle = async (req, res) => {
  try {
    const fecha = req.query.fecha;
    console.log(fecha);
    
    let defectos_granja = [];
    let defectos_proceso = []; 
    let sin_defecto = [];
    let total_sin_defecto =0;
    let total_defecto_granja =0;
    let total_defecto_proceso =0;
    let total_total =0;
    if (!fecha) {
      return res
        .status(400)
        .json({ status: 400, message: "Parámetros incompletos" });
    }
    const fechaObj = new Date(fecha);
    console.log(fechaObj);
    
    const defectos = await Defectos.find({
      fecha: {
        $gte: new Date(fechaObj.setHours(0, 0, 0, 0)),
        $lt: new Date(fechaObj.setHours(23, 59, 59, 999)),
      },
    }).populate({ path: "encargado", select: "cedula nombre" });

    if (!defectos) {
      return res
        .status(200)
        .json({ status: 200, message: "No hay defectos para la fecha indicada", body: [] });
    }

    defectos.forEach(defecto => {
      total_total+=1;
      if(defecto.defecto_granja === true){
        total_defecto_granja +=1;
        const existe = defectos_granja.find(item => item.descripcion === defecto.defecto_descripcion);
        if (existe) {
          existe.cantidad += 1;
        } else {
          defectos_granja.push({ descripcion: defecto.defecto_descripcion, cantidad: 1 });
        }
      } else if(defecto.defecto_proceso === true){

        const existe = defectos_proceso.find(item => item.descripcion === defecto.defecto_descripcion);
        total_defecto_proceso +=1;
        if (existe) {
          existe.cantidad += 1;
        } else {
          defectos_proceso.push({ descripcion: defecto.defecto_descripcion, cantidad: 1 });
        }
      } else {

        const existe = sin_defecto.find(item => item.descripcion === defecto.defecto_descripcion);
        if (existe) {
          existe.cantidad += 1;
        } else {
          sin_defecto.push({ descripcion: defecto.defecto_descripcion, cantidad: 1 });
        }

      }
    });
    total_sin_defecto= sin_defecto.cantidad;

    if (defectos_granja && defectos_proceso && sin_defecto) {
      
      defectos_granja.forEach(item => {

        item.porcentaje = ((item.cantidad / total_total) * 100).toFixed(2) + '%';

      });

      defectos_proceso.forEach(item => {

        item.porcentaje= ((item.cantidad/total_total)*100).toFixed(2) + '%';

      });

      sin_defecto.forEach(item => {
        item.porcentaje = ((item.cantidad/ total_total)*100).toFixed(2) +'%';
      });
    }


    const respuesta = {
      defectos_granja,
      defectos_proceso,
      sin_defecto,
      total_defecto_granja,
      total_defecto_proceso,
      total_sin_defecto,
      total_total
    }
        
    return res.status(200).json({status :200 , message:'sucess' , body: respuesta});
  } catch (error) {
    console.error("Error al consultar detalles de defectos: " + error.message);
    return res.status(500).json({ status: 500, message: "Error al consultar detalles de defectos", body: [] });
  }
}; 

defectosCtr.defectosXmes = (registros) => {
  try {
    console.log("despues de recibir los registros para el reporte", registros);
    
  } catch (error) {
    
  }
}
export default defectosCtr;
