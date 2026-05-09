import { Component, OnInit, AfterViewInit, HostListener, ElementRef, ViewChild, Renderer2 } from '@angular/core';
import { HidratacionService } from '../../services/hidratacion/hidratacion.service';
import { NgIf, NgFor, NgClass, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-control-hidratacion',
  standalone: true,
  imports: [NgIf, NgFor, DecimalPipe, NgClass, FormsModule],
  templateUrl: './control-hidratacion.component.html',
  styleUrl: './control-hidratacion.component.css'
})
export class ControlHidratacionComponent implements OnInit, AfterViewInit {
  // Datos principales
  hidratacionData: any[] = [];
  totales: any = {
    promedio_tiempo_por_dia: '00:00:00',
    promedio_peso_inicial: 0,
    promedio_peso_final: 0,
    promedio_diferencia_peso: 0,
    promedio_hidratacion: 0
  };

  // Filtros de fecha
  years: number[] = [];
  months: string[] = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
  ];
  selectedMonth: number = 0;
  selectedYear: number = 0;

  // Filtros de rango de fechas
  showFiltros: boolean = false;
  _viewReady: boolean = false;
  fechaDesde: string = '';
  fechaHasta: string = '';

  // Estados de carga
  loading: boolean = false;
  errorMsg: string = '';

  // Modal
  registroSeleccionado: any = null;
  modalVisible: boolean = false;

  // Modal de edición de horas
  isEditHorasModalOpen: boolean = false;
  detalleSeleccionado: any = null;

  /** true cuando el detalle seleccionado tiene estado = 1 (en proceso) */
  get isDetalleEnProceso(): boolean {
    return this.detalleSeleccionado?.estado === 1;
  }
  horaEntradaValue: string = '';
  horaSalidaValue: string = '';
  // Campos individuales H/M/S
  entradaH: number = 0;
  entradaM: number = 0;
  entradaS: number = 0;
  salidaH: number = 0;
  salidaM: number = 0;
  salidaS: number = 0;
  errorMsgHoras: string = '';
  guardandoHoras: boolean = false;

  // Filtro de granjas
  @ViewChild('dropdownContainer') dropdownContainer?: ElementRef;
  isGranjaDropdownOpen = false;
  selectedGranja = 'Selecciona una granja';
  selectedGranjaId: number | null = null;
  filtroGranja = '';
  granjas: Array<{id: number, text: string}> = [];
  granjaLocked = false;
  granjaExpiresAt: number | null = null;

  constructor(private hidratacionService: HidratacionService, private elementRef: ElementRef) { }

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

  // ============================================
  // LIFECYCLE HOOKS
  // ============================================
  
  ngAfterViewInit(): void {
    setTimeout(() => this._viewReady = true, 0);
  }

  ngOnInit() {
    this.onConsultarGranjas();
    this.cargarYearsDisponibles();
    const ahora = new Date();
    this.selectedMonth = ahora.getMonth() + 1;
  }

  // ============================================
  // GETTERS
  // ============================================

  get granjasFiltradas(): Array<{ id: number; text: string }> {
    if (!this.filtroGranja.trim()) return this.granjas;
    const filtro = this.filtroGranja.toLowerCase();
    return this.granjas.filter((granja) =>
      granja.text.toLowerCase().includes(filtro)
    );
  }

  get hidratacionFiltrada(): any[] {
    if (this.selectedGranja === 'Selecciona una granja') {
      return this.hidratacionData;
    }
    const objetivo = this.selectedGranja.trim().toLowerCase();
    return this.hidratacionData.filter((item) => {
      const granja = String(item?.granja ?? item?.Granja ?? '').trim().toLowerCase();
      return granja === objetivo;
    });
  }

  // ============================================
  // GESTIÓN DE GRANJAS
  // ============================================

  onConsultarGranjas() {
    this.hidratacionService.onConsultarGranjas().subscribe({
      next: (resp) => {
        const lista = Array.isArray((resp as any)?.body)
          ? (resp as any).body
          : Array.isArray(resp) ? resp : [];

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

  openGranjaDropdown(): void {
    if (this.granjaLocked && this.isGranjaSessionActive()) return;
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
  }

  limpiarGranja(): void {
    this.selectedGranja = 'Selecciona una granja';
    this.selectedGranjaId = null;
    this.filtroGranja = '';
    this.isGranjaDropdownOpen = false;
  }

  private isGranjaSessionActive(): boolean {
    return !!this.granjaExpiresAt && Date.now() < this.granjaExpiresAt;
  }

  // ============================================
  // GESTIÓN DE AÑOS Y DATOS
  // ============================================

  cargarYearsDisponibles() {
    this.hidratacionService.onGetAniosConDatos().subscribe({
      next: (resp) => {
        const lista = Array.isArray(resp?.data) ? resp.data : [];
        this.years = lista.length > 0 ? lista : [];

        const ahora = new Date();
        const actual = ahora.getFullYear();
        
        if (!this.years.includes(actual) && this.years.length > 0) {
          this.selectedYear = this.years[0];
        } else {
          this.selectedYear = actual;
        }
        this.obtenerReporteParaSeleccion();
      },
      error: (error) => {
        console.error('Error al consultar años disponibles ', error?.message || error);
        const ahora = new Date();
        const actual = ahora.getFullYear();
        this.years = [];
        for (let y = actual; y >= actual - 5; y--) {
          this.years.push(y);
        }
        this.selectedYear = actual;
        this.obtenerReporteParaSeleccion();
      },
    });
  }

  // ============================================
  // MÉTODOS DE FILTROS
  // ============================================

  toggleFiltros(): void {
    this.showFiltros = !this.showFiltros;
  }

  onFechaChange(): void {
    // Llamar a obtener datos filtrados por rango de fechas
    this.obtenerReportePorRangoFechas();
  }

  obtenerReportePorRangoFechas(): void {
    if (!this.fechaDesde || !this.fechaHasta) return;

    this.loading = true;
    this.errorMsg = '';

    this.hidratacionService.onGetHidratacionXRangoFechas(this.fechaDesde, this.fechaHasta).subscribe({
      next: (resp: any) => {
        const dataArray = resp?.data ?? [];
        
        this.hidratacionData = dataArray.map((item: any) => {
          const fechaObj = new Date(item.created_at);
          const fecha = fechaObj.toLocaleDateString('es-ES', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          });
          const horaRegistro = fechaObj.toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
          });
          
          return {
            fecha: fecha,
            promedio_tiempo_por_dia: item.detalles_resumidos?.promedio_tiempo_por_dia ?? '00:00:00',
            promedio_peso_inicial_por_dia: item.detalles_resumidos?.promedio_peso_inicial_por_dia ?? 0,
            promedio_peso_final_por_dia: item.detalles_resumidos?.promedio_peso_final_por_dia ?? 0,
            promedio_diferencia_peso_por_dia: item.detalles_resumidos?.promedio_diferencia_peso_por_dia ?? 0,
            hidratacion: item.detalles_resumidos?.hidratacion ?? 0,
            _id: item._id,
            granja: item.granja ?? '',
            viaje: item.viaje ?? '',
            sexo: item.sexo ?? '',
            edad: item.edad ?? '',
            usuario: item.usuario_id?.nombre ?? 'Usuario',
            horaRegistro: horaRegistro,
            detalle_hidratacion: item.detalle_hidratacion ?? []
          };
        });

        if (resp?.totales) {
          this.totales = {
            promedio_tiempo_por_dia: resp.totales.promedio_tiempo_por_dia ?? '00:00:00',
            promedio_peso_inicial: resp.totales.promedio_peso_inicial ?? 0,
            promedio_peso_final: resp.totales.promedio_peso_final ?? 0,
            promedio_diferencia_peso: resp.totales.promedio_diferencia_peso ?? 0,
            promedio_hidratacion: resp.totales.promedio_hidratacion ?? 0
          };
        }

        this.loading = false;
      },
      error: (error: any) => {
        this.loading = false;
        this.errorMsg = error?.error?.message || 'Error al cargar datos';
        console.error('Error al obtener hidratación por rango de fechas', error);
      }
    });
  }

  obtenerReporteParaSeleccion() {
    if (!this.selectedYear || !this.selectedMonth) return;

    this.loading = true;
    this.errorMsg = '';

    this.hidratacionService.onGetHidratacionXMes(this.selectedYear, this.selectedMonth).subscribe({
      next: (resp) => {
        const dataArray = resp?.data ?? [];
        
        this.hidratacionData = dataArray.map((item: any) => {
          const fechaObj = new Date(item.created_at);
          const fecha = fechaObj.toLocaleDateString('es-ES', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          });
          const horaRegistro = fechaObj.toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
          });
          
          return {
            fecha: fecha,
            promedio_tiempo_por_dia: item.detalles_resumidos?.promedio_tiempo_por_dia ?? '00:00:00',
            promedio_peso_inicial_por_dia: item.detalles_resumidos?.promedio_peso_inicial_por_dia ?? 0,
            promedio_peso_final_por_dia: item.detalles_resumidos?.promedio_peso_final_por_dia ?? 0,
            promedio_diferencia_peso_por_dia: item.detalles_resumidos?.promedio_diferencia_peso_por_dia ?? 0,
            hidratacion: item.detalles_resumidos?.hidratacion ?? 0,
            _id: item._id,
            granja: item.granja ?? '',
            viaje: item.viaje ?? '',
            sexo: item.sexo ?? '',
            edad: item.edad ?? '',
            usuario: item.usuario_id?.nombre ?? 'Usuario',
            horaRegistro: horaRegistro,
            detalle_hidratacion: item.detalle_hidratacion ?? []
          };
        });

        if (resp?.totales) {
          this.totales = {
            promedio_tiempo_por_dia: resp.totales.promedio_tiempo_por_dia ?? '00:00:00',
            promedio_peso_inicial: resp.totales.promedio_peso_inicial ?? 0,
            promedio_peso_final: resp.totales.promedio_peso_final ?? 0,
            promedio_diferencia_peso: resp.totales.promedio_diferencia_peso ?? 0,
            promedio_hidratacion: resp.totales.promedio_hidratacion ?? 0
          };
        }
        
        this.loading = false;
      },
      error: (err) => {
        console.error('Error al solicitar reporte por mes', err);
        this.errorMsg = 'Error al solicitar datos. Comprueba que el backend esté levantado y revisa la consola (Network).';
        this.hidratacionData = [];
        this.loading = false;
      },
    });
  }

  // ============================================
  // GESTIÓN DEL MODAL
  // ============================================

  abrirModal(registro: any) {
    this.registroSeleccionado = registro;
    this.modalVisible = false;
    window.setTimeout(() => {
      this.modalVisible = true;
    }, 10);
  }

  cerrarModal() {
    if (!this.registroSeleccionado) return;
    this.modalVisible = false;
    window.setTimeout(() => {
      this.registroSeleccionado = null;
    }, 200);
  }

  // ============================================
  // GESTIÓN DEL MODAL DE EDICIÓN DE HORAS
  // ============================================

  abrirModalEditarHoras(detalle: any) {
    this.detalleSeleccionado = detalle;
    this.horaEntradaValue = this.extraerHoraComoString(detalle.hora_entrada);
    this.horaSalidaValue = this.extraerHoraComoString(detalle.hora_salida);
    // Poblar campos individuales
    const pe = this.parsearHMS(this.horaEntradaValue);
    this.entradaH = pe.h; this.entradaM = pe.m; this.entradaS = pe.s;
    const ps = this.parsearHMS(this.horaSalidaValue);
    this.salidaH = ps.h; this.salidaM = ps.m; this.salidaS = ps.s;
    this.isEditHorasModalOpen = true;
  }

  cerrarModalEditarHoras() {
    this.isEditHorasModalOpen = false;
    this.detalleSeleccionado = null;
    this.horaEntradaValue = '';
    this.horaSalidaValue = '';
    this.entradaH = 0; this.entradaM = 0; this.entradaS = 0;
    this.salidaH = 0; this.salidaM = 0; this.salidaS = 0;
    this.errorMsgHoras = '';
    this.guardandoHoras = false;
  }

  /** Clamp: asegura que el valor esté en rango al salir del input */
  clampField(tipo: 'entradaH'|'entradaM'|'entradaS'|'salidaH'|'salidaM'|'salidaS') {
    const maxMap: Record<string, number> = { entradaH: 23, entradaM: 59, entradaS: 59, salidaH: 23, salidaM: 59, salidaS: 59 };
    if (this[tipo] == null || isNaN(this[tipo])) this[tipo] = 0;
    if (this[tipo] < 0) this[tipo] = 0;
    if (this[tipo] > maxMap[tipo]) this[tipo] = maxMap[tipo];
    this[tipo] = Math.floor(this[tipo]);
  }

  guardarHorasEditadas() {
    if (this.isDetalleEnProceso) return;
    this.errorMsgHoras = '';

    // Clamp todos los campos
    (['entradaH','entradaM','entradaS','salidaH','salidaM','salidaS'] as const).forEach(f => this.clampField(f));

    // Construir HH:mm:ss desde campos individuales
    const pad = (n: number) => String(n).padStart(2, '0');
    this.horaEntradaValue = `${pad(this.entradaH)}:${pad(this.entradaM)}:${pad(this.entradaS)}`;
    this.horaSalidaValue = `${pad(this.salidaH)}:${pad(this.salidaM)}:${pad(this.salidaS)}`;

    if (this.horaEntradaValue >= this.horaSalidaValue) {
      this.errorMsgHoras = 'La hora de entrada debe ser menor a la hora de salida';
      return;
    }

    if (!this.registroSeleccionado?._id || !this.detalleSeleccionado?.numero_entrada) {
      Swal.fire({ icon: 'error', title: 'Error', text: 'No se encontró la información necesaria para actualizar' });
      return;
    }

    this.guardandoHoras = true;

    const payload = {
      idHidratacion: this.registroSeleccionado._id,
      numero_entrada: this.detalleSeleccionado.numero_entrada,
      hora_entrada: this.convertirHoraAFormatoISO(this.horaEntradaValue),
      hora_salida: this.convertirHoraAFormatoISO(this.horaSalidaValue)
    };

    this.hidratacionService.actualizarHorasDetalle(payload).subscribe({
      next: (response) => {
        const index = this.registroSeleccionado.detalle_hidratacion.findIndex(
          (d: any) => d.numero_entrada === this.detalleSeleccionado.numero_entrada
        );
        if (index !== -1) {
          const updated = response?.data?.detalle_actualizado ?? {};
          const diffSec = (this.salidaH * 3600 + this.salidaM * 60 + this.salidaS) - (this.entradaH * 3600 + this.entradaM * 60 + this.entradaS);
          updated.diferencia_hora_entrada_salida = `${pad(Math.floor(diffSec / 3600))}:${pad(Math.floor((diffSec % 3600) / 60))}:${pad(diffSec % 60)}`;
          this.registroSeleccionado.detalle_hidratacion[index] = {
            ...this.registroSeleccionado.detalle_hidratacion[index],
            ...updated
          };
        }

        Swal.fire({ icon: 'success', title: 'Actualizado', text: 'Las horas se actualizaron correctamente', timer: 2000, showConfirmButton: false });
        this.cerrarModalEditarHoras();
      },
      error: (error) => {
        console.error('Error al actualizar horas:', error);
        this.guardandoHoras = false;
        Swal.fire({ icon: 'error', title: 'Error', text: error?.error?.message || error?.message || 'Error al actualizar las horas' });
      }
    });
  }

  // ============================================
  // HELPERS Y UTILIDADES
  // ============================================

  /** Extrae HH:mm:ss de un valor de hora (ISO, Date o string). Retorna '' si no es válido. */
  private extraerHoraComoString(hora: any): string {
    if (!hora) return '';
    const fecha = new Date(hora);
    return !isNaN(fecha.getTime()) ? fecha.toTimeString().slice(0, 8) : (hora || '');
  }

  /** Parsea un string HH:mm:ss a { h, m, s }. Devuelve 0s si no es válido. */
  private parsearHMS(hora: string): { h: number; m: number; s: number } {
    if (!hora) return { h: 0, m: 0, s: 0 };
    const parts = hora.split(':').map(p => parseInt(p, 10));
    return { h: parts[0] || 0, m: parts[1] || 0, s: parts[2] || 0 };
  }

  /** Convierte HH:mm:ss a ISO con fecha actual en formato UTC */
  convertirHoraAFormatoISO(hora: string): string {
    const [h, m, s] = hora.split(':').map(Number);
    const fecha = new Date();
    fecha.setHours(h, m, s, 0);
    return fecha.toISOString();
  }

  /** Formatea una hora para mostrar en la tabla (acepta ISO, Date o HH:mm:ss) */
  formatHora(hora: any): string {
    if (!hora) return '--:--:--';
    if (typeof hora === 'string' && /^\d{2}:\d{2}:\d{2}$/.test(hora)) return hora;
    const fecha = new Date(hora);
    return !isNaN(fecha.getTime()) ? fecha.toTimeString().slice(0, 8) : (typeof hora === 'string' ? hora : '--:--:--');
  }

  getSexoIcon(sexo: string): string {
    return sexo?.toLowerCase() === 'macho' ? '♂' : '♀';
  }

  getSexoColor(sexo: string): string {
    return sexo?.toLowerCase() === 'macho' ? 'text-blue-600 bg-blue-100' : 'text-pink-600 bg-pink-100';
  }

  isWarningDuration(duracion: string): boolean {
    if (!duracion) return false;
    const parts = duracion.split(':');
    if (parts.length !== 3) return false;
    
    const horas = parseInt(parts[0], 10);
    const minutos = parseInt(parts[1], 10);
    const segundos = parseInt(parts[2], 10);
    const totalSegundos = horas * 3600 + minutos * 60 + segundos;
    const limiteSegundos = 5400; // 01:30:00

    return totalSegundos > limiteSegundos;
  }

  // ============================================
  // CÁLCULOS
  // ============================================

  calcularPromedioHidratacionPorDia(registro: any): number {
    if (!registro?.detalle_hidratacion || registro.detalle_hidratacion.length === 0) {
      return 0;
    }

    const detalles = registro.detalle_hidratacion;
    const suma = detalles.reduce((acc: number, det: any) => {
      const valor = typeof det.hidratacion === 'string' 
        ? parseFloat(det.hidratacion) 
        : det.hidratacion;
      return acc + valor;
    }, 0);

    return suma / detalles.length;
  }

  calcularTotalesModal() {
    if (!this.registroSeleccionado?.detalle_hidratacion || 
        this.registroSeleccionado.detalle_hidratacion.length === 0) {
      return {
        peso_inicial: 0,
        peso_final: 0,
        diferencia_peso: 0,
        hidratacion: 0
      };
    }

    const detalles = this.registroSeleccionado.detalle_hidratacion;
    let sumaPesoInicial = 0;
    let sumaPesoFinal = 0;
    let sumaDiferenciaPeso = 0;
    let sumaHidratacion = 0;

    detalles.forEach((det: any) => {
      sumaPesoInicial += det.peso_inicial || 0;
      sumaPesoFinal += det.peso_final || 0;
      sumaDiferenciaPeso += det.diferencia_peso_inicial_final || 0;
      const hidratacion = typeof det.hidratacion === 'string' 
        ? parseFloat(det.hidratacion) 
        : det.hidratacion;
      sumaHidratacion += hidratacion || 0;
    });

    const cantidad = detalles.length;

    return {
      peso_inicial: sumaPesoInicial / cantidad,
      peso_final: sumaPesoFinal / cantidad,
      diferencia_peso: sumaDiferenciaPeso / cantidad,
      hidratacion: sumaHidratacion / cantidad
    };
  }

  // ============================================
  // EXPORTAR A EXCEL - MENSUAL
  // ============================================

  exportarExcelMensual(): void {
    if (this.hidratacionFiltrada.length === 0) {
      Swal.fire('Advertencia', 'No hay registros para exportar', 'warning');
      return;
    }

    try {
      const datos: any[] = [
        [
          'DÍA',
          'GRANJA',
          'PROMEDIO TIEMPO',
          'PROMEDIO PESO INICIAL (gr)',
          'PROMEDIO PESO FINAL (gr)',
          'PROMEDIO DIFERENCIA PESO (gr)',
          'HIDRATACIÓN'
        ]
      ];

      // Agregar datos de la tabla
      this.hidratacionFiltrada.forEach((registro: any) => {
        datos.push([
          registro.fecha,
          registro.granja,
          registro.promedio_tiempo_por_dia,
          registro.promedio_peso_inicial_por_dia?.toFixed(2) || '',
          registro.promedio_peso_final_por_dia?.toFixed(2) || '',
          registro.promedio_diferencia_peso_por_dia?.toFixed(2) || '',
          (this.calcularPromedioHidratacionPorDia(registro) * 100).toFixed(1) + '%'
        ]);
      });

      // Agregar fila de totales
      datos.push([]);
      datos.push([
        'TOTALES',
        '',
        this.totales.promedio_tiempo_por_dia,
        this.totales.promedio_peso_inicial?.toFixed(2) || '',
        this.totales.promedio_peso_final?.toFixed(2) || '',
        this.totales.promedio_diferencia_peso?.toFixed(2) || '',
        (this.totales.promedio_hidratacion * 100).toFixed(1) + '%'
      ]);

      const hoja = XLSX.utils.aoa_to_sheet(datos);
      hoja['!cols'] = [
        { wch: 14 },
        { wch: 18 },
        { wch: 16 },
        { wch: 20 },
        { wch: 18 },
        { wch: 22 },
        { wch: 14 }
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, hoja, 'Resumen Mensual');

      const nombreArchivo = `Hidratacion_Mensual_${this.months[this.selectedMonth - 1]}_${this.selectedYear}.xlsx`;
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
    if (this.hidratacionFiltrada.length === 0) {
      Swal.fire('Advertencia', 'No hay registros para exportar', 'warning');
      return;
    }

    try {
      const workbook = XLSX.utils.book_new();
      const datosCompletos: any[] = [];

      // Encabezado general
      datosCompletos.push([
        'FECHA',
        'GRANJA',
        'VIAJE',
        'SEXO',
        'EDAD',
        'USUARIO',
        'N° ENTRADA',
        'N° FICHO',
        'HORA ENTRADA',
        'HORA SALIDA',
        'DIF. HORA',
        'PESO INICIAL (gr)',
        'PESO FINAL (gr)',
        'DIF. PESO (gr)',
        'HIDRATACIÓN (%)'
      ]);

      // Iterar por cada registro del mes
      this.hidratacionFiltrada.forEach((registro: any) => {
        // Si no hay detalles, crear una fila vacía para ese día
        if (!registro.detalle_hidratacion || registro.detalle_hidratacion.length === 0) {
          datosCompletos.push([
            String(registro.fecha),
            String(registro.granja),
            String(registro.viaje),
            String(registro.sexo),
            String(registro.edad),
            String(registro.usuario),
            '', '', '', '', '', '', '', '', ''
          ]);
        } else {
          // Agregar una fila por cada detalle
          registro.detalle_hidratacion.forEach((det: any, index: number) => {
            datosCompletos.push([
              String(registro.fecha),
              String(registro.granja),
              String(registro.viaje),
              String(registro.sexo),
              String(registro.edad),
              String(registro.usuario),
              String(det.numero_entrada || ''),
              String(det.n_ficho || ''),
              String(this.formatHora(det.hora_entrada)),
              String(this.formatHora(det.hora_salida)),
              String(det.diferencia_hora_entrada_salida || '—'),
              String(det.peso_inicial ? det.peso_inicial.toFixed(2) : ''),
              String(det.peso_final ? det.peso_final.toFixed(2) : ''),
              String(det.diferencia_peso_inicial_final ? det.diferencia_peso_inicial_final.toFixed(2) : ''),
              String(det.hidratacion ? det.hidratacion.toFixed(1) : '')
            ]);
          });
        }
      });

      const hoja = XLSX.utils.aoa_to_sheet(datosCompletos);
      hoja['!cols'] = [
        { wch: 12 },
        { wch: 14 },
        { wch: 10 },
        { wch: 10 },
        { wch: 8 },
        { wch: 12 },
        { wch: 12 },
        { wch: 10 },
        { wch: 10 },
        { wch: 14 },
        { wch: 14 },
        { wch: 12 },
        { wch: 16 },
        { wch: 16 },
        { wch: 14 },
        { wch: 14 }
      ];

      XLSX.utils.book_append_sheet(workbook, hoja, 'Detalles Mensual');

      const nombreArchivo = `Hidratacion_Detalles_${this.months[this.selectedMonth - 1]}_${this.selectedYear}.xlsx`;
      XLSX.writeFile(workbook, nombreArchivo);

      Swal.fire('Éxito', 'Archivo exportado correctamente', 'success');
    } catch (error) {
      console.error('Error al exportar Excel Detalles:', error);
      Swal.fire('Error', 'Error al exportar el archivo', 'error');
    }
  }
}
