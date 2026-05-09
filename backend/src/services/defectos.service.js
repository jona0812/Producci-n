import ExcelJS from "exceljs";
import defectosCtr from "../controllers/cDefectosCanales.js";
import Defectos from "../models/mDefectosCanales.js";

const defectosService = {};

defectosService.exportarInformacion = async (cursor, res) => {
  try {
    
 // Headers de descarga
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", "attachment; filename=defectos.xlsx");

    const workbook = new ExcelJS.stream.xlsx.WorkbookWriter({
      stream: res,
      useStyles: true,
      useSharedStrings: true,
    });

    const sheet = workbook.addWorksheet("Defectos canales");

    // ⚠️ Define columnas UNA sola vez (usa las keys que usarás en datos)
    sheet.columns = [
      { header: "Granja", key: "granja", width: 30 },
      { header: "Defecto", key: "defecto_descripcion", width: 35 },
    ];

    // ----- Fila 1: Título (con merge) -----
    // Crea una fila con 10 celdas para poder hacer merge A1:J1
    const tituloRow = sheet.addRow([
      "CARACTERIZACIÓN DE LOS DEFECTOS EN CANALES",
      "", "", "", "", "", "", "", "", ""
    ]);
    // Merge antes del commit
    sheet.mergeCells("A1:J1");
    const cellTitulo = sheet.getCell("A1");
    cellTitulo.font = { bold: true, size: 16 };
    cellTitulo.alignment = { horizontal: "center" };
    tituloRow.commit(); 

    // ----- Fila 2: Encabezados -----
    const headerRow = sheet.addRow(["Granja", "Defecto"]);
    headerRow.font = { bold: true };
    headerRow.commit(); 

    // ----- Filas de datos -----
    for await (const doc of cursor) {
      sheet.addRow({
        granja: doc.granja ?? "",
        defecto_descripcion: doc.defecto_descripcion ?? "",
      }).commit();
    }

    await sheet.commit();      
    await workbook.commit();   

    // No llames res.end(); ExcelJS lo maneja con el stream del workbook.commit()
    console.log("Excel generado y enviado correctamente");

  } catch (error) {

    console.log(error.message);
    console.error("Error hacer la exportación de la información.");
    
  }
};

async function porcentajesPorDia(conteosPorDia, opts) {
  opts = opts || {};
  var decimales = typeof opts.decimales === "number" ? opts.decimales : 2;
  var out = {};

  Object.keys(conteosPorDia).forEach(function (fecha) {
    var fila = conteosPorDia[fecha] || {};
    var a = Number(fila.A || 0);
    var bGranja = Number(fila["B granja"] || 0);
    var bProceso = Number(fila["B proceso"] || 0);

    var totalDia = a + bGranja + bProceso;

    function pct(x) {
      if (totalDia === 0) return 0;
      return Number(((x / totalDia) * 100).toFixed(decimales));
    }

    var result = {
      A: pct(a),
      BG: pct(bGranja),
      BP: pct(bProceso),
      Granja: fila.Granja || "—",   // ✅ AHORA SÍ SALE LA GRANJA
      fecha: fila.fecha
    };

    out[fecha] = result;
  });

  return out;
}

function contarDefectosGlobal(rows, opts) {
  opts = opts || {};
  var decimales = typeof opts.decimales === 'number' ? opts.decimales : 2;

  var map = Object.create(null);
  var total = 0;

  for (var i = 0; i < rows.length; i++) {
    var raw = (rows[i].defecto_descripcion ?? '').toString().trim();
    if (!raw) continue;
    var normalizada = raw.toUpperCase().replace(/\s+/g, ' ');
    map[normalizada] = (map[normalizada] || 0) + 1;
    total += 1;
  }

  var resultado = Object.entries(map).map(function ([descripcion, count]) {
    var porcentaje = total === 0 ? 0 : Number(((count / total) * 100).toFixed(decimales));
    return { descripcion, count, porcentaje };
  });

  resultado.sort((a, b) => b.count - a.count);
  return resultado;
}

/* =====================================================
   REPORTE MENSUAL
===================================================== */

defectosService.reporteDefectosCanalesXmesResponder = async function (req, res) {
  try {
    const qYear = parseInt(req.query.year, 10);
    const qMonth = parseInt(req.query.month, 10);
    const fechaDesdeParam = req.query.fechaDesde;
    const fechaHastaParam = req.query.fechaHasta;

    let inicioMes;
    let inicioMesSiguiente;

    if (fechaDesdeParam && fechaHastaParam) {
      // Rango de fechas personalizado
      inicioMes = new Date(fechaDesdeParam + 'T00:00:00.000Z');
      inicioMesSiguiente = new Date(fechaHastaParam + 'T23:59:59.999Z');
    } else {
      const ahora = new Date();
      const y = !isNaN(qYear) ? qYear : ahora.getFullYear();
      const m = !isNaN(qMonth) && qMonth >= 1 && qMonth <= 12 ? qMonth : (ahora.getMonth() + 1);

      inicioMes = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0, 0));
      inicioMesSiguiente = new Date(Date.UTC(y, m, 1, 0, 0, 0, 0));
    }

    const rows = await Defectos.find(
      { fecha: { $gte: inicioMes, $lte: inicioMesSiguiente } },
      { fecha: 1, granja: 1, defecto_granja: 1, defecto_proceso: 1, total: 1 }
    ).lean();

    this.DetalleReporteDefectosCanales(rows);
    const grupos = {};
    let cantidad_defectos_granja = 0;
    let cantidad_defectos_proceso = 0;
    let cantidad_sin_defecto = 0;

    for (const element of rows) {
      const fecha = new Date(element.fecha).toISOString().slice(0, 10);
      const totalRaw = (element.total ?? '').toString().trim().toUpperCase();

      if (!grupos[fecha]) {
        grupos[fecha] = {
          A: 0,
          'B granja': 0,
          'B proceso': 0,
          fecha: fecha,
          Granja: element.granja || "—"   // ✅ GUARDAMOS LA GRANJA DESDE EL INICIO
        };
      }

      if (totalRaw.startsWith('A')) {
        grupos[fecha]['A'] += 1;
        cantidad_sin_defecto += 1;
      } else if (totalRaw.startsWith('B')) {
        if (element.defecto_granja) {
          grupos[fecha]['B granja'] += 1;
          cantidad_defectos_granja += 1;
        }
        if (element.defecto_proceso) {
          grupos[fecha]['B proceso'] += 1;
          cantidad_defectos_proceso += 1;
        }
      }
    }

    const informacionPorcentajes = await porcentajesPorDia(grupos, { decimales: 2 });
    const defectosCanalesAcumulados = contarDefectosGlobal(rows);

    const total = cantidad_sin_defecto + cantidad_defectos_granja + cantidad_defectos_proceso;

    const totalesxdefecto = {
      cantidad_sin_defecto,
      cantidad_defectos_granja,
      cantidad_defectos_proceso,
      pct_sin_defecto: total ? Number(((cantidad_sin_defecto / total) * 100).toFixed(2)) : 0,
      pct_defecto_granja: total ? Number(((cantidad_defectos_granja / total) * 100).toFixed(2)) : 0,
      pct_defecto_proceso: total ? Number(((cantidad_defectos_proceso / total) * 100).toFixed(2)) : 0,
    };

    return res.status(200).json({
      status: 200,
      message: 'success',
      body: {
        porcentajes_x_dia: Object.values(informacionPorcentajes),
        defectosCanalesAcumulados,
        totalesxdefecto
      }
    });

  } catch (error) {
    console.error('Error en reporte mensual:', error);
    return res.status(500).json({ status: 500, message: 'Error al generar el reporte', body: [] });
  }
};

defectosService.DetalleReporteDefectosCanales =(registros) =>  { 
  try {
    console.log(registros, "-----------------------------------------");
    
  } catch (error) {
    
  }
}

export default defectosService;
