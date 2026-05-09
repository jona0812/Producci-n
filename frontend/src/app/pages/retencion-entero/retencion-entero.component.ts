import { Component, OnInit, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RetencionEnteroService } from '../../services/retencion-entero/retencion-entero.service';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-retencion-entero',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [RetencionEnteroService],
  templateUrl: './retencion-entero.component.html',
  styleUrl: './retencion-entero.component.css',
})
export class RetencionEnteroComponent implements OnInit {
  constructor(
    private retencionEnteroService: RetencionEnteroService,
    private elementRef: ElementRef
  ) {}

  // =============================================
  // PROPIEDADES - Datos
  // =============================================
  reporte: any[] = [];
  reporteOriginal: any[] = [];
  filteredRows: any[] = [];
  loading = false;
  errorMessage = '';

  // =============================================
  // PROPIEDADES - Filtros
  // =============================================
  showFiltros = false;
  fechaDesde = '';
  fechaHasta = '';
  fechaError = '';
  granjas: string[] = [];
  selectedGranja = '';
  isGranjaOpen = false;
  maquinas: string[] = [];
  selectedMaquina = '';
  isMaquinaOpen = false;

  // =============================================
  // PROPIEDADES - Modal
  // =============================================
  registroSeleccionado: any = null;
  modalVisible = false;
  detalleCompleto: any = null;

  // =============================================
  // CONFIGURACIÓN - Columnas de la tabla principal
  // =============================================

  /** Orden de las columnas en la tabla */
  headersOrdenados: string[] = [
    'fecha',
    'granja',
    'maquina',
    'muestras',
    'temperatura_pollo_salida_chiller',
    'peso_inicial_salida_chiller',
    'peso_despues_escurrido_linea',
    'porcentaje_escurrido_linea',
    'peso_producto_marinado',
    'gramos_ganados_iny',
    'temperatura_producto_marinado',
    'porcentaje_marinado_inicial',
    'peso_producto_congelado',
    'gramos_perdidos_escurrido',
    'porcentaje_total_iny_40',
    'merma_inyeccion_total',
    'porcentaje_retencion_inyeccion_tecnas',
  ];

  /** Nombres visibles para cada columna */
  readonly headersAlias: Record<string, string> = {
    fecha: 'FECHA',
    granja: 'GRANJA',
    maquina: 'MÁQUINA',
    muestras: 'MUESTRAS',
    temperatura_pollo_salida_chiller: '°C POLLO SALIDA CHILLER',
    peso_inicial_salida_chiller: 'PESO INICIAL SALIDA CHILLER (g)',
    peso_despues_escurrido_linea: 'PESO ESCURRIDO LÍNEA (g)',
    porcentaje_escurrido_linea: '% ESCURRIDO LÍNEA',
    peso_producto_marinado: 'PESO MARINADO (g)',
    gramos_ganados_iny: 'GRAMOS GANADOS INY (g)',
    temperatura_producto_marinado: '°C PRODUCTO MARINADO',
    porcentaje_marinado_inicial: '% MARINADO INICIAL',
    peso_producto_congelado: 'PESO CONGELADO (g)',
    gramos_perdidos_escurrido: 'GRAMOS PERDIDOS ESCURRIDO (g)',
    porcentaje_total_iny_40: '% TOTAL INY. (40%)',
    merma_inyeccion_total: 'MERMA INYECCIÓN TOTAL (g)',
    porcentaje_retencion_inyeccion_tecnas: '% RETENCIÓN INY. TECNAS',
  };

  /** Columnas con valores enteros (pesos y gramos) */
  readonly columnasEnteras: Set<string> = new Set([
    'peso_producto_marinado',
    'gramos_ganados_iny',
    'peso_producto_congelado',
    'merma_inyeccion_total',
  ]);

  /** Columnas formateadas con 1 decimal */
  readonly columnas1Decimal: Set<string> = new Set([
    'temperatura_pollo_salida_chiller',
    'peso_inicial_salida_chiller',
    'peso_despues_escurrido_linea',
    'temperatura_producto_marinado',
    'gramos_perdidos_escurrido',
    'porcentaje_retencion_inyeccion_tecnas',
  ]);

  /** Columnas numéricas que se promedian en la fila TOTALES (las demás se suman) */
  readonly columnasPromedio: Set<string> = new Set([
    'temperatura_pollo_salida_chiller',
    'porcentaje_escurrido_linea',
    'temperatura_producto_marinado',
    'porcentaje_marinado_inicial',
    'porcentaje_total_iny_40',
    'merma_inyeccion_total',
    'porcentaje_retencion_inyeccion_tecnas',
  ]);

  /** Columnas de texto (no participan en cálculos numéricos) */
  readonly columnasTexto: Set<string> = new Set([
    'fecha', 'granja', 'maquina', 'muestras',
  ]);

  // =============================================
  // CONFIGURACIÓN - Parámetros de máquina (modal)
  // =============================================

  /** Claves de los parámetros de máquina en orden de visualización */
  paramsMaquinaKeys: string[] = [
    'retencion', 'plaquetero', 'tanque', 'pulmon', 'avance', 'presion',
    'velocidad_linea_hz', 'ganchos_por_minuto', 'minutos_por_vuelta',
    'temperatura_salmuera_recilculada',
  ];

  /** Nombres visibles para cada parámetro de máquina */
  readonly paramsMaquinaAlias: Record<string, string> = {
    retencion: 'Retención',
    plaquetero: 'Plaquetero',
    tanque: 'Tanque',
    pulmon: 'Pulmón',
    avance: 'Avance',
    presion: 'Presión',
    velocidad_linea_hz: 'Vel. línea (Hz)',
    ganchos_por_minuto: 'Ganchos/min',
    minutos_por_vuelta: 'Min/vuelta',
    temperatura_salmuera_recilculada: '°C Salmuera recirculada',
  };

  // =============================================
  // CICLO DE VIDA
  // =============================================

  ngOnInit(): void {
    this.onGetReporte();
  }

  /** Cierra filtros y dropdowns al hacer clic fuera del panel */
  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const filtrosPanel = this.elementRef.nativeElement.querySelector('[class*="z-50"]');
    const filtrosButton = this.elementRef.nativeElement.querySelector('[title="Filtros"]');

    if (filtrosPanel && !filtrosPanel.contains(target) && !filtrosButton.contains(target)) {
      this.showFiltros = false;
      this.isGranjaOpen = false;
      this.isMaquinaOpen = false;
    }
  }

  // =============================================
  // CARGA DE DATOS
  // =============================================

  /** Consulta el reporte del mes corriente y transforma los datos para la tabla */
  onGetReporte(): void {
    this.loading = true;
    this.errorMessage = '';

    this.retencionEnteroService.getReporte().subscribe({
      next: (data: any) => {
        const registros = data.body || [];
        this.reporteOriginal = registros;

        this.reporte = registros.map((reg: any) => this.calcularFilaDesdeReg(reg));

        this.extraerGranjas();
        this.extraerMaquinas();
        this.filtrarReporte();
        this.loading = false;
      },
      error: (error: any) => {
        console.error('Error al obtener reporte:', error);
        this.errorMessage = 'Error al cargar los datos. Intente nuevamente.';
        this.loading = false;
      },
    });
  }

  // =============================================
  // CÁLCULO DESDE MUESTRAS CRUDAS
  // =============================================

  /** Recalcula los promedios desde las muestras crudas del registro (promedio simple de cada campo) */
  private calcularFilaDesdeReg(reg: any): any {
    const muestras = reg.muestras || [];
    const n = muestras.length;

    if (n === 0) {
      return {
        _id: reg._id, fecha: reg.fecha, granja: reg.granja,
        maquina: reg.maquina_id?.documento || '', muestras: 0,
        temperatura_pollo_salida_chiller: '', peso_despues_escurrido_linea: '',
        porcentaje_escurrido_linea: '', peso_producto_marinado: '',
        gramos_ganados_iny: '', temperatura_producto_marinado: '',
        porcentaje_marinado_inicial: '', peso_producto_congelado: '',
        gramos_perdidos_escurrido: '', porcentaje_total_iny_40: '',
        merma_inyeccion_total: '', porcentaje_retencion_inyeccion_tecnas: '',
      };
    }

    const avg = (campo: string) => muestras.reduce((s: number, m: any) => s + (m[campo] || 0), 0) / n;

    return {
      _id: reg._id,
      fecha: reg.fecha,
      granja: reg.granja,
      maquina: reg.maquina_id?.documento || '',
      muestras: n,
      temperatura_pollo_salida_chiller: avg('temperatura_pollo_salida_chiller'),
      peso_inicial_salida_chiller: avg('peso_inicial_salida_chiller'),
      peso_despues_escurrido_linea: avg('peso_despues_escurrido'),
      porcentaje_escurrido_linea: avg('porcentaje_escurrido_en_linea'),
      peso_producto_marinado: avg('peso_producto_marinado'),
      gramos_ganados_iny: avg('gramos_ganados_iny'),
      temperatura_producto_marinado: avg('temperatura_producto_marinado'),
      porcentaje_marinado_inicial: avg('porcentaje_marinado_inicial'),
      peso_producto_congelado: avg('peso_producto_congelado'),
      gramos_perdidos_escurrido: avg('gramos_perdidos_escurrido'),
      porcentaje_total_iny_40: avg('porcentaje_total_de_inyeccion_cuarenta'),
      merma_inyeccion_total: avg('merma_inyeccion_total'),
      porcentaje_retencion_inyeccion_tecnas: avg('porcentaje_retencion_de_inyeccion_tecnas'),
    };
  }

  // =============================================
  // FILTROS
  // =============================================

  toggleFiltros(): void { this.showFiltros = !this.showFiltros; }
  toggleGranja(): void  { this.isGranjaOpen = !this.isGranjaOpen; }
  toggleMaquina(): void { this.isMaquinaOpen = !this.isMaquinaOpen; }

  selectGranja(g: string): void {
    this.selectedGranja = g;
    this.isGranjaOpen = false;
    this.filtrarReporte();
  }

  selectMaquina(m: string): void {
    this.selectedMaquina = m;
    this.isMaquinaOpen = false;
    this.filtrarReporte();
  }

  onFechaChange(): void {
    this.fechaError = '';
    if (this.fechaDesde && this.fechaHasta && new Date(this.fechaDesde) > new Date(this.fechaHasta)) {
      this.fechaError = 'La fecha de inicio no puede ser mayor que la fecha final';
    } else {
      this.filtrarReporte();
    }
  }

  limpiarFiltros(): void {
    this.fechaDesde = '';
    this.fechaHasta = '';
    this.selectedGranja = '';
    this.selectedMaquina = '';
    this.fechaError = '';
    this.filtrarReporte();
  }

  /** Extrae la lista única de granjas del reporte */
  private extraerGranjas(): void {
    this.granjas = [...new Set(this.reporte.map((r: any) => r.granja).filter(Boolean))].sort();
  }

  /** Extrae la lista única de máquinas del reporte */
  private extraerMaquinas(): void {
    this.maquinas = [...new Set(this.reporte.map((r: any) => r.maquina).filter(Boolean))].sort();
  }

  /** Aplica los filtros activos sobre el reporte y actualiza filteredRows */
  filtrarReporte(): void {
    this.filteredRows = this.reporte.filter((fila: any) => {
      if (this.selectedGranja && fila.granja !== this.selectedGranja) return false;
      if (this.selectedMaquina && fila.maquina !== this.selectedMaquina) return false;

      if (this.fechaDesde || this.fechaHasta) {
        const fechaReg = new Date(fila.fecha);
        if (this.fechaDesde && fechaReg < new Date(this.fechaDesde)) return false;
        if (this.fechaHasta) {
          const hasta = new Date(this.fechaHasta);
          hasta.setDate(hasta.getDate() + 1);
          if (fechaReg >= hasta) return false;
        }
      }
      return true;
    });
  }

  // =============================================
  // MODAL
  // =============================================

  /** Abre el modal con el detalle completo del registro seleccionado */
  abrirModal(registro: any): void {
    const original = this.reporteOriginal.find((r) => r._id === registro._id);
    this.registroSeleccionado = original || registro;
    this.detalleCompleto = original || registro;
    this.modalVisible = false;
    setTimeout(() => (this.modalVisible = true), 10);
  }

  cerrarModal(): void {
    if (!this.registroSeleccionado) return;
    this.modalVisible = false;
    setTimeout(() => (this.registroSeleccionado = null), 200);
  }

  /** Obtiene un parámetro de máquina buscando en informacion_muestreo e informacion_maquina */
  getParamMaquina(key: string): any {
    if (!this.detalleCompleto) return '—';
    const muestreo = this.detalleCompleto.informacion_muestreo?.[0] || {};
    const maquina = this.detalleCompleto.informacion_maquina?.[0] || {};
    return muestreo[key] ?? maquina[key] ?? '—';
  }

  getNumeroMuestras(): number {
    return this.detalleCompleto?.muestras?.length || 0;
  }

  // =============================================
  // FORMATO DE DATOS
  // =============================================

  /** Formatea una fecha ISO a dd/mm/yyyy */
  formatFecha(fecha: string): string {
    if (!fecha) return '—';
    return new Date(fecha).toLocaleDateString('es-CO', {
      year: 'numeric', month: '2-digit', day: '2-digit',
    });
  }

  /** Agrega separador de miles (punto) a la parte entera de un número ya formateado */
  private addThousandsSep(str: string): string {
    const [intPart, decPart] = str.split('.');
    const sign = intPart.startsWith('-') ? '-' : '';
    const digits = intPart.replace('-', '');
    const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return decPart !== undefined ? sign + formatted + '.' + decPart : sign + formatted;
  }

  /** Formatea un número con 2 decimales (corrige errores de precisión de JS) */
  formatNumber(value: any): string {
    if (value == null || value === '' || value === '—') return '—';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '—';
    return this.addThousandsSep((Math.round(num * 100) / 100).toFixed(2));
  }

  /** Formatea un número como entero (sin decimales) */
  formatInteger(value: any): string {
    if (value == null || value === '' || value === '—') return '—';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return isNaN(num) ? '—' : this.addThousandsSep(Math.round(num).toString());
  }

  /** Formatea un número con 1 decimal */
  format1Decimal(value: any): string {
    if (value == null || value === '' || value === '—') return '—';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '—';
    return this.addThousandsSep((Math.round(num * 10) / 10).toFixed(1));
  }

  /**
   * Formatea el valor de una celda según el tipo de columna.
   * Se usa en la tabla principal y en la exportación para evitar lógica duplicada.
   */
  formatCelda(header: string, valor: any): string {
    if (this.columnasTexto.has(header)) {
      return header === 'fecha' ? this.formatFecha(valor) : (valor ?? '—');
    }
    if (this.columnasEnteras.has(header)) return this.formatInteger(valor);
    if (this.columnas1Decimal.has(header)) return this.format1Decimal(valor);
    return this.formatNumber(valor);
  }

  // =============================================
  // CÁLCULO DE TOTALES / PROMEDIOS (fila TOTALES)
  // =============================================

  /** Calcula los totales y promedios de las filas filtradas para el tfoot de la tabla */
  getTotalPromedios(): any {
    if (!this.filteredRows.length) return {};

    const columnasNumericas = this.headersOrdenados.filter((h) => !this.columnasTexto.has(h));
    const totales: any = {};

    // Inicializar y sumar
    columnasNumericas.forEach((col) => (totales[col] = 0));
    this.filteredRows.forEach((fila) => {
      columnasNumericas.forEach((col) => {
        totales[col] += fila[col] || 0;
      });
    });

    // Promediar las columnas que corresponden (temperaturas y porcentajes)
    const count = this.filteredRows.length;
    this.columnasPromedio.forEach((col) => {
      if (totales[col] !== undefined) totales[col] /= count;
    });

    return totales;
  }

  // =============================================
  // EXPORTAR A EXCEL - RESUMEN MENSUAL
  // =============================================

  exportarExcelResumen(): void {
    if (this.filteredRows.length === 0) {
      Swal.fire('Advertencia', 'No hay registros para exportar', 'warning');
      return;
    }

    try {
      // Encabezados
      const datos: any[] = [
        this.headersOrdenados.map((h) => this.headersAlias[h]),
      ];

      // Filas de datos formateados
      this.filteredRows.forEach((fila: any) => {
        datos.push(this.headersOrdenados.map((h) => this.formatCelda(h, fila[h])));
      });

      // Fila de promedios
      const promedios = this.getTotalPromedios();
      datos.push([]);
      datos.push(
        this.headersOrdenados.map((h, i) => {
          if (i === 0) return 'PROMEDIOS';
          if (this.columnasTexto.has(h)) return '';
          return this.formatCelda(h, promedios[h]);
        })
      );

      const hoja = XLSX.utils.aoa_to_sheet(datos);
      hoja['!cols'] = this.headersOrdenados.map(() => ({ wch: 18 }));

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, hoja, 'Resumen Retención');
      XLSX.writeFile(workbook, `Retencion_Entero_Resumen_${this.fechaDesde || 'Completo'}_${this.fechaHasta || ''}.xlsx`);

      Swal.fire('Éxito', 'Archivo exportado correctamente', 'success');
    } catch (error) {
      console.error('Error al exportar Excel Resumen:', error);
      Swal.fire('Error', 'Error al exportar el archivo', 'error');
    }
  }

  // =============================================
  // EXPORTAR A EXCEL - DETALLES POR MUESTRA
  // =============================================

  /** Encabezados para la hoja de detalles (muestras individuales) */
  private readonly detalleHeaders = [
    'FECHA', 'GRANJA', 'MÁQUINA', 'MUESTRA',
    '°C POLLO SALIDA CHILLER', 'PESO SIN MARINAR (g)', 'PESO ESCURRIDO (g)',
    '% ESCURRIDO', 'PESO MARINADO (g)', 'GRAMOS GANADOS INY (g)',
    '°C MARINADO', '% MARINADO INICIAL', 'PESO CONGELADO (g)',
    'GRAMOS PERDIDOS ESCURRIDO (g)', '% TOTAL INY. (40%)',
    'MERMA INY. TOTAL (g)', '% RET. INY. TECNAS',
  ];

  exportarExcelDetalles(): void {
    if (this.filteredRows.length === 0) {
      Swal.fire('Advertencia', 'No hay registros para exportar', 'warning');
      return;
    }

    try {
      const datosDetalles: any[] = [this.detalleHeaders];

      this.filteredRows.forEach((fila: any) => {
        const original = this.reporteOriginal.find((r) => r._id === fila['_id']);
        if (!original?.muestras?.length) return;

        original.muestras.forEach((m: any, i: number) => {
          datosDetalles.push([
            this.formatFecha(fila['fecha']),
            fila['granja'],
            fila['maquina'],
            i + 1,
            this.formatNumber(m.temperatura_pollo_salida_chiller),
            this.formatInteger(m.peso_inicial_salida_chiller),
            this.formatInteger(m.peso_despues_escurrido),
            this.formatNumber(m.porcentaje_escurrido_en_linea),
            this.formatInteger(m.peso_producto_marinado),
            this.formatInteger(m.gramos_ganados_iny),
            this.formatNumber(m.temperatura_producto_marinado),
            this.formatNumber(m.porcentaje_marinado_inicial),
            this.formatInteger(m.peso_producto_congelado),
            this.format1Decimal(m.gramos_perdidos_escurrido),
            this.formatNumber(m.porcentaje_total_de_inyeccion_cuarenta),
            this.formatNumber(m.merma_inyeccion_total),
            this.formatNumber(m.porcentaje_retencion_de_inyeccion_tecnas),
          ]);
        });
      });

      const hoja = XLSX.utils.aoa_to_sheet(datosDetalles);
      hoja['!cols'] = this.detalleHeaders.map(() => ({ wch: 18 }));

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, hoja, 'Detalles Muestras');
      XLSX.writeFile(workbook, `Retencion_Entero_Detalles_${this.fechaDesde || 'Completo'}_${this.fechaHasta || ''}.xlsx`);

      Swal.fire('Éxito', 'Archivo exportado correctamente', 'success');
    } catch (error) {
      console.error('Error al exportar Excel Detalles:', error);
      Swal.fire('Error', 'Error al exportar el archivo', 'error');
    }
  }
}
