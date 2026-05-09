import { Component, OnInit, AfterViewInit, HostListener, ElementRef, ViewChild } from '@angular/core';
import { DefectosCanalesService } from '../../services/defectos/defectos-canales.service';
import { NgIf, NgFor, NgClass } from '@angular/common';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-defectos-canales',
  standalone: true,
  imports: [NgIf, NgFor, DecimalPipe, NgClass, FormsModule],
  templateUrl: './defectos-canales.component.html',
  styleUrl: './defectos-canales.component.css',
})
export class DefectosCanalesComponent implements OnInit, AfterViewInit {
  defectosCanales: any[] = [];

  promedioBG: number = 0;
  promedioBP: number = 0;
  promedioTotalB: number = 0;
  promedioA: number = 0;
  years: number[] = [];
  months: string[] = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ];
  selectedMonth: number = 0;
  selectedYear: number = 0;
  cantidadSinDefectos: number = 0;
  cantidadDefectosGranja: number = 0;
  cantidadDefectosProceso: number = 0;
  defectoSeleccionado: any = null;
  modalVisible: boolean = false;
  detalleSeleccionado: any = null;
  loadingDetalle: boolean = false;
  errorDetalle: string = '';
  loading: boolean = false;
  errorMsg: string = '';

  // Filtros de rango de fechas
  showFiltros: boolean = false;
  _viewReady: boolean = false;
  fechaDesde: string = '';
  fechaHasta: string = '';

  //Granjas
  @ViewChild('dropdownContainer') dropdownContainer?: ElementRef;
  isGranjaDropdownOpen = false;
  selectedGranja = 'Selecciona una granja';
  selectedGranjaId: number | null = null; // Agregar ID de granja seleccionada
  filtroGranja = '';
  granjas: Array<{id: number, text: string}> = []; // Cambiar a objetos con id y text
  granjaLocked = false;
  granjaExpiresAt: number | null = null;
  granjaAnterior = 'Selecciona una granja'; // Para rastrear cambios del ID 
  granjaIdAnterior: number | null = null;

  constructor(
    private servicedc: DefectosCanalesService,
    private elementRef: ElementRef
  ) {
    console.log('bueenas');
  }

  get granjasFiltradas(): Array<{ id: number; text: string }> {
    if (!this.filtroGranja.trim()) {
      return this.granjas;
    }
    const filtro = this.filtroGranja.toLowerCase();
    return this.granjas.filter((granja) =>
      granja.text.toLowerCase().includes(filtro)
    );
  }

  openGranjaDropdown(): void {
    if (this.granjaLocked && this.isGranjaSessionActive()) {
      return;
    }
    this.isGranjaDropdownOpen = true;
  }

  selectGranja(granja: { id: number; text: string }): void {
    if (this.granjaLocked && this.isGranjaSessionActive()) {
      this.isGranjaDropdownOpen = false;
      return;
    }

    this.selectedGranja = granja.text;
    this.selectedGranjaId = granja.id;
    this.filtroGranja = '';
    this.isGranjaDropdownOpen = false;
    this.calcularPromedios();
  }

  limpiarGranja(): void {
    this.selectedGranja = 'Selecciona una granja';
    this.selectedGranjaId = null;
    this.filtroGranja = '';
    this.isGranjaDropdownOpen = false;
    this.calcularPromedios();
  }

  @HostListener('document:click', ['$event'])
  onClickOutside(event: MouseEvent): void {
    const target = event.target as HTMLElement;

    // Cerrar panel de filtros
    if (this.showFiltros) {
      const filtrosPanel = this.elementRef.nativeElement.querySelector('.filtros-panel');
      const filtrosButton = this.elementRef.nativeElement.querySelector('[title="Filtros"]');
      if (filtrosPanel && !filtrosPanel.contains(target) && filtrosButton && !filtrosButton.contains(target)) {
        this.showFiltros = false;
      }
    }

    // Cerrar dropdown de granja
    if (this.isGranjaDropdownOpen) {
      const dropdownEl = this.dropdownContainer?.nativeElement;
      if (dropdownEl && !dropdownEl.contains(target)) {
        this.isGranjaDropdownOpen = false;
      }
    }
  }

  toggleFiltros(): void {
    this.showFiltros = !this.showFiltros;
  }

  onFechaChange(): void {
    if (!this.fechaDesde || !this.fechaHasta) return;
    this.obtenerReportePorRangoFechas();
  }

  obtenerReportePorRangoFechas(): void {
    if (!this.fechaDesde || !this.fechaHasta) return;

    this.loading = true;
    this.errorMsg = '';

    this.servicedc.onGetDefectosCanalesXRangoFechas(this.fechaDesde, this.fechaHasta).subscribe({
      next: (resp: any) => {
        const body = resp?.body ?? resp;
        const porcentajes = body?.porcentajes_x_dia ?? [];

        this.defectosCanales = porcentajes;
        this.cantidadSinDefectos = resp.body?.totalesxdefecto?.cantidad_sin_defecto ?? 0;
        this.cantidadDefectosGranja = resp.body?.totalesxdefecto?.cantidad_defectos_granja ?? 0;
        this.cantidadDefectosProceso = resp.body?.totalesxdefecto?.cantidad_defectos_proceso ?? 0;

        this.calcularPromedios();
        this.loading = false;
      },
      error: (err: any) => {
        console.error('Error al solicitar reporte por rango de fechas', err);
        this.errorMsg = 'Error al solicitar datos por rango de fechas.';
        this.defectosCanales = [];
        this.loading = false;
      },
    });
  }

  abrirModal(defecto: any) {
    this.defectoSeleccionado = defecto;
    this.modalVisible = false;
    window.setTimeout(() => {
      this.modalVisible = true;
    }, 10);
    const fechaIso = this.formatearFechaYYYYMMDD(defecto?.fecha);
    if (fechaIso) {
      this.obtenerDetallePorFecha(fechaIso);
    }
  }

  cerrarModal(){
    if (!this.defectoSeleccionado) return;
    this.modalVisible = false;
    window.setTimeout(() => {
      this.defectoSeleccionado = null;
      this.detalleSeleccionado = null;
      this.errorDetalle = '';
    }, 200);
  }

  private isGranjaSessionActive(): boolean {
    return !!this.granjaExpiresAt && Date.now() < this.granjaExpiresAt;
  }

  private formatearFechaYYYYMMDD(input: any): string | null {
    if (!input) return null;
    if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
      return input;
    }
    const d = new Date(input);
    if (isNaN(d.getTime())) return null;
    return d.toISOString().slice(0, 10);
  }

  private obtenerDetallePorFecha(fechaIso: string) {
    this.loadingDetalle = true;
    this.errorDetalle = '';
    this.servicedc.onGetDefectosCanalesDetalle(fechaIso).subscribe({
      next: (resp) => {
        const body = resp?.body ?? resp;
        this.detalleSeleccionado = body;
        this.loadingDetalle = false;
      },
      error: (err) => {
        console.error('Error al consultar detalle por fecha', err);
        this.errorDetalle = 'No se pudo cargar el detalle para la fecha seleccionada.';
        this.detalleSeleccionado = null;
        this.loadingDetalle = false;
      },
    });
  }

  calcularPromedios() {
    const data = this.defectosCanalesFiltrados;
    if (!data?.length) {
      this.promedioA = this.promedioBP = this.promedioBG = this.promedioTotalB = 0;
      return;
    }

    const total = data.length;

    this.promedioBG =
      data.reduce((acc, i) => acc + (Number(i.BG) || 0), 0) /
      total;
    this.promedioBP =
      data.reduce((acc, i) => acc + (Number(i.BP) || 0), 0) /
      total;
    this.promedioA =
      data.reduce((acc, i) => acc + (Number(i.A) || 0), 0) /
      total;

    this.promedioTotalB = this.promedioBG + this.promedioBP;
  }

  getTotalTipoB(item: any): number {
    return (Number(item?.BG) || 0) + (Number(item?.BP) || 0);
  }

  get defectosCanalesFiltrados(): any[] {
    if (this.selectedGranja === 'Selecciona una granja') {
      return this.defectosCanales;
    }

    const objetivo = this.selectedGranja.trim().toLowerCase();
    return this.defectosCanales.filter((item) => {
      const granja = String(item?.Granja ?? item?.granja ?? '').trim().toLowerCase();
      return granja === objetivo;
    });
  }

  ngAfterViewInit(): void {
    setTimeout(() => this._viewReady = true, 0);
  }

  ngOnInit() {
    this.onConsultarGranjas();
    this.cargarYearsDisponibles();
    // Seleccionar año y mes actual
    const ahora = new Date();
    this.selectedYear = ahora.getFullYear();
    this.selectedMonth = ahora.getMonth() + 1;
    this.obtenerReporteParaSeleccion();
  }

  cargarYearsDisponibles() {
    // Hacer una consulta inicial para obtener años disponibles
    // Usaremos el año actual para la primera carga y luego extraeremos los años únicos
    const ahora = new Date();
    const actual = ahora.getFullYear();
    
    // Crear un array con los últimos años posibles para iterar
    const yearsPosibles = [];
    for (let y = actual; y >= actual - 10; y--) {
      yearsPosibles.push(y);
    }

    // Consultar cada año para ver si tiene datos
    const yearsConDatos = new Set<number>();
    let consultasCompletadas = 0;

    yearsPosibles.forEach(year => {
      // Consultar el primer mes de cada año para verificar si existe
      this.servicedc.onGetDefectosCanalesXMes(year, 1).subscribe({
        next: (resp) => {
          const body = resp?.body ?? resp;
          const porcentajes = body?.porcentajes_x_dia ?? [];
          
          // Si tiene datos en cualquier mes, agregar el año
          if (porcentajes.length > 0 || body?.filtros_usados) {
            yearsConDatos.add(year);
          }
          
          consultasCompletadas++;
          if (consultasCompletadas === yearsPosibles.length) {
            // Actualizar el array de years con los que tienen datos
            this.years = Array.from(yearsConDatos).sort((a, b) => b - a);
            if (this.years.length === 0) {
              // Si no hay años con datos, usar el actual como fallback
              this.years = [actual];
            }
          }
        },
        error: () => {
          consultasCompletadas++;
          if (consultasCompletadas === yearsPosibles.length) {
            this.years = Array.from(yearsConDatos).sort((a, b) => b - a);
            if (this.years.length === 0) {
              this.years = [actual];
            }
          }
        }
      });
    });
  }

  onReportePorMes() {
    // Mantengo por compatibilidad, pero preferimos usar obtenerReporteParaSeleccion
    this.obtenerReporteParaSeleccion();
  }

  onConsultarGranjas() {
    this.servicedc.onConsultarGranjas().subscribe({
      next: (resp) => {
        const lista = Array.isArray((resp as any)?.body)
          ? (resp as any).body
          : Array.isArray(resp)
          ? resp
          : [];

        if (lista.length > 0) {
          this.granjas = lista
            .map((g: any) => ({
              id: g?.id,
              text: g?.text ?? g?.nombre ?? g?.name ?? '',
            }))
            .filter((g: any) => g.text.length > 0);
        }
      },
      error: (error) => {
        console.error('Error al consultar granjas ', error?.message || error);
      },
    });
  }

  // Llama al servicio con query params year/month.
  obtenerReporteParaSeleccion() {
    const year = this.selectedYear;
    const month = this.selectedMonth;
    if (!year || !month) return;

    this.loading = true;
    this.errorMsg = '';
    console.log(`Solicitando reporte mes=${month} año=${year}`);

    this.servicedc.onGetDefectosCanalesXMes(year, month).subscribe({
      next: (resp) => {
        const body = resp?.body ?? resp;

        const porcentajes = body?.porcentajes_x_dia ?? [];
        const filtros = body?.filtros_usados;

        console.log('Respuesta del servidor, items:', porcentajes.length);
        console.log('Filtros usados por backend:', filtros);

        this.defectosCanales = porcentajes;
        this.cantidadSinDefectos = resp.body.totalesxdefecto?.cantidad_sin_defecto ?? 0;
        this.cantidadDefectosGranja = resp.body.totalesxdefecto?.cantidad_defectos_granja?? 0;
        this.cantidadDefectosProceso = resp.body.totalesxdefecto?.cantidad_defectos_proceso ?? 0;


        // 🔥 SINCRONIZAR SELECTORES CON EL MES REAL DEVUELTO
        if (filtros) {
          this.selectedYear = filtros.year;
          this.selectedMonth = filtros.month;
        }

        this.calcularPromedios();
        this.loading = false;
      },

      error: (err) => {
        console.error('Error al solicitar reporte por mes (con filtro)', err);
        this.errorMsg =
          'Error al solicitar datos. Comprueba que el backend esté levantado y revisa la consola (Network).';
        this.defectosCanales = [];
        this.loading = false;
      },
    });
  }

  onMonthSelected(event: Event) {
    const target = event?.target as HTMLSelectElement | null;
    const value = target?.value ?? '';
    const m = parseInt(value, 10);
    if (!isNaN(m) && m >= 1 && m <= 12) {
      this.selectedMonth = m;
      this.errorMsg = '';
      console.log('Mes seleccionado:', m);
      this.obtenerReporteParaSeleccion();
    }
  }

  onYearSelected(event: Event) {
    const target = event?.target as HTMLSelectElement | null;
    const value = target?.value ?? '';
    const y = parseInt(value, 10);
    if (!isNaN(y)) {
      this.selectedYear = y;
      this.errorMsg = '';
      console.log('Año seleccionado:', y);
      this.obtenerReporteParaSeleccion();
    }
  }

  getColorPorcentaje(valor: number): string {
    const num = Number(valor);

    if (num <= 20) {
      return 'bg-success-subtle text-success';
    }
    if (num <= 50) {
      return 'bg-warning-subtle text-warning';
    }

    return 'bg-danger-subtle text-danger';
  }

  // Métodos para calcular totales en el modal
  getTotalCantidad(items: any[]): number {
    if (!items || !Array.isArray(items)) return 0;
    return items.reduce((sum, item) => sum + (Number(item.cantidad) || 0), 0);
  }

  getTotalPorcentaje(items: any[]): number {
    if (!items || !Array.isArray(items)) return 0;
    return items.reduce((sum, item) => sum + (parseFloat(item.porcentaje) || 0), 0);
  }
  onExportarExcel() {
    this.servicedc.onConsultarDefectosCanales().subscribe({
      next: (response) => {
        const blob = response.body!;
        const contentDisp = response.headers.get('Content-Disposition') || '';
        const fileName = 'defectos.xlsx';

        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      },
      error: (error) => {
        console.log('Error al consultar defectos canales', error.message);
      },
    });
  }

  // ============================================
  // EXPORTAR A EXCEL - RESUMEN MENSUAL
  // ============================================

  exportarExcelMensual(): void {
    if (this.defectosCanalesFiltrados.length === 0) {
      Swal.fire('Advertencia', 'No hay registros para exportar', 'warning');
      return;
    }

    try {
      const datos: any[] = [
        [
          'DÍA',
          'GRANJA',
          '% TIPO B GRANJA',
          '% TIPO B PROCESO',
          '% TOTAL TIPO B',
          '% TIPO A'
        ]
      ];

      this.defectosCanalesFiltrados.forEach((d: any) => {
        datos.push([
          d.fecha,
          d.Granja || d.granja || '',
          d.BG + '%',
          d.BP + '%',
          this.getTotalTipoB(d).toFixed(2) + '%',
          d.A + '%'
        ]);
      });

      // Fila de promedios
      datos.push([]);
      datos.push([
        'PROMEDIO',
        '',
        this.promedioBG.toFixed(2) + '%',
        this.promedioBP.toFixed(2) + '%',
        this.promedioTotalB.toFixed(2) + '%',
        this.promedioA.toFixed(2) + '%'
      ]);

      const hoja = XLSX.utils.aoa_to_sheet(datos);
      hoja['!cols'] = [
        { wch: 14 },
        { wch: 18 },
        { wch: 18 },
        { wch: 18 },
        { wch: 18 },
        { wch: 14 }
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, hoja, 'Resumen Defectos');

      const nombreArchivo = `Defectos_Canales_Resumen_${this.fechaDesde || this.months[this.selectedMonth - 1]}_${this.fechaHasta || this.selectedYear}.xlsx`;
      XLSX.writeFile(workbook, nombreArchivo);

      Swal.fire('Éxito', 'Archivo exportado correctamente', 'success');
    } catch (error) {
      console.error('Error al exportar Excel Mensual:', error);
      Swal.fire('Error', 'Error al exportar el archivo', 'error');
    }
  }

  // ============================================
  // EXPORTAR A EXCEL - DETALLES
  // ============================================

  exportarExcelDetalles(): void {
    if (this.defectosCanalesFiltrados.length === 0) {
      Swal.fire('Advertencia', 'No hay registros para exportar', 'warning');
      return;
    }

    Swal.fire({ title: 'Generando Excel...', text: 'Consultando detalles por fecha', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

    // Obtener fechas únicas y consultar detalle de cada una
    const fechasUnicas = [...new Set(this.defectosCanalesFiltrados.map((d: any) => d.fecha))];
    const peticiones = fechasUnicas.map(fecha => this.servicedc.onGetDefectosCanalesDetalle(fecha));

    forkJoin(peticiones).subscribe({
      next: (respuestas: any[]) => {
        try {
          const detallesPorFecha: Record<string, any> = {};
          respuestas.forEach((resp, i) => {
            detallesPorFecha[fechasUnicas[i]] = resp?.body ?? resp;
          });

          const datos: any[] = [
            [
              'DÍA',
              'GRANJA',
              '% B GRANJA',
              '% B PROCESO',
              '% TOTAL B',
              '% TIPO A',
              'TIPO DEFECTO',
              'DESCRIPCIÓN',
              'CANTIDAD',
              'PORCENTAJE'
            ]
          ];

          this.defectosCanalesFiltrados.forEach((d: any) => {
            const detalle = detallesPorFecha[d.fecha];
            const fecha = d.fecha;
            const granja = d.Granja || d.granja || '';
            const bg = d.BG + '%';
            const bp = d.BP + '%';
            const totalB = this.getTotalTipoB(d).toFixed(2) + '%';
            const tipoA = d.A + '%';

            let tieneFilas = false;

            // Filas de defectos de granja
            if (detalle?.defectos_granja?.length) {
              detalle.defectos_granja.forEach((item: any) => {
                datos.push([fecha, granja, bg, bp, totalB, tipoA, 'B Granja', item.descripcion, item.cantidad, item.porcentaje ?? '']);
                tieneFilas = true;
              });
            }

            // Filas de defectos de proceso
            if (detalle?.defectos_proceso?.length) {
              detalle.defectos_proceso.forEach((item: any) => {
                datos.push([fecha, granja, bg, bp, totalB, tipoA, 'B Proceso', item.descripcion, item.cantidad, item.porcentaje ?? '']);
                tieneFilas = true;
              });
            }

            // Filas sin defecto
            if (detalle?.sin_defecto?.length) {
              detalle.sin_defecto.forEach((item: any) => {
                datos.push([fecha, granja, bg, bp, totalB, tipoA, 'Sin defecto', item.descripcion, item.cantidad, item.porcentaje ?? '']);
                tieneFilas = true;
              });
            }

            // Si no tiene ningún detalle, poner una fila vacía
            if (!tieneFilas) {
              datos.push([fecha, granja, bg, bp, totalB, tipoA, '', 'Sin registros', '', '']);
            }
          });

          const hoja = XLSX.utils.aoa_to_sheet(datos);
          hoja['!cols'] = [
            { wch: 14 },
            { wch: 18 },
            { wch: 14 },
            { wch: 14 },
            { wch: 14 },
            { wch: 12 },
            { wch: 16 },
            { wch: 40 },
            { wch: 12 },
            { wch: 14 }
          ];

          const workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, hoja, 'Detalles Defectos');

          const nombreArchivo = `Defectos_Canales_Detalles_${this.fechaDesde || this.months[this.selectedMonth - 1]}_${this.fechaHasta || this.selectedYear}.xlsx`;
          XLSX.writeFile(workbook, nombreArchivo);

          Swal.fire('Éxito', 'Archivo exportado correctamente', 'success');
        } catch (error) {
          console.error('Error al generar Excel Detalles:', error);
          Swal.fire('Error', 'Error al generar el archivo', 'error');
        }
      },
      error: (err: any) => {
        console.error('Error al consultar detalles:', err);
        Swal.fire('Error', 'Error al consultar los detalles de las fechas', 'error');
      }
    });
  }
}
