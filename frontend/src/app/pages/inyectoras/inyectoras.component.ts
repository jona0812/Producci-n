
import { Component } from '@angular/core';
import { InyectorasService } from '../../services/inyectoras/inyectoras.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import Swal from 'sweetalert2';

interface Inyectora { [key: string]: any; }

@Component({
  selector: 'app-inyectoras',
  templateUrl: './inyectoras.component.html',
  styleUrls: ['./inyectoras.component.css'],
  standalone: true,
  imports: [CommonModule, FormsModule],
})
export class InyectorasComponent {
  inyectoras: Inyectora[] = [];

  // UI states
  loading = false;
  errorMessage = '';

  // Filtros
  terminoBusqueda = '';
  filteredRows: Inyectora[] = [];
  // Filtro por equipo
  equipos: string[] = [];
  selectedEquipo: string = '';
  isEquipoOpen: boolean = false;

  // Rango de fechas (input <type="date">)
  fechaDesde: string = '';   // 'YYYY-MM-DD'
  fechaHasta: string = '';   // 'YYYY-MM-DD'
  fechaError: string = '';

  // Paginación
  pageSizes = [10, 20, 50, 100];
  pageSizeOpen = false;
  pageSize = 10;
  paginaActual = 1;
  totalPaginas = 1;
  rangoInicio = 0;
  rangoFin = 0;
  pagedRows: Inyectora[] = [];

  // ====== Estilos PDF (ajustables) ======
  private readonly PDF_TITLE_FONT_SIZE = 16;
  private readonly PDF_RANGE_FONT_SIZE = 11;
  private readonly PDF_TABLE_FONT_SIZE = 9;
  private readonly PDF_TABLE_HEAD_FONT_SIZE = 6;

  headersOrdenados: string[] = [
    'fecha',
    'hora',
    'csalmtqinyeccion',
    'csalmretorno',
    'cenfriadordeplacas',
    'cinicialsinmarinar',
    'pesoinicial',
    'ctemperaturademarinado',
    'pesofinal',
    'avance',
    'presion',
    'porcentajeinyeccion',
    'ctanquepulmon',
    'equipo',
    'observaciones',
    'encargado',
  ];

  readonly headersAlias: Record<string, string> = {
    fecha: 'FECHA',
    hora: 'HORA',
    csalmtqinyeccion: '°C SALM.TQ Iny.',
    csalmretorno: '°C SALM RETORN',
    cenfriadordeplacas: '°C ENFR.PLACAS',
    cinicialsinmarinar: '°C INI. SIN MARINAR',
    pesoinicial: 'PESO INICIAL',
    ctemperaturademarinado: '°C MARINADO',
    pesofinal: 'PESO FINAL',
    avance: 'Avance',
    presion: 'Presión',
    porcentajeinyeccion: '% Iny.',
    ctanquepulmon: '°C Pulmón',
    equipo: 'Equipo',
    observaciones: 'OBSERVACIONES',
    encargado: 'ENCARGADO',
  };

  logoDataUrl?: string;

  constructor(private inyectorasService: InyectorasService) {}

  ngOnInit() {
    this.onGetInformacionInyectoras();
  }

  onGetInformacionInyectoras() {
    this.loading = true;
    this.errorMessage = '';

    this.inyectorasService.consultarInyectoras().subscribe({
      next: (response) => {
        let data: any[] = [];
        if (Array.isArray(response)) data = response;
        else if (response?.body && Array.isArray(response.body)) data = response.body;
        else if (response?.data) data = response.data;

        // Ordenar por fecha+hora
        this.inyectoras = [...data].sort((a: any, b: any) => {
          const da = new Date(`${String(a['fecha'] ?? '').split('T')[0]} ${a['hora'] ?? ''}`);
          const db = new Date(`${String(b['fecha'] ?? '').split('T')[0]} ${b['hora'] ?? ''}`);
          return da.getTime() - db.getTime();
        });

        this.loading = false;

        // Extraer equipos únicos (normalizar espacios). Excluir placeholders como 'no disponible'.
        const set = new Set<string>();
        for (const r of this.inyectoras) {
          const eq = (r?.['equipo'] ?? '').toString().trim();
          if (!eq) continue;
          const low = eq.toLowerCase();
          if (low === 'no disponible') continue;
          set.add(eq);
        }
        this.equipos = Array.from(set).sort((a, b) => a.localeCompare(b));

        // Inicializar filtro por mes actual para acelerar carga
        const { desdeIso, hastaIso } = this.getCurrentMonthBoundsIso();
        this.fechaDesde = desdeIso;
        this.fechaHasta = hastaIso;
        this.filtrarInyectoras(true);
      },
      error: (error) => {
        console.error('Error al obtener inyectoras:', error);
        this.errorMessage = 'Error al cargar los datos.';
        this.loading = false;
      },
    });
  }

  // ====== Handlers de fecha ======
  onFechaChange() {
    this.fechaError = '';
    const dDesde = this.dateStrToStartOfDayMillisLocal(this.fechaDesde);
    const dHasta = this.dateStrToEndOfDayMillisLocal(this.fechaHasta);
    if (dDesde && dHasta && dDesde > dHasta) {
      this.fechaError = 'La fecha "Desde" no puede ser mayor que "Hasta".';
    }
    this.filtrarInyectoras(true);
  }

  limpiarFiltros() {
    this.terminoBusqueda = '';
    this.fechaDesde = '';
    this.fechaHasta = '';
    this.fechaError = '';
    this.selectedEquipo = '';
    this.filtrarInyectoras(true);
  }

  toggleEquipo() {
    this.isEquipoOpen = !this.isEquipoOpen;
  }

  selectEquipo(e: string | '') {
    this.selectedEquipo = e || '';
    this.isEquipoOpen = false;
    this.filtrarInyectoras(true);
  }

  // ====== Filtrado combinado (rango de fechas + texto) ======
  filtrarInyectoras(resetPagina = false) {
    let base = [...this.inyectoras];

    const dDesde = this.dateStrToStartOfDayMillisLocal(this.fechaDesde);
    const dHasta = this.dateStrToEndOfDayMillisLocal(this.fechaHasta);

    if (dDesde || dHasta) {
      base = base.filter((r) => {
        const recMs = this.recordDateToMillisLocal(r['fecha']);
        if (recMs == null) return true;
        const okDesde = !dDesde || recMs >= dDesde;
        const okHasta = !dHasta || recMs <= dHasta;
        return okDesde && okHasta;
      });
    }

    const term = this.terminoBusqueda.trim().toLowerCase();
    if (!term) {
      this.filteredRows = base;
    } else {
      this.filteredRows = base.filter((r) => {
        return this.headersOrdenados.some((h) => {
          let v: any = r[h];
          if (h === 'encargado') v = r['encargado']?.nombre ?? '';
          if (h === 'fecha' && v) v = this.formatIsoDateOnlyToEsCO(v);
          if (h === 'hora' && v) v = String(v).slice(0, 5);
          return String(v ?? '').toLowerCase().includes(term);
        });
      });
    }

    // Aplicar filtro por equipo si está seleccionado
    if (this.selectedEquipo) {
      const sel = this.selectedEquipo.toString().trim().toLowerCase();
      this.filteredRows = this.filteredRows.filter(r => ((r?.['equipo'] ?? '').toString().trim().toLowerCase()) === sel);
    }

    if (resetPagina) this.paginaActual = 1;
    this.recalcPagination();
  }

  // ====== Paginación ======
  togglePageSizeOpen() {
    this.pageSizeOpen = !this.pageSizeOpen;
  }

  setPageSize(size: number) {
    this.pageSize = size;
    this.pageSizeOpen = false;
    this.paginaActual = 1;
    this.recalcPagination();
  }

  recalcPagination() {
    const total = this.filteredRows.length;
    this.totalPaginas = Math.max(1, Math.ceil(total / this.pageSize));
    const startIndex = (this.paginaActual - 1) * this.pageSize;
    const endIndex = Math.min(startIndex + this.pageSize, total);

    this.pagedRows = this.filteredRows.slice(startIndex, endIndex);

    this.rangoInicio = total === 0 ? 0 : startIndex + 1;
    this.rangoFin = endIndex;
  }

  irPrimeraPagina() {
    if (this.paginaActual !== 1) {
      this.paginaActual = 1;
      this.recalcPagination();
    }
  }

  irPaginaAnterior() {
    if (this.paginaActual > 1) {
      this.paginaActual -= 1;
      this.recalcPagination();
    }
  }

  irPaginaSiguiente() {
    if (this.paginaActual < this.totalPaginas) {
      this.paginaActual += 1;
      this.recalcPagination();
    }
  }

  irUltimaPagina() {
    if (this.paginaActual !== this.totalPaginas) {
      this.paginaActual = this.totalPaginas;
      this.recalcPagination();
    }
  }

  trackByHeader(_: number, h: string) {
    return h;
  }

  // ====== Formatos visibles ======
  formatFecha(value: any): string {
    if (!value) return '';
    try {
      const fechaISO = String(value).split('T')[0] ?? String(value);
      const d = this.parseDateStrLocal(fechaISO);
      return d ? d.toLocaleDateString('es-CO') : String(value);
    } catch {
      return String(value);
    }
  }

  formatHora(value: any): string {
    if (!value) return '';
    return String(value).slice(0, 5);
  }

  /** Formatea pesos con separador de miles '.' y coma decimal según locale es-CO.
   *  Ejemplo: 1193 -> '1.193', 1193.5 -> '1.193,5'
   */
  formatPeso(value: any): string {
    if (value === null || value === undefined || value === '') return '';
    try {
      let raw: any = value;
      if (typeof raw === 'string') {
        raw = raw.trim().replace(/\s+/g, '');
        // Aceptar tanto ',' como '.' como separador decimal al parsear
        raw = raw.replace(/,/g, '.');
      }
      const n = Number(raw);
      if (!isFinite(n)) return String(value);
      // Si es entero, no mostramos decimales
      if (Math.floor(n) === n) {
        return new Intl.NumberFormat('es-CO').format(n);
      }
      // Si tiene decimales, mostramos hasta 2 decimales (sin ceros innecesarios)
      return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(n);
    } catch {
      return String(value);
    }
  }

  /** Formatea el campo porcentajeinyeccion almacenado como entero donde 45 -> 4.5% (divide por 10).
   *  Devuelve cadena vacía si no es número válido.
   *  Resultado usa locale 'es-CO' (coma decimal). Ej: 45 -> '4,5%'
   */
  formatPorcentaje(value: any): string {
    if (value === null || value === undefined || value === '') return '';
    try {
      let raw: any = value;
      if (typeof raw === 'string') {
        raw = raw.trim().replace(/\s+/g, '');
        raw = raw.replace(/,/g, '.');
      }
      const n = Number(raw);
      if (!isFinite(n)) return String(value);
      const percent = n / 10;
      const formatted = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(percent);
      return `${formatted}%`;
    } catch {
      return String(value);
    }
  }

  /** Calcula el porcentaje de inyección basado en (pesofinal - pesoinicial) / pesoinicial * 100 */
  calcularPorcentajeInyeccion(row: any): string {
    const pesoinicial = row?.['pesoinicial'];
    const pesofinal = row?.['pesofinal'];
    
    if (pesoinicial === null || pesoinicial === undefined || pesoinicial === '' ||
        pesofinal === null || pesofinal === undefined || pesofinal === '' ||
        Number(pesoinicial) === 0) {
      return '';
    }
    
    try {
      const pi = Number(pesoinicial);
      const pf = Number(pesofinal);
      
      if (!isFinite(pi) || !isFinite(pf)) return '';
      
      const porcentaje = ((pf - pi) / pi) * 100;
      const formatted = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(porcentaje);
      return `${formatted}%`;
    } catch {
      return '';
    }
  }

  /** Convierte porcentajeinyeccion a número decimal (45 -> 4.5) para exportar a Excel */
  private toPorcentajeDecimal(value: any): number | string {
    if (value === null || value === undefined || value === '') return '';
    try {
      let raw: any = value;
      if (typeof raw === 'string') {
        raw = raw.trim().replace(/\s+/g, '');
        raw = raw.replace(/,/g, '.');
      }
      const n = Number(raw);
      if (!isFinite(n)) return String(value);
      return n / 10;
    } catch {
      return String(value);
    }
  }

  // ===== Helpers de fecha (LOCAL) =====

  // Convierte 'YYYY-MM-DD' al INICIO del día local (00:00:00.000)
  
// Convierte 'YYYY-MM-DD' al INICIO del día local (00:00:00.000) SIN usar Date(s) en UTC
private dateStrToStartOfDayMillisLocal(s: string): number | null {
  const d = this.parseDateStrLocal(s);
  if (!d) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime();
}

// Convierte 'YYYY-MM-DD' al FIN del día local (23:59:59.999) SIN usar Date(s) en UTC
private dateStrToEndOfDayMillisLocal(s: string): number | null {
  const d = this.parseDateStrLocal(s);
  if (!d) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();
}


  // Normaliza r['fecha'] a milisegundos local comparando solo la fecha (evita TZ)
  private recordDateToMillisLocal(v: any): number | null {
    if (!v) return null;
    try {
      const raw = String(v);
      const onlyDate = raw.includes('T') ? raw.split('T')[0] : raw; // toma solo 'YYYY-MM-DD'
      const d = this.parseDateStrLocal(onlyDate); // se interpreta en local
      if (!d) return null;
      // Usar 12:00 para evitar problemas de DST al normalizar; comparamos por fecha.
      return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0).getTime();
    } catch {
      return null;
    }
  }

  // Parse 'YYYY-MM-DD' como fecha LOCAL (sin desplazamiento de TZ)
  
private parseDateStrLocal(s: string): Date | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null; // ✅ Validación para evitar null
  const y = Number(m[1]);
  const mon = Number(m[2]) - 1;
  const d = Number(m[3]);
  return new Date(y, mon, d, 0, 0, 0, 0); // medianoche local
}

  private formatDateStrLocalToEsCO(s: string): string {
    const d = this.parseDateStrLocal(s);
    return d ? d.toLocaleDateString('es-CO') : String(s);
  }

  private formatIsoDateOnlyToEsCO(v: any): string {
    if (!v) return '';
    try {
      const fechaISO = String(v).includes('T') ? String(v).split('T')[0] : String(v);
      const d = this.parseDateStrLocal(fechaISO);
      return d ? d.toLocaleDateString('es-CO') : String(v);
    } catch {
      return String(v);
    }
  }

  private getCurrentMonthBoundsIso(): { desdeIso: string; hastaIso: string } {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const desde = new Date(y, m, 1);
    const hasta = new Date(y, m + 1, 0);
    const toIso = (d: Date) => {
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      return `${d.getFullYear()}-${mm}-${dd}`;
    };
    return { desdeIso: toIso(desde), hastaIso: toIso(hasta) };
  }

  private formatTodayEsCO(): string {
    const now = new Date();
    return now.toLocaleDateString('es-CO');
  }

  /** Devuelve los límites de fecha (min y max) de las filas filtradas en formato 'YYYY-MM-DD' si es posible */
  private getFilteredDateBounds(rows: any[]): { min?: string; max?: string } {
    if (!rows || rows.length === 0) return {};
    let minMs: number | null = null;
    let maxMs: number | null = null;
    let minIso: string | undefined;
    let maxIso: string | undefined;

    for (const r of rows) {
      const v = r?.['fecha'];
      if (!v) continue;
      const iso = String(v).includes('T') ? String(v).split('T')[0] : String(v);
      const ms = this.recordDateToMillisLocal(iso);
      if (ms == null) continue;
      if (minMs == null || ms < minMs) { minMs = ms; minIso = iso; }
      if (maxMs == null || ms > maxMs) { maxMs = ms; maxIso = iso; }
    }
    return { min: minIso, max: maxIso };
  }

  /** True si s es 'YYYY-MM-DD' */
  private isCompleteDateStr(s: string | null | undefined): boolean {
    if (!s) return false;
    return /^\d{4}-\d{2}-\d{2}$/.test(s.trim());
  }

  // ===================== Imagen: cargar WEBP desde /assets, aplanar alpha a blanco y devolver PNG =====================
  private async loadAssetImageFlattenAlphaToPng(url: string): Promise<string> {
    const absUrl = new URL(url, document.baseURI).href;
    try {
      const resp = await fetch(absUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} al cargar ${absUrl}`);
      const blob = await resp.blob();

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => reject(new Error('No se pudo cargar la imagen del logo'));
        i.src = URL.createObjectURL(blob);
      });

      try { await (img as any).decode?.(); } catch {}

      const w = img.width || 300;
      const h = img.height || 150;

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;

      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No se pudo crear contexto 2D del canvas');

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);

      const dataUrl = canvas.toDataURL('image/png');
      URL.revokeObjectURL(img.src);

      if (!dataUrl || dataUrl.length < 64) throw new Error('DataURL del logo inválido o vacío');
      return dataUrl;
    } catch (err) {
      const alt = url.startsWith('/') ? url.slice(1) : `/${url}`;
      console.warn(`Fallo cargando logo con ${absUrl}. Intento alterno: ${alt}`, err);
      const altAbs = new URL(alt, document.baseURI).href;
      const resp2 = await fetch(altAbs);
      if (!resp2.ok) throw new Error(`HTTP ${resp2.status} al cargar alterno ${altAbs}`);
      const blob2 = await resp2.blob();

      const img2 = await new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () => reject(new Error('No se pudo cargar la imagen (alterno)'));
        i.src = URL.createObjectURL(blob2);
      });

      try { await (img2 as any).decode?.(); } catch {}

      const w2 = img2.width || 300;
      const h2 = img2.height || 150;

      const canvas2 = document.createElement('canvas');
      canvas2.width = w2;
      canvas2.height = h2;
      const ctx2 = canvas2.getContext('2d');
      if (!ctx2) throw new Error('No se pudo crear contexto 2D del canvas (alterno)');

      ctx2.fillStyle = '#FFFFFF';
      ctx2.fillRect(0, 0, w2, h2);
      ctx2.drawImage(img2, 0, 0, w2, h2);

      const dataUrl2 = canvas2.toDataURL('image/png');
      URL.revokeObjectURL(img2.src);

      if (!dataUrl2 || dataUrl2.length < 64) throw new Error('DataURL (alterno) del logo inválido o vacío');
      return dataUrl2;
    }
  }

  // ===================== PDF (rango + exportado (solo fecha) en encabezado) =====================
  async exportPdf() {
    try {
      const rowsToExport = this.filteredRows ?? [];
      if (!rowsToExport.length) {
        await Swal.fire({
          icon: 'info',
          title: 'Sin datos para exportar',
          text: 'No hay registros en el rango/criterios seleccionados.',
        });
        return;
      }

      try {
        this.logoDataUrl = await this.loadAssetImageFlattenAlphaToPng('/assets/img/logotipo.webp');
        console.log('Logo cargado (dataUrl len):', this.logoDataUrl?.length);
      } catch (e) {
        console.warn('No se pudo cargar/aplanar el logo para el PDF:', e);
        this.logoDataUrl = undefined;
      }

      // @ts-ignore
      const jsPDFModule: any = await import('jspdf');
      const jsPDF = jsPDFModule.jsPDF || jsPDFModule.default || jsPDFModule;
      // @ts-ignore
      const autoTableModule: any = await import('jspdf-autotable');
      const autoTable = autoTableModule.default || autoTableModule;

      const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4',
      });

      // ===== Rango visible (tomar del input o de los límites filtrados si falta alguno) =====
      const fmt = (s: string) => s ? this.formatDateStrLocalToEsCO(s) : '—';

      const hasDesde = this.isCompleteDateStr(this.fechaDesde);
      const hasHasta = this.isCompleteDateStr(this.fechaHasta);

      let desdeStr = hasDesde ? fmt(this.fechaDesde) : '';
      let hastaStr = hasHasta ? fmt(this.fechaHasta) : '';

      if (!hasDesde || !hasHasta) {
        const bounds = this.getFilteredDateBounds(this.filteredRows);
        if (!hasDesde && bounds.min) desdeStr = this.formatIsoDateOnlyToEsCO(bounds.min);
        if (!hasHasta && bounds.max) hastaStr = this.formatIsoDateOnlyToEsCO(bounds.max);
      }

      const rangoStr = (desdeStr || hastaStr)
        ? `Rango de fecha: ${desdeStr || '—'} a ${hastaStr || '—'}`
        : '';

      const exportadoStr = `Exportado el: ${this.formatTodayEsCO()}`;

      // Encabezado primera página
      doc.setFontSize(this.PDF_TITLE_FONT_SIZE);
      if (this.logoDataUrl) {
        try {
          doc.setFillColor(255, 255, 255);
          doc.rect(14, 8, 30, 15, 'F');
          doc.addImage(this.logoDataUrl, 'PNG', 14, 8, 30, 15);

          doc.text('Información de Inyectoras', 50, 18);
          if (rangoStr) { doc.setFontSize(this.PDF_RANGE_FONT_SIZE); doc.text(rangoStr, 140, 18); }
          doc.setFontSize(this.PDF_RANGE_FONT_SIZE);
          doc.text(exportadoStr, 140, 24);
        } catch (e) {
          console.warn('addImage falló, pinto sin logo. Error:', e);
          doc.text('Información de Inyectoras', 14, 20);
          if (rangoStr) { doc.setFontSize(this.PDF_RANGE_FONT_SIZE); doc.text(rangoStr, 100, 20); }
          doc.setFontSize(this.PDF_RANGE_FONT_SIZE);
          doc.text(exportadoStr, 100, 26);
        }
      } else {
        doc.text('Información de Inyectoras', 14, 20);
        if (rangoStr) { doc.setFontSize(this.PDF_RANGE_FONT_SIZE); doc.text(rangoStr, 100, 20); }
        doc.setFontSize(this.PDF_RANGE_FONT_SIZE);
        doc.text(exportadoStr, 100, 26);
      }

      const columnStyles: Record<string, { cellWidth: number }> = {
        fecha: { cellWidth: 20 },
        hora: { cellWidth: 14 },
        csalmtqinyeccion: { cellWidth: 12 },
        csalmretorno: { cellWidth: 12 },
        cenfriadordeplacas: { cellWidth: 12 },
        cinicialsinmarinar: { cellWidth: 12 },
        pesoinicial: { cellWidth: 12 },
        ctemperaturademarinado: { cellWidth: 12 },
        pesofinal: { cellWidth: 12 },
        avance: { cellWidth: 12 },
        presion: { cellWidth: 12 },
        porcentajeinyeccion: { cellWidth: 12 },
        ctanquepulmon: { cellWidth: 12 },
        equipo: { cellWidth: 28 },
        observaciones: { cellWidth: 60 },
        encargado: { cellWidth: 32 },
      };

      const columns = this.headersOrdenados.map((h) => ({
        header: this.headersAlias[h]?.toUpperCase() ?? h.toUpperCase(),
        dataKey: h,
      }));

      const body = rowsToExport.map((r) => {
        const obj: any = {};
        this.headersOrdenados.forEach((h) => {
          let value = r[h] != null ? r[h] : '';
          if (h === 'encargado') value = r['encargado']?.nombre ?? '';
          if (h === 'fecha' && value) value = this.formatIsoDateOnlyToEsCO(value);
          if (h === 'hora' && value) value = String(value).slice(0, 5);
          if (h === 'pesoinicial' && value !== '') value = this.formatPeso(value);
          if (h === 'pesofinal' && value !== '') value = this.formatPeso(value);
          if (h === 'porcentajeinyeccion') value = this.calcularPorcentajeInyeccion(r);
          obj[h] = value;
        });
        return obj;
      });

      autoTable(doc, {
        columns,
        body,
        startY: 28,
        theme: 'grid',
        tableWidth: 'wrap',
        styles: { fontSize: this.PDF_TABLE_FONT_SIZE, cellPadding: 2, valign: 'middle' },
        headStyles: {
          fillColor: [243, 244, 246],
          textColor: 0,
          fontSize: this.PDF_TABLE_HEAD_FONT_SIZE,
          cellPadding: 1,
          fontStyle: 'bold',
          halign: 'center',
          overflow: 'linebreak',
          minCellHeight: 10,
        },
        columnStyles,
        margin: { top: 24, left: 12, right: 12 },

        didDrawPage: (data: any) => {
          const { doc } = data as any;
          const titleY = 18;
          doc.setFontSize(this.PDF_TITLE_FONT_SIZE);

          if (this.logoDataUrl) {
            try {
              doc.setFillColor(255, 255, 255);
              doc.rect(14, 8, 30, 15, 'F');
              doc.addImage(this.logoDataUrl, 'PNG', 14, 8, 30, 15);

              doc.text('Información de Inyectoras', 50, titleY);
              if (rangoStr) { doc.setFontSize(this.PDF_RANGE_FONT_SIZE); doc.text(rangoStr, 140, titleY); }
              doc.setFontSize(this.PDF_RANGE_FONT_SIZE);
              doc.text(exportadoStr, 140, titleY + 6);
            } catch (e) {
              console.warn('addImage (didDrawPage) falló, pinto sin logo. Error:', e);
              doc.text('Información de Inyectoras', 14, titleY + 2);
              if (rangoStr) { doc.setFontSize(this.PDF_RANGE_FONT_SIZE); doc.text(rangoStr, 100, titleY + 2); }
              doc.setFontSize(this.PDF_RANGE_FONT_SIZE);
              doc.text(exportadoStr, 100, titleY + 8);
            }
          } else {
            doc.text('Información de Inyectoras', 14, titleY + 2);
            if (rangoStr) { doc.setFontSize(this.PDF_RANGE_FONT_SIZE); doc.text(rangoStr, 100, titleY + 2); }
            doc.setFontSize(this.PDF_RANGE_FONT_SIZE);
            doc.text(exportadoStr, 100, titleY + 8);
          }
        },
      });

      const blob = doc.output('blob');
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      console.warn('Fallback HTML activado', err);
      this.openHtmlFallbackFiltered();
    }
  }

  // ===================== EXCEL (rango + exportado (solo fecha)) =====================
  async exportExcel() {
    try {
      const rowsToExport = this.filteredRows ?? [];
      if (!rowsToExport.length) {
        await Swal.fire({
          icon: 'info',
          title: 'Sin datos para exportar',
          text: 'No hay registros en el rango/criterios seleccionados.',
        });
        return;
      }

      const headers = this.headersOrdenados;
      const headersVisible = headers.map(h => this.headersAlias[h] || h.toUpperCase());
      const values = rowsToExport.map(r => {
        return headers.map(h => {
          let v = r[h] ?? '';
          if (h === 'encargado') v = r['encargado']?.nombre ?? '';
          if (h === 'fecha' && v) v = this.formatIsoDateOnlyToEsCO(v);
          if (h === 'hora' && v) v = String(v).slice(0, 5);
          if (h === 'pesoinicial' && v !== '') v = this.formatPeso(v);
          if (h === 'pesofinal' && v !== '') v = this.formatPeso(v);
          if (h === 'porcentajeinyeccion') {
            // Calcular el porcentaje para Excel (sin formato, solo el número)
            const pi = Number(r?.['pesoinicial']);
            const pf = Number(r?.['pesofinal']);
            if (pi && pf && pi !== 0) {
              v = ((pf - pi) / pi) * 100;
            } else {
              v = '';
            }
          }
          return v;
        });
      });

      // ===== Rango visible (tomar del input o de los límites filtrados si falta alguno) =====
      const fmt = (s: string) => s ? this.formatDateStrLocalToEsCO(s) : '—';

      const hasDesde = this.isCompleteDateStr(this.fechaDesde);
      const hasHasta = this.isCompleteDateStr(this.fechaHasta);

      let desdeStr = hasDesde ? fmt(this.fechaDesde) : '';
      let hastaStr = hasHasta ? fmt(this.fechaHasta) : '';

      if (!hasDesde || !hasHasta) {
        const bounds = this.getFilteredDateBounds(this.filteredRows);
        if (!hasDesde && bounds.min) desdeStr = this.formatIsoDateOnlyToEsCO(bounds.min);
        if (!hasHasta && bounds.max) hastaStr = this.formatIsoDateOnlyToEsCO(bounds.max);
      }

      const rangoStr = (desdeStr || hastaStr)
        ? `Rango de fecha: ${desdeStr || '—'} a ${hastaStr || '—'}`
        : '';

      const exportadoStr = `Exportado el: ${this.formatTodayEsCO()}`;

      // @ts-ignore
      const xlsxModule: any = await import('xlsx');
      const aoa: any[][] = [];
      aoa.push(['Información de Inyectoras']);
      if (rangoStr) aoa.push([rangoStr]);
      aoa.push([exportadoStr]);
      aoa.push([]);
      aoa.push(headersVisible);
      values.forEach(row => aoa.push(row));

      const ws = xlsxModule.utils.aoa_to_sheet(aoa);

      const excelColWidths: Record<string, number> = {
        fecha: 12,
        hora: 8,
        csalmtqinyeccion: 12,
        csalmretorno: 12,
        cenfriadordeplacas: 12,
        cinicialsinmarinar: 12,
        pesoinicial: 12,
        ctemperaturademarinado: 12,
        pesofinal: 12,
        avance: 10,
        presion: 10,
        porcentajeinyeccion: 10,
        ctanquepulmon: 12,
        equipo: 20,
        observaciones: 40,
        encargado: 20,
      };
      ws['!cols'] = headers.map(h => ({ wch: excelColWidths[h] ?? 12 }));

      const rawSheetName = 'Inyectoras' + (this.fechaDesde || this.fechaHasta ? `_${this.fechaDesde || '—'}_a_${this.fechaHasta || '—'}` : '');
      const sheetName = this.sanitizeSheetName(rawSheetName);
      const wb = { Sheets: { [sheetName]: ws }, SheetNames: [sheetName] };
      const wbout = xlsxModule.write(wb, { bookType: 'xlsx', type: 'array' });

      let suggestedName = 'inyectoras.xlsx';
      if (this.fechaDesde || this.fechaHasta) {
        suggestedName = `inyectoras_${this.fechaDesde || '—'}_a_${this.fechaHasta || '—'}.xlsx`;
      }

      const blob = new Blob([wbout], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });

      // Descarga
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = suggestedName;
      document.body.appendChild(a);

      // ---- INICIO: ALERTA AL DISPARAR LA DESCARGA ----
      a.click();
      a.remove();

      // Mostramos el aviso una vez que la descarga fue iniciada correctamente
      await Swal.fire({
        icon: 'success',
        title: 'Excel descargado',
        text: `Se inició la descarga`,
        confirmButtonText: 'OK',
        timer: 2500,
      });
      // ---- FIN: ALERTA AL DISPARAR LA DESCARGA ----

      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      console.error('Error exportando a Excel/CSV', err);
      await Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo exportar el archivo.',
      });
    }
  }

  // Excel sheet name sanitizer (sin caracteres inválidos y <=31 chars)
  private sanitizeSheetName(n: string): string {
    let s = n.replace(/[\\/?*[\]:]/g, '-');
    if (s.length > 31) s = s.slice(0, 31);
    s = s.trim();
    if (!s) s = 'Hoja';
    return s;
  }

  // ===================== Fallback HTML (rango + exportado) =====================
  private openHtmlFallbackFiltered() {
    const rows = [...(this.filteredRows ?? [])];

    // ===== Rango visible (tomar del input o de los límites filtrados si falta alguno) =====
    const fmt = (s: string) => s ? this.formatDateStrLocalToEsCO(s) : '—';

    const hasDesde = this.isCompleteDateStr(this.fechaDesde);
    const hasHasta = this.isCompleteDateStr(this.fechaHasta);

    let desdeStr = hasDesde ? fmt(this.fechaDesde) : '';
    let hastaStr = hasHasta ? fmt(this.fechaHasta) : '';

    if (!hasDesde || !hasHasta) {
      const bounds = this.getFilteredDateBounds(rows);
      if (!hasDesde && bounds.min) desdeStr = this.formatIsoDateOnlyToEsCO(bounds.min);
      if (!hasHasta && bounds.max) hastaStr = this.formatIsoDateOnlyToEsCO(bounds.max);
    }

    const rangoStr = (desdeStr || hastaStr)
      ? `Rango de fecha ${desdeStr || '—'} a ${hastaStr || '—'}`
      : '';

    const exportadoStr = `Exportado el: ${this.formatTodayEsCO()}`;

    const formatFecha = (f: string) => this.formatIsoDateOnlyToEsCO(f);

    let html = `
      <html>
      <head>
        <meta charset="utf-8">
        <style>
          body { font-family: Arial; padding: 20px; }
          table { border-collapse: collapse; width: 100%; }
          th, td {
            border: 1px solid #ccc;
            padding: 8px;
            font-size: 12px;
            text-align: left;
            word-wrap: break-word;
          }
          th { background: #f3f4f6; }
          th, td {
            width: 150px;
            max-width: 150px;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          p.range { font-size: 12px; margin: 4px 0 2px; }
          p.exported { font-size: 12px; margin: 0 0 8px; color: #555; }
        </style>
      </head>
      <body>
      <h2>Información de Inyectoras</h2>
      ${rangoStr ? `<p class="range">${rangoStr}</p>` : ''}
      <p class="exported">${exportadoStr}</p>
    `;

    if (!rows.length) {
      html += '<p>No hay datos para exportar.</p>';
    } else {
      const headers = this.headersOrdenados;
      html += `
        <table>
          <thead>
            <tr>${headers.map((h) => `<th>${this.headersAlias[h] || h.toUpperCase()}</th>`).join('')}</tr>
          </thead>
          <tbody>
      `;

      rows.forEach((r) => {
        html += `
          <tr>
            ${headers.map((h) => {
              let v = r[h] ?? '';
              if (h === 'encargado') v = r['encargado']?.nombre ?? '';
              if (h === 'fecha' && v) v = formatFecha(v);
              if (h === 'hora' && v) v = String(v).slice(0, 5);
              if (h === 'pesoinicial' && v !== '') v = this.formatPeso(v);
              if (h === 'pesofinal' && v !== '') v = this.formatPeso(v);
              if (h === 'porcentajeinyeccion') v = this.calcularPorcentajeInyeccion(r);
              return `<td>${v}</td>`;
            }).join('')}
          </tr>
        `;
      });

      html += '</tbody></table>';
    }

    html += '</body></html>';

    const w = window.open('', '_blank');
    if (w) {
      w.document.write(html);
      w.document.close();
    }
  }
}
