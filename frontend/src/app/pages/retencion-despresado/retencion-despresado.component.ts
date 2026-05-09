import { Component, OnInit, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RetencionDespresadoService } from '../../services/retencion-despresado/retencion-despresado.service';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-retencion-despresado',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [RetencionDespresadoService],
  templateUrl: './retencion-despresado.component.html',
  styleUrl: './retencion-despresado.component.css'
})
export class RetencionDespresadoComponent implements OnInit {
  
  constructor(private retencionDespresadoService: RetencionDespresadoService, private elementRef: ElementRef) {}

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

  reporteDiario: any[] = [];
  filteredRows: any[] = [];
  promedios: any = {};
  loading = false;
  errorMessage = '';

  // Filtros
  showFiltros: boolean = false;
  fechaDesde: string = '';
  fechaHasta: string = '';
  fechaError: string = '';

  // Filtros de granja y máquina
  granjas: string[] = [];
  selectedGranja: string = '';
  isGranjaOpen: boolean = false;

  maquinas: string[] = [];
  selectedMaquina: string = '';
  isMaquinaOpen: boolean = false;

  // Modal de detalle
  registroSeleccionado: any = null;
  modalVisible: boolean = false;
  modalLoading: boolean = false;
  detalleCompleto: any = null;

  // Headers y alias para tabla de muestras en el modal
  detalleMuestraHeaders: string[] = [
    'muestra',
    'producto',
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

  readonly detalleMuestraAlias: Record<string, string> = {
    muestra: 'MUESTRA',
    producto: 'PRODUCTO',
    temperatura_producto_antes_inyeccion: '°C ANTES INY.',
    peso_producto_sin_marinar: 'PESO SIN MARINAR (g)',
    peso_producto_marinado: 'PESO MARINADO (g)',
    temperatura_producto_marinado: '°C MARINADO',
    porcentaje_marinado_inicial: '% MARIN. INICIAL',
    peso_producto_congelado: 'PESO CONGELADO (g)',
    porcentaje_total_de_inyeccion_40: '% TOTAL INY. (40%)',
    merma_de_inyeccion_total: 'MERMA INY. TOTAL',
    porcentaje_retencion_de_inyeccion_tecnas: '% RET. INY. TECNAS',
  };

  // Alias para parámetros de máquina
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

  paramsMaquinaKeys: string[] = [
    'retencion', 'plaquetero', 'tanque', 'pulmon', 'avance', 'presion',
    'velocidad_linea_hz', 'ganchos_por_minuto', 'minutos_por_vuelta',
    'temperatura_salmuera_recilculada',
  ];

  toggleFiltros(): void {
    this.showFiltros = !this.showFiltros;
  }

  toggleGranja(): void {
    this.isGranjaOpen = !this.isGranjaOpen;
  }

  selectGranja(g: string | ''): void {
    this.selectedGranja = g || '';
    this.isGranjaOpen = false;
    this.filtrarReporte();
  }

  toggleMaquina(): void {
    this.isMaquinaOpen = !this.isMaquinaOpen;
  }

  selectMaquina(m: string | ''): void {
    this.selectedMaquina = m || '';
    this.isMaquinaOpen = false;
    this.filtrarReporte();
  }

  headersOrdenados: string[] = [
    'fecha',
    'granja',
    'maquina',
    'cantidad_muestras',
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

  readonly headersAlias: Record<string, string> = {
    fecha: 'FECHA',
    granja: 'GRANJA',
    maquina: 'MÁQUINA',
    cantidad_muestras: 'MUESTRAS',
    temperatura_producto_antes_inyeccion: '°C ANTES INY.',
    peso_producto_sin_marinar: 'PESO SIN MARINAR (g)',
    peso_producto_marinado: 'PESO MARINADO (g)',
    temperatura_producto_marinado: '°C MARINADO',
    porcentaje_marinado_inicial: '% MARIN. INICIAL',
    peso_producto_congelado: 'PESO CONGELADO (g)',
    porcentaje_total_de_inyeccion_40: '% TOTAL INY. (40%)',
    merma_de_inyeccion_total: 'MERMA INY. TOTAL',
    porcentaje_retencion_de_inyeccion_tecnas: '% RET. INY. TECNAS',
  };

  ngOnInit(): void {
    this.onGetReporteMensual();
  }

  onGetReporteMensual(): void {
    this.loading = true;
    this.errorMessage = '';

    this.retencionDespresadoService.consultarInformacionPorMes().subscribe({
      next: (res: any) => {
        this.reporteDiario = res.body ?? [];
        this.loading = false;

        // Extraer granjas y máquinas únicas
        const conjGranjas = new Set<string>();
        const conjMaquinas = new Set<string>();
        for (const r of this.reporteDiario) {
          const g = (r?.granja ?? '').toString().trim();
          if (g) conjGranjas.add(g);
          const m = (r?.maquina ?? '').toString().trim();
          if (m) conjMaquinas.add(m);
        }
        this.granjas = Array.from(conjGranjas).sort((a, b) => a.localeCompare(b));
        this.maquinas = Array.from(conjMaquinas).sort((a, b) => a.localeCompare(b));

        // Inicializar filtro con el mes actual
        const hoy = new Date();
        const y = hoy.getFullYear();
        const m = String(hoy.getMonth() + 1).padStart(2, '0');
        this.fechaDesde = `${y}-${m}-01`;
        this.fechaHasta = `${y}-${m}-${String(hoy.getDate()).padStart(2, '0')}`;
        this.filtrarReporte();
      },
      error: (err: any) => {
        console.error('Error al consultar información:', err);
        this.errorMessage = 'Error al cargar los datos del reporte mensual.';
        this.loading = false;
      }
    });
  }

  // ====== Handlers de fecha ======
  onFechaChange(): void {
    this.fechaError = '';
    if (this.fechaDesde && this.fechaHasta && this.fechaDesde > this.fechaHasta) {
      this.fechaError = 'La fecha "Desde" no puede ser mayor que "Hasta".';
      return;
    }
    // Recargar datos del backend con el nuevo rango de fechas
    if (this.fechaDesde && this.fechaHasta) {
      this.cargarDatosConFechas();
    }
  }

  cargarDatosConFechas(): void {
    this.loading = true;
    this.errorMessage = '';

    this.retencionDespresadoService.consultarInformacionPorMes(this.fechaDesde, this.fechaHasta).subscribe({
      next: (res: any) => {
        this.reporteDiario = res.body ?? [];
        this.loading = false;

        // Extraer granjas y máquinas únicas
        const conjGranjas = new Set<string>();
        const conjMaquinas = new Set<string>();
        for (const r of this.reporteDiario) {
          const g = (r?.granja ?? '').toString().trim();
          if (g) conjGranjas.add(g);
          const m = (r?.maquina ?? '').toString().trim();
          if (m) conjMaquinas.add(m);
        }
        this.granjas = Array.from(conjGranjas).sort((a, b) => a.localeCompare(b));
        this.maquinas = Array.from(conjMaquinas).sort((a, b) => a.localeCompare(b));

        this.filtrarReporte();
      },
      error: (err: any) => {
        console.error('Error al consultar información:', err);
        this.errorMessage = 'Error al cargar los datos del reporte.';
        this.loading = false;
      }
    });
  }

  limpiarFiltros(): void {
    this.fechaDesde = '';
    this.fechaHasta = '';
    this.fechaError = '';
    this.selectedGranja = '';
    this.selectedMaquina = '';
    this.filtrarReporte();
  }

  filtrarReporte(): void {
    let base = [...this.reporteDiario];

    if (this.fechaDesde || this.fechaHasta) {
      base = base.filter((dia) => {
        const fecha = dia.fecha; // formato 'YYYY-MM-DD'
        const okDesde = !this.fechaDesde || fecha >= this.fechaDesde;
        const okHasta = !this.fechaHasta || fecha <= this.fechaHasta;
        return okDesde && okHasta;
      });
    }

    if (this.selectedGranja) {
      base = base.filter((dia) => (dia.granja ?? '').toString().trim() === this.selectedGranja);
    }

    if (this.selectedMaquina) {
      base = base.filter((dia) => (dia.maquina ?? '').toString().trim() === this.selectedMaquina);
    }

    this.filteredRows = base;
    this.calcularPromedios();
  }

  calcularPromedios(): void {
    if (this.filteredRows.length === 0) {
      this.promedios = {};
      return;
    }

    const camposNumericos = [
      'temperatura_producto_antes_inyeccion',
      'peso_producto_sin_marinar',
      'peso_producto_marinado',
      'temperatura_producto_marinado',
      'porcentaje_marinado_inicial',
      'peso_producto_congelado',
      'porcentaje_total_de_inyeccion_40',
      'merma_de_inyeccion_total',
      'porcentaje_retencion_de_inyeccion_tecnas'
    ];

    const totalMuestras = this.filteredRows.reduce((sum, dia) => sum + (dia.cantidad_muestras || 0), 0);

    this.promedios = {
      cantidad_muestras: totalMuestras
    };

    camposNumericos.forEach(campo => {
      const suma = this.filteredRows.reduce((sum, dia) => {
        const valor = dia.promedios?.[campo];
        return sum + (typeof valor === 'number' ? valor : 0);
      }, 0);
      this.promedios[campo] = this.filteredRows.length > 0 
        ? parseFloat((suma / this.filteredRows.length).toFixed(2)) 
        : 0;
    });
  }

  // ====== Modal ======
  abrirModal(registro: any): void {
    console.log('Registro seleccionado para detalle:', registro);
    this.registroSeleccionado = registro;
    this.detalleCompleto = null;
    this.modalLoading = true;
    this.modalVisible = false;
    setTimeout(() => {
      this.modalVisible = true;
    }, 10);

    // Consultar detalle completo por ID
    this.retencionDespresadoService.consultarPorId(registro._id).subscribe({
      next: (res: any) => {
        this.detalleCompleto = res.body ?? null;
        this.modalLoading = false;
      },
      error: (err: any) => {
        console.error('Error al consultar detalle:', err);
        this.modalLoading = false;
      }
    });
  }

  cerrarModal(): void {
    if (!this.registroSeleccionado) return;
    this.modalVisible = false;
    setTimeout(() => {
      this.registroSeleccionado = null;
    }, 200);
  }

  formatFecha(fecha: string): string {
    if (!fecha) return '';
    const [year, month, day] = fecha.split('-');
    return `${day}/${month}/${year}`;
  }

  /** Columnas formateadas con 1 decimal */
  readonly columnas1Decimal: Set<string> = new Set([
    'temperatura_producto_antes_inyeccion',
    'temperatura_producto_marinado',
    'porcentaje_retencion_de_inyeccion_tecnas',
    'porcentaje_marinado_inicial',
    'porcentaje_total_de_inyeccion_40',
    'merma_de_inyeccion_total',
  ]);

  /** Columnas con valores enteros (pesos) */
  readonly columnasEnteras: Set<string> = new Set([
    'peso_producto_sin_marinar',
    'peso_producto_marinado',
    'peso_producto_congelado',
  ]);

  // =============================================
  // EXPORTAR A EXCEL - RESUMEN MENSUAL
  // =============================================

  exportarExcelResumen(): void {
    if (this.filteredRows.length === 0) {
      Swal.fire('Advertencia', 'No hay registros para exportar', 'warning');
      return;
    }

    try {
      const datos: any[] = [
        this.headersOrdenados.map((h) => this.headersAlias[h]),
      ];

      this.filteredRows.forEach((dia: any) => {
        datos.push(this.headersOrdenados.map((h) => {
          if (h === 'fecha') return this.formatFecha(dia.fecha);
          if (h === 'granja') return dia.granja ?? '—';
          if (h === 'maquina') return dia.maquina ?? '—';
          if (h === 'cantidad_muestras') return dia.cantidad_muestras ?? '—';
          return this.formatCelda(h, dia.promedios?.[h]);
        }));
      });

      // Fila de promedios
      datos.push([]);
      datos.push(
        this.headersOrdenados.map((h, i) => {
          if (i === 0) return 'PROMEDIOS';
          if (['fecha', 'granja', 'maquina'].includes(h)) return '';
          if (h === 'cantidad_muestras') return this.promedios.cantidad_muestras ?? '';
          return this.formatCelda(h, this.promedios[h]);
        })
      );

      const hoja = XLSX.utils.aoa_to_sheet(datos);
      hoja['!cols'] = this.headersOrdenados.map(() => ({ wch: 18 }));

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, hoja, 'Resumen Retención');
      XLSX.writeFile(workbook, `Retencion_Despresado_Resumen_${this.fechaDesde || 'Completo'}_${this.fechaHasta || ''}.xlsx`);

      Swal.fire('Éxito', 'Archivo exportado correctamente', 'success');
    } catch (error) {
      console.error('Error al exportar Excel Resumen:', error);
      Swal.fire('Error', 'Error al exportar el archivo', 'error');
    }
  }

  // =============================================
  // EXPORTAR A EXCEL - DETALLES POR MUESTRA
  // =============================================

  private readonly detalleHeaders = [
    'FECHA', 'GRANJA', 'MÁQUINA', 'MUESTRA',
    '°C ANTES INY.', 'PESO SIN MARINAR (g)', 'PESO MARINADO (g)',
    '°C MARINADO', '% MARIN. INICIAL', 'PESO CONGELADO (g)',
    '% TOTAL INY. (40%)', 'MERMA INY. TOTAL', '% RET. INY. TECNAS',
  ];

  exportarExcelDetalles(): void {
    if (this.filteredRows.length === 0) {
      Swal.fire('Advertencia', 'No hay registros para exportar', 'warning');
      return;
    }

    try {
      const datosDetalles: any[] = [this.detalleHeaders];

      this.filteredRows.forEach((dia: any) => {
        if (!dia._id) return;

        this.retencionDespresadoService.consultarPorId(dia._id).subscribe({
          next: (res: any) => {
            // Se maneja de forma síncrona abajo
          }
        });
      });

      // Mejor enfoque: usar los datos ya disponibles en reporteDiario
      // Consultamos cada registro por ID de forma secuencial
      let pendientes = this.filteredRows.length;
      const filas: any[][] = [];

      this.filteredRows.forEach((dia: any) => {
        this.retencionDespresadoService.consultarPorId(dia._id).subscribe({
          next: (res: any) => {
            const registro = res.body;
            if (registro?.detalle_muestras?.length) {
              registro.detalle_muestras.forEach((m: any) => {
                filas.push([
                  this.formatFecha(dia.fecha),
                  dia.granja ?? '—',
                  dia.maquina ?? '—',
                  m.muestra ?? '',
                  this.format1Decimal(m.temperatura_producto_antes_inyeccion),
                  this.formatInteger(m.peso_producto_sin_marinar),
                  this.formatInteger(m.peso_producto_marinado),
                  this.format1Decimal(m.temperatura_producto_marinado),
                  this.formatNumber(m.porcentaje_marinado_inicial),
                  this.formatInteger(m.peso_producto_congelado),
                  this.formatNumber(m.porcentaje_total_de_inyeccion_40),
                  this.formatNumber(m.merma_de_inyeccion_total),
                  this.format1Decimal(m.porcentaje_retencion_de_inyeccion_tecnas),
                ]);
              });
            }
            pendientes--;
            if (pendientes === 0) {
              datosDetalles.push(...filas);
              const hoja = XLSX.utils.aoa_to_sheet(datosDetalles);
              hoja['!cols'] = this.detalleHeaders.map(() => ({ wch: 18 }));
              const workbook = XLSX.utils.book_new();
              XLSX.utils.book_append_sheet(workbook, hoja, 'Detalles Muestras');
              XLSX.writeFile(workbook, `Retencion_Despresado_Detalles_${this.fechaDesde || 'Completo'}_${this.fechaHasta || ''}.xlsx`);
              Swal.fire('Éxito', 'Archivo exportado correctamente', 'success');
            }
          },
          error: () => {
            pendientes--;
          }
        });
      });
    } catch (error) {
      console.error('Error al exportar Excel Detalles:', error);
      Swal.fire('Error', 'Error al exportar el archivo', 'error');
    }
  }

  /** Agrega separador de miles (punto) a la parte entera */
  private addThousandsSep(str: string): string {
    const [intPart, decPart] = str.split('.');
    const sign = intPart.startsWith('-') ? '-' : '';
    const digits = intPart.replace('-', '');
    const formatted = digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return decPart !== undefined ? sign + formatted + '.' + decPart : sign + formatted;
  }

  formatNumber(value: any): string {
    if (value == null || value === '' || value === '—') return '—';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '—';
    return this.addThousandsSep((Math.round(num * 100) / 100).toFixed(2));
  }

  format1Decimal(value: any): string {
    if (value == null || value === '' || value === '—') return '—';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '—';
    return this.addThousandsSep((Math.round(num * 10) / 10).toFixed(1));
  }

  formatInteger(value: any): string {
    if (value == null || value === '' || value === '—') return '—';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    return isNaN(num) ? '—' : this.addThousandsSep(Math.round(num).toString());
  }

  formatCelda(header: string, valor: any): string {
    if (this.columnas1Decimal.has(header)) return this.format1Decimal(valor);
    if (this.columnasEnteras.has(header)) return this.formatInteger(valor);
    return this.formatNumber(valor);
  }
}
