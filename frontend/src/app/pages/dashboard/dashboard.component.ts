import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chart } from 'chart.js/auto';
import { InyectorasService } from '../../services/inyectoras/inyectoras.service';
import { Subscription, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { DefectosCanalesService } from '../../services/defectos/defectos-canales.service';
import { HidratacionService } from '../../services/hidratacion/hidratacion.service';
import { RetencionEnteroService } from '../../services/retencion-entero/retencion-entero.service';
import { RetencionDespresadoService } from '../../services/retencion-despresado/retencion-despresado.service';

// Interface de máquinas
interface DashboardRow {
  mesAnio: string;
  IMAX: number;
  HENNEKEN: number;
  BELAN: number;
}

// Interface para hidratación
interface HidratacionRow {
  mesAnio: string;
  promedio_hidratacion: number;
}

// Interface para retención entero
interface RetencionEnteroRow {
  mesAnio: string;
  promedio_retencion: number;
}

// Interface para retención despresado
interface RetencionDespresadoRow {
  mesAnio: string;
  promedio_retencion: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, OnDestroy {

  rows: DashboardRow[] = [];
  rowsHidratacion: HidratacionRow[] = [];
  rowsRetencionEntero: RetencionEnteroRow[] = [];
  rowsRetencionDespresado: RetencionDespresadoRow[] = [];

  selectedYear: number | null = null;
  selectedMonth: number | null = null;
  availableYears: number[] = [];
  filtroActivo = false;
  noHayDatos = false;
  graficasListas = false;

  // Datos de defectos (resumen mensual para el gráfico de barras)
  defectosResumenMensual: { mesAnio: string; sinDefecto: number; granja: number; proceso: number }[] = [];

  // Gráficos
  private chartMaquinas: Chart | null = null;
  private chartTotalesDefectos: Chart | null = null;

  // Subscripciones
  private subs: Subscription[] = [];

  constructor(
    private inyectorasService: InyectorasService,
    private servicedc: DefectosCanalesService,
    private hidratacionService: HidratacionService,
    private retencionEnteroService: RetencionEnteroService,
    private retencionDespresadoService: RetencionDespresadoService
  ) {}

  ngOnInit(): void {
    // Inicializar valores de fecha
    this.inicializarFiltrosFecha();

    // 1) Carga de máquinas
    this.cargarMaquinas();

    // 2) Carga de hidratación
    this.cargarHidratacion();

    // 3) Carga de retención entero
    this.cargarRetencionEntero();

    // 4) Carga de retención despresado
    this.cargarRetencionDespresado();

    // 5) Carga de defectos canales
    this.obtenerReporteParaSeleccion();
  }

  ngOnDestroy(): void {
    this.chartMaquinas?.destroy();
    this.chartTotalesDefectos?.destroy();
    this.subs.forEach(s => s.unsubscribe());
  }

  // llama el servicio de inyectoras 
  private cargarMaquinas(): void {
    this.graficasListas = false;
    const s = this.inyectorasService.consultarInyectoras().subscribe({
      next: (resp: any) => {
        const data = resp?.body ?? resp;
        
        if (!Array.isArray(data)) {
          console.error('Los datos recibidos no son un array');
          return;
        }

        // Extraer años disponibles de TODOS los datos (sin filtrar)
        // Solo se hace en la primera carga
        if (this.availableYears.length === 0) {
          this.extraerAniosDisponiblesDesdeData(data);
        }

        // Filtrar por mes/año si está activo el filtro
        let datosFiltrados = data;

        if (this.filtroActivo && this.selectedYear && this.selectedMonth) {
          // Filtrar por mes y año específicos
          datosFiltrados = data.filter((registro: any) => {
            const fecha = new Date(registro.fecha);
            const mes = fecha.getUTCMonth() + 1;
            const anio = fecha.getUTCFullYear();
            const mesSeleccionado = Number(this.selectedMonth);
            const anioSeleccionado = Number(this.selectedYear);
            return mes === mesSeleccionado && anio === anioSeleccionado;
          });
        } else if (this.selectedYear) {
          // Filtrar solo por año (cuando no hay mes seleccionado)
          datosFiltrados = data.filter((registro: any) => {
            const fecha = new Date(registro.fecha);
            const anio = fecha.getUTCFullYear();
            const anioSeleccionado = Number(this.selectedYear);
            return anio === anioSeleccionado;
          });
        } else {
          // Sin filtro: mostrar últimos 12 meses
          const now = new Date();
          const hace12Meses = new Date(now.getFullYear(), now.getMonth() - 11, 1);
          datosFiltrados = data.filter((registro: any) => {
            const fecha = new Date(registro.fecha);
            return fecha >= hace12Meses;
          });
        }

        // Agrupar por mes/año y calcular promedios de porcentajeinyeccion
        const agrupadoPorMes: any = {};

        datosFiltrados.forEach((registro: any) => {
          const fecha = new Date(registro.fecha);
          const mes = fecha.getUTCMonth() + 1;
          const anio = fecha.getUTCFullYear();
          const clave = `${mes}/${anio}`;
          const equipo = String(registro.equipo || '').toUpperCase().trim();
          const porcentaje = Number(registro.porcentajeinyeccion) || 0;

          if (!agrupadoPorMes[clave]) {
            agrupadoPorMes[clave] = {
              mes,
              anio,
              IMAX: { suma: 0, count: 0 },
              HENNEKEN: { suma: 0, count: 0 },
              BELAN: { suma: 0, count: 0 }
            };
          }

          if (equipo.includes('IMAX')) {
            agrupadoPorMes[clave].IMAX.suma += porcentaje;
            agrupadoPorMes[clave].IMAX.count++;
          } else if (equipo.includes('HEN')) {
            agrupadoPorMes[clave].HENNEKEN.suma += porcentaje;
            agrupadoPorMes[clave].HENNEKEN.count++;
          } else if (equipo.includes('BEL')) {
            agrupadoPorMes[clave].BELAN.suma += porcentaje;
            agrupadoPorMes[clave].BELAN.count++;
          }
        });

        // Convertir a array y calcular promedios, ordenar cronológicamente
        this.rows = Object.keys(agrupadoPorMes).map(clave => {
          const datos = agrupadoPorMes[clave];
          return {
            mesAnio: clave,
            IMAX: datos.IMAX.count > 0 ? datos.IMAX.suma / datos.IMAX.count : 0,
            HENNEKEN: datos.HENNEKEN.count > 0 ? datos.HENNEKEN.suma / datos.HENNEKEN.count : 0,
            BELAN: datos.BELAN.count > 0 ? datos.BELAN.suma / datos.BELAN.count : 0
          };
        }).sort((a, b) => {
          const [ma, ya] = a.mesAnio.split('/').map(Number);
          const [mb, yb] = b.mesAnio.split('/').map(Number);
          return (ya * 12 + ma) - (yb * 12 + mb);
        });

        // Detectar si hay datos después del filtro
        this.noHayDatos = this.filtroActivo && this.rows.length === 0;
        
        // Primero hacer visible el contenedor, luego crear gráficos para que la animación sea visible
        setTimeout(() => {
          this.graficasListas = true;
          // Esperar a que Angular renderice el canvas visible antes de crear los gráficos
          setTimeout(() => {
            this.onCrearGraficoMaquinas();
          }, 50);
        }, 100);
      },
      error: (err) => console.error('Error llamando reporte máquinas:', err)
    });

    this.subs.push(s);
  }

  // Cargar datos de hidratación
  private cargarHidratacion(): void {
    // Si hay mes seleccionado, usar el endpoint específico para ese mes
    if (this.selectedMonth && this.selectedYear) {
      const s = this.hidratacionService.onGetHidratacionXMes(Number(this.selectedYear), Number(this.selectedMonth)).subscribe({
        next: (resp: any) => {
          this.procesarDatosHidratacionMes(resp, Number(this.selectedMonth!), Number(this.selectedYear!));
        },
        error: (err) => {
          console.error('Error al cargar hidratación para mes específico:', err);
          this.rowsHidratacion = [];
          this.graficasListas = true;
        }
      });
      this.subs.push(s);
      return;
    }

    // Sin mes seleccionado: cargar todos los meses del año seleccionado
    const now = new Date();
    const year = Number(this.selectedYear) || now.getFullYear();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const maxMes = (year === currentYear) ? currentMonth : 12;

    const meses: { year: number; month: number }[] = [];
    for (let m = 1; m <= maxMes; m++) {
      meses.push({ year, month: m });
    }

    const peticiones = meses.map(m => this.hidratacionService.onGetHidratacionXMes(m.year, m.month));

    const s = forkJoin(peticiones).subscribe({
      next: (respuestas) => {
        this.rowsHidratacion = respuestas
          .map((resp: any, idx) => {
            const promedio = Number(resp?.totales?.promedio_hidratacion) || 0;
            return {
              mesAnio: `${meses[idx].month}/${meses[idx].year}`,
              promedio_hidratacion: promedio > 0 ? promedio * 100 : 0
            };
          })
          .filter(r => r.promedio_hidratacion > 0);

        setTimeout(() => {
          this.graficasListas = true;
        }, 100);
      },
      error: (err) => {
        console.error('Error al cargar hidratación:', err);
        this.rowsHidratacion = [];
        this.graficasListas = true;
      }
    });
    this.subs.push(s);
  }

  private procesarDatosHidratacionMes(resp: any, mes: number, anio: number): void {
    if (resp?.totales) {
      const promedio = Number(resp.totales.promedio_hidratacion) || 0;
      const clave = `${mes}/${anio}`;

      if (promedio > 0) {
        this.rowsHidratacion = [{
          mesAnio: clave,
          promedio_hidratacion: promedio * 100
        }];
      } else {
        this.rowsHidratacion = [];
      }
    } else {
      // Fallback: procesar array de datos
      this.procesarDatosHidratacion(resp);
    }

    setTimeout(() => {
      this.graficasListas = true;
    }, 100);
  }

  private procesarDatosHidratacion(resp: any): void {
    // Si el backend devuelve totales precalculados
    if (resp?.totales) {
      const promedio = Number(resp.totales.promedio_hidratacion) || 0;

      // Si hay filtro de mes activo, usar el mes/año seleccionado
      // Si no, usar el mes actual (el backend devuelve el mes corriente por defecto)
      const ahora = new Date();
      const mes = this.selectedMonth ? Number(this.selectedMonth) : (ahora.getMonth() + 1);
      const anio = this.selectedYear ? Number(this.selectedYear) : ahora.getFullYear();
      const clave = `${mes}/${anio}`;

      if (promedio > 0) {
        this.rowsHidratacion = [{
          mesAnio: clave,
          promedio_hidratacion: promedio * 100
        }];
      } else {
        this.rowsHidratacion = [];
      }

      setTimeout(() => {
        this.graficasListas = true;
      }, 100);
      return;
    }

        // Si no hay totales, intentar procesar array de datos
        const data = resp?.data;

        if (Array.isArray(data) && data.length > 0) {
          // Agrupar por mes/año y calcular promedio de hidratación
          const agrupadoPorMes: any = {};

          data.forEach((registro: any) => {
            const fecha = new Date(registro.created_at);
            const mes = fecha.getUTCMonth() + 1;
            const anio = fecha.getUTCFullYear();
            const clave = `${mes}/${anio}`;

            // Buscar el promedio de hidratación del día
            let promedio_hidratacion = Number(registro.detalles_resumidos?.hidratacion) || 0;

            // Si es una fracción (< 1), convertir a porcentaje
            if (promedio_hidratacion > 0 && promedio_hidratacion < 1) {
              promedio_hidratacion = promedio_hidratacion * 100;
            }

            if (!agrupadoPorMes[clave]) {
              agrupadoPorMes[clave] = {
                mes,
                anio,
                suma: 0,
                count: 0
              };
            }

            agrupadoPorMes[clave].suma += promedio_hidratacion;
            agrupadoPorMes[clave].count++;
          });

          // Convertir a array y calcular promedios
          this.rowsHidratacion = Object.keys(agrupadoPorMes).map(clave => {
            const datos = agrupadoPorMes[clave];
            return {
              mesAnio: clave,
              promedio_hidratacion: datos.count > 0 ? datos.suma / datos.count : 0
            };
          }).sort((a, b) => {
            const [ma, ya] = a.mesAnio.split('/').map(Number);
            const [mb, yb] = b.mesAnio.split('/').map(Number);
            return (yb * 12 + mb) - (ya * 12 + ma);
          });
        } else {
          this.rowsHidratacion = [];
        }

        setTimeout(() => {
          this.graficasListas = true;
        }, 100);
  }

  private extraerAniosDisponiblesDesdeData(data: any[]): void {
    const aniosSet = new Set<number>();
    
    data.forEach(registro => {
      const fecha = new Date(registro.fecha);
      const anio = fecha.getUTCFullYear();
      if (!isNaN(anio)) {
        aniosSet.add(anio);
      }
    });

    this.availableYears = Array.from(aniosSet).sort((a, b) => b - a);
    
    // Si no hay años disponibles, usar el año actual
    if (this.availableYears.length === 0) {
      this.availableYears = [new Date().getFullYear()];
    }
  }

  // crea el grafico por maquinas 
  private onCrearGraficoMaquinas(): void {
    const labels = this.rows.map(r => r.mesAnio);
    const imaxData = this.rows.map(r => Number(r.IMAX) || 0);
    const hennekenData = this.rows.map(r => Number(r.HENNEKEN) || 0);
    const belanData = this.rows.map(r => Number(r.BELAN) || 0);

    if (this.chartMaquinas) this.chartMaquinas.destroy();

    const ctx = (document.getElementById('graficoMaquinas') as HTMLCanvasElement | null)?.getContext('2d');
    if (!ctx) return;

    const colorIMAX = '#93c5fd';
    const colorHEN  = '#a7f3d0';
    const colorBEL  = '#fde68a';

    this.chartMaquinas = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'IMAX', data: imaxData, backgroundColor: colorIMAX },
          { label: 'HENNEKEN', data: hennekenData, backgroundColor: colorHEN },
          { label: 'BELAN', data: belanData, backgroundColor: colorBEL }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animations: {
          y: {
            from: (ctx: any) => {
              if (ctx.type === 'data') {
                return ctx.chart.scales.y.getPixelForValue(0);
              }
            },
            duration: 1500,
            easing: 'easeOutBounce' as any,
            delay: (ctx: any) => (ctx.type === 'data') ? ctx.datasetIndex * 200 + ctx.dataIndex * 100 : 0
          }
        },
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: (ctx) =>
                `${ctx.dataset.label}: ${Number(ctx.parsed.y ?? 0).toLocaleString('es-CO')}`
            }
          }
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: { precision: 0, callback: (v) => Number(v).toLocaleString('es-CO') }
          }
        }
      }
    });
  }

  // se llama el servicio de defectos canales
  obtenerReporteParaSeleccion(): void {
    const now = new Date();
    const year  = this.selectedYear  ?? now.getFullYear();

    // Si hay mes seleccionado, cargar solo ese mes
    if (this.selectedMonth) {
      const s = this.servicedc.onGetDefectosCanalesXMes(year, Number(this.selectedMonth)).subscribe({
        next: (resp) => {
          const body = (resp as any)?.body ?? resp;

          // Para el gráfico de barras, un solo mes
          const totales = body?.totalesxdefecto;
          const sinDef = totales?.cantidad_sin_defecto ?? 0;
          const granja = totales?.cantidad_defectos_granja ?? 0;
          const proceso = totales?.cantidad_defectos_proceso ?? 0;

          // Solo agregar si hay datos reales
          if ((sinDef + granja + proceso) > 0) {
            this.defectosResumenMensual = [{
              mesAnio: `${this.selectedMonth}/${year}`,
              sinDefecto: sinDef,
              granja: granja,
              proceso: proceso
            }];
          } else {
            this.defectosResumenMensual = [];
          }

          setTimeout(() => this.onCrearGraficoTotalesDefectos(), 100);
        },
        error: (err) => this.manejarErrorDefectos(err)
      });
      this.subs.push(s);
      return;
    }

    // Sin mes seleccionado: cargar los 12 meses del año seleccionado
    const meses: { year: number; month: number }[] = [];
    const selectedYearNum = Number(year);
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    // Si es el año actual, solo cargar hasta el mes actual; si es otro año, cargar los 12
    const maxMes = (selectedYearNum === currentYear) ? currentMonth : 12;
    for (let m = 1; m <= maxMes; m++) {
      meses.push({ year: selectedYearNum, month: m });
    }

    const peticiones = meses.map(m => this.servicedc.onGetDefectosCanalesXMes(m.year, m.month));

    const s = forkJoin(peticiones).subscribe({
      next: (respuestas) => {
        this.defectosResumenMensual = respuestas.map((resp, idx) => {
          const body = (resp as any)?.body ?? resp;
          const totales = body?.totalesxdefecto;
          return {
            mesAnio: `${meses[idx].month}/${meses[idx].year}`,
            sinDefecto: totales?.cantidad_sin_defecto ?? 0,
            granja: totales?.cantidad_defectos_granja ?? 0,
            proceso: totales?.cantidad_defectos_proceso ?? 0
          };
        }).filter(r => (r.sinDefecto + r.granja + r.proceso) > 0); // Solo meses con datos

        setTimeout(() => this.onCrearGraficoTotalesDefectos(), 100);
      },
      error: (err) => this.manejarErrorDefectos(err)
    });
    this.subs.push(s);
  }

  private manejarErrorDefectos(err: any): void {
    console.error('Error al solicitar reporte defectos canales:', err);
    this.defectosResumenMensual = [];
    setTimeout(() => this.onCrearGraficoTotalesDefectos(), 100);
  }

  private onCrearGraficoTotalesDefectos(): void {
    if (this.chartTotalesDefectos) this.chartTotalesDefectos.destroy();

    const ctx = (document.getElementById('graficoTotalesDefectos') as HTMLCanvasElement | null)?.getContext('2d');
    if (!ctx) return;

    const resumen = this.defectosResumenMensual;
    if (!resumen || resumen.length === 0) return;

    const labels = resumen.map(r => r.mesAnio);
    const sinDefectoData = resumen.map(r => r.sinDefecto);
    const granjaData = resumen.map(r => r.granja);
    const procesoData = resumen.map(r => r.proceso);

    this.chartTotalesDefectos = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Sin defecto', data: sinDefectoData, backgroundColor: '#93c5fd' },
          { label: 'Defectos granja', data: granjaData, backgroundColor: '#fde68a' },
          { label: 'Defectos proceso', data: procesoData, backgroundColor: '#fca5a5' }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animations: {
          y: {
            from: (ctx: any) => {
              if (ctx.type === 'data') {
                return ctx.chart.scales.y.getPixelForValue(0);
              }
            },
            duration: 1500,
            easing: 'easeOutBounce' as any,
            delay: (ctx: any) => (ctx.type === 'data') ? ctx.datasetIndex * 200 + ctx.dataIndex * 100 : 0
          }
        },
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: (ctx) =>
                `${ctx.dataset.label}: ${Number(ctx.parsed.y ?? 0).toLocaleString('es-CO')}`
            }
          }
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: { precision: 0, callback: (v) => Number(v).toLocaleString('es-CO') }
          }
        }
      }
    });
  } 

  // Cargar datos de retención entero
  private cargarRetencionEntero(): void {
    // Si hay mes seleccionado, cargar solo ese mes
    if (this.selectedMonth && this.selectedYear) {
      const s = this.retencionEnteroService.getReporteXMes(Number(this.selectedYear), Number(this.selectedMonth)).subscribe({
        next: (resp: any) => {
          const body = resp?.body;
          if (Array.isArray(body) && body.length > 0) {
            const y = Number(this.selectedYear);
            const m = Number(this.selectedMonth);
            // Filtrar solo días que pertenecen al mes solicitado
            const datosMes = body.filter((dia: any) => {
              const f = new Date(dia.fecha);
              return f.getFullYear() === y && (f.getMonth() + 1) === m;
            });
            if (datosMes.length > 0) {
              // Calcular igual que la tabla principal: promedio de avg(porcentaje_retencion_de_inyeccion_tecnas) de cada día desde las muestras
              const promediosPorDia = datosMes.map((dia: any) => {
                const muestras = dia.muestras || [];
                if (muestras.length === 0) return 0;
                const suma = muestras.reduce((acc: number, m: any) => acc + (m.porcentaje_retencion_de_inyeccion_tecnas || 0), 0);
                return suma / muestras.length;
              });
              const promedio = parseFloat((promediosPorDia.reduce((a: number, b: number) => a + b, 0) / promediosPorDia.length).toFixed(1));
              this.rowsRetencionEntero = [{
                mesAnio: `${this.selectedMonth}/${this.selectedYear}`,
                promedio_retencion: promedio
              }];
            } else {
              this.rowsRetencionEntero = [];
            }
          } else {
            this.rowsRetencionEntero = [];
          }
        },
        error: () => { this.rowsRetencionEntero = []; }
      });
      this.subs.push(s);
      return;
    }

    // Sin mes: cargar todos los meses del año
    const now = new Date();
    const year = Number(this.selectedYear) || now.getFullYear();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const maxMes = (year === currentYear) ? currentMonth : 12;

    const meses: { year: number; month: number }[] = [];
    for (let m = 1; m <= maxMes; m++) {
      meses.push({ year, month: m });
    }

    const peticiones = meses.map(m => this.retencionEnteroService.getReporteXMes(m.year, m.month).pipe(catchError(() => of({ body: [] }))));

    const s = forkJoin(peticiones).subscribe({
      next: (respuestas) => {
        this.rowsRetencionEntero = respuestas
          .map((resp: any, idx) => {
            const body = resp?.body;
            if (Array.isArray(body) && body.length > 0) {
              // Filtrar solo días que pertenecen al mes solicitado
              const datosMes = body.filter((dia: any) => {
                const f = new Date(dia.fecha);
                return f.getFullYear() === meses[idx].year && (f.getMonth() + 1) === meses[idx].month;
              });
              if (datosMes.length > 0) {
                const promediosPorDia = datosMes.map((dia: any) => {
                  const muestras = dia.muestras || [];
                  if (muestras.length === 0) return 0;
                  const suma = muestras.reduce((acc: number, m: any) => acc + (m.porcentaje_retencion_de_inyeccion_tecnas || 0), 0);
                  return suma / muestras.length;
                });
                const promedio = parseFloat((promediosPorDia.reduce((a: number, b: number) => a + b, 0) / promediosPorDia.length).toFixed(1));
                return {
                  mesAnio: `${meses[idx].month}/${meses[idx].year}`,
                  promedio_retencion: promedio
                };
              }
            }
            return { mesAnio: `${meses[idx].month}/${meses[idx].year}`, promedio_retencion: 0 };
          })
          .filter(r => r.promedio_retencion > 0);
      },
      error: () => { this.rowsRetencionEntero = []; }
    });
    this.subs.push(s);
  }

  // Cargar datos de retención despresado
  private cargarRetencionDespresado(): void {
    // Si hay mes seleccionado, cargar solo ese mes
    if (this.selectedMonth && this.selectedYear) {
      const y = Number(this.selectedYear);
      const m = Number(this.selectedMonth);
      const fecha_inicio = `${y}-${String(m).padStart(2, '0')}-01`;
      const ultimoDia = new Date(y, m, 0).getDate();
      const fecha_fin = `${y}-${String(m).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`;
      const s = this.retencionDespresadoService.consultarInformacionPorMes(fecha_inicio, fecha_fin).subscribe({
        next: (resp: any) => {
          const body = resp?.body;
          if (Array.isArray(body) && body.length > 0) {
            // Filtrar solo los días que realmente pertenecen al mes solicitado
            const datosMes = body.filter((dia: any) => {
              const [anio, mes] = dia.fecha.split('-').map(Number);
              return anio === y && mes === m;
            });
            if (datosMes.length > 0) {
              const suma = datosMes.reduce((acc: number, dia: any) => acc + (dia.promedios?.porcentaje_retencion_de_inyeccion_tecnas || 0), 0);
              const promedio = parseFloat((suma / datosMes.length).toFixed(1));
              this.rowsRetencionDespresado = [{
                mesAnio: `${this.selectedMonth}/${this.selectedYear}`,
                promedio_retencion: promedio
              }];
            } else {
              this.rowsRetencionDespresado = [];
            }
          } else {
            this.rowsRetencionDespresado = [];
          }
        },
        error: () => { this.rowsRetencionDespresado = []; }
      });
      this.subs.push(s);
      return;
    }

    // Sin mes: cargar todos los meses del año
    const now = new Date();
    const year = Number(this.selectedYear) || now.getFullYear();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const maxMes = (year === currentYear) ? currentMonth : 12;

    const meses: { year: number; month: number }[] = [];
    for (let m = 1; m <= maxMes; m++) {
      meses.push({ year, month: m });
    }

    const peticiones = meses.map(m => {
      const fi = `${m.year}-${String(m.month).padStart(2, '0')}-01`;
      const ultimoDia = new Date(m.year, m.month, 0).getDate();
      const ff = `${m.year}-${String(m.month).padStart(2, '0')}-${String(ultimoDia).padStart(2, '0')}`;
      return this.retencionDespresadoService.consultarInformacionPorMes(fi, ff).pipe(catchError(() => of({ body: [] })));
    });

    const s = forkJoin(peticiones).subscribe({
      next: (respuestas) => {
        this.rowsRetencionDespresado = respuestas
          .map((resp: any, idx) => {
            const body = resp?.body;
            if (Array.isArray(body) && body.length > 0) {
              // Filtrar solo los días que realmente pertenecen al mes solicitado
              const datosMes = body.filter((dia: any) => {
                const [anio, mes] = dia.fecha.split('-').map(Number);
                return anio === meses[idx].year && mes === meses[idx].month;
              });
              if (datosMes.length > 0) {
                const suma = datosMes.reduce((acc: number, dia: any) => acc + (dia.promedios?.porcentaje_retencion_de_inyeccion_tecnas || 0), 0);
                const promedio = parseFloat((suma / datosMes.length).toFixed(1));
                return {
                  mesAnio: `${meses[idx].month}/${meses[idx].year}`,
                  promedio_retencion: promedio
                };
              }
            }
            return { mesAnio: `${meses[idx].month}/${meses[idx].year}`, promedio_retencion: 0 };
          })
          .filter(r => r.promedio_retencion > 0);
      },
      error: () => { this.rowsRetencionDespresado = []; }
    });
    this.subs.push(s);
  }

  trackByMes(index: number, row: any) {
    return row.mesAnio;
  }

  // Inicializar filtros de fecha
  private inicializarFiltrosFecha(): void {
    const now = new Date();
    this.selectedYear = now.getFullYear();
    this.selectedMonth = null; // Sin filtro de mes por defecto
  }

  // Manejador cuando cambia el filtro (mes o año)
  onFiltroChange(): void {
    if (!this.selectedYear) {
      return;
    }

    // Activar filtro si hay mes seleccionado o si el año no es el actual
    const currentYear = new Date().getFullYear();
    this.filtroActivo = this.selectedMonth !== null || Number(this.selectedYear) !== currentYear;
    this.cargarMaquinas();
    this.cargarHidratacion();
    this.cargarRetencionEntero();
    this.cargarRetencionDespresado();
    this.obtenerReporteParaSeleccion();
  }

  // Limpiar filtro y volver a fecha actual
  limpiarFiltro(): void {
    const now = new Date();
    this.selectedYear = now.getFullYear();
    this.selectedMonth = null;
    this.filtroActivo = false;
    this.cargarMaquinas();
    this.cargarHidratacion();
    this.cargarRetencionEntero();
    this.cargarRetencionDespresado();
    this.obtenerReporteParaSeleccion();
  }

  // Obtener nombre del mes
  obtenerNombreMes(mes: number): string {
    const meses = [
      'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
      'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
    ];
    return meses[mes - 1] || '';
  }

  // Obtener texto para mostrar en el indicador de filtro
  obtenerTextoFiltro(): string {
    if (!this.selectedMonth) {
      return `Año ${this.selectedYear}`;
    }
    return `${this.obtenerNombreMes(this.selectedMonth)} ${this.selectedYear}`;
  }
}