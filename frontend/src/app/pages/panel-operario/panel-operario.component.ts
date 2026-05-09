import { Component, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { InyectorasService, InyectoraData } from '../../services/inyectoras/inyectoras.service';
import { DefectosCanalesService } from '../../services/defectos/defectos-canales.service';
import { HidratacionService } from '../../services/hidratacion/hidratacion.service';
import { RetencionDespresadoService } from '../../services/retencion-despresado/retencion-despresado.service';
import { RetencionEnteroService } from '../../services/retencion-entero/retencion-entero.service';
import { AuthService } from '../../services/auth/auth.service';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-panel-operario',
  imports: [CommonModule, FormsModule],
  templateUrl: './panel-operario.component.html',
  styleUrl: './panel-operario.component.css'
})
export class PanelOperarioComponent implements OnInit, OnDestroy {
    /**
     * Devuelve estilos de advertencia si el tiempo es mayor o igual a 1:30:00
     */
    obtenerEstiloAdvertencia(tiempo?: string): { [key: string]: string } {
      if (!tiempo) return {};
      const partes = tiempo.split(':');
      if (partes.length < 3) return {};
      const totalSegundos = Number(partes[0]) * 3600 + Number(partes[1]) * 60 + Number(partes[2]);
      if (totalSegundos >= 5400) {
        return {
          'background-color': '#fef08a',
          'color': '#854d0e',
          'font-weight': 'bold'
        };
      }
      return {};
    }
  private clockInterval: ReturnType<typeof setInterval> | null = null;
        // Modal visual para Peso Final
        isPesoFinalModalOpen: boolean = false;
        pesoFinalModalValue: number | null = null;
        detalleSeleccionado: any = null;


        abrirModalPesoFinal(detalle: any): void {
          this.detalleSeleccionado = detalle;
          this.pesoFinalModalValue = null;
          this.isPesoFinalModalOpen = true;
        }

        guardarPesoFinal(): void {
          if (!this.detalleSeleccionado || this.pesoFinalModalValue == null || !this.hidratacion_registroHoy?._id) {
            Swal.fire({ icon: 'warning', title: 'Datos incompletos', text: 'Debe ingresar un peso final válido.' });
            return;
          }
          const encargado_salida = this.authService.getUserId();
          if (!encargado_salida) {
            Swal.fire({ icon: 'error', title: 'Usuario no identificado', text: 'No se pudo obtener el usuario encargado.' });
            return;
          }
          // Validar y mapear correctamente los campos requeridos
          const peso_inicial = this.detalleSeleccionado.peso_inicial ? parseFloat(this.detalleSeleccionado.peso_inicial) : null;
          const hora_entrada = this.detalleSeleccionado.hora_entrada || null;
          if (peso_inicial == null || !hora_entrada) {
            Swal.fire({ icon: 'warning', title: 'Datos faltantes', text: 'No se encontró peso inicial u hora de entrada en el registro.' });
            return;
          }
          const payload = {
            idHidratacion: this.hidratacion_registroHoy._id,
            numero_entrada: this.detalleSeleccionado.orden,
            peso_final: this.pesoFinalModalValue,
            encargado_salida,
            peso_inicial,
            hora_entrada
          };
          this.hidratacionService.finalizarDetalleHidratacion(payload).subscribe({
            next: (resp) => {
              // Actualizar la tabla localmente solo el detalle modificado
              const idx = this.detallesFicho.findIndex(d => d.orden === this.detalleSeleccionado.orden);
              if (idx !== -1 && resp?.data) {
                this.detallesFicho[idx] = {
                  ...this.detallesFicho[idx],
                  peso_final: resp.data.peso_final?.toString() || '',
                  hora_salida: resp.data.hora_salida || '',
                  tiempo_escurrido: resp.data.diferencia_hora_entrada_salida || ''
                };
              }
              this.cerrarModalPesoFinal();
              Swal.fire({ icon: 'success', title: 'Guardado', text: 'Peso final guardado correctamente.' });
            },
            error: (err) => {
              Swal.fire({ icon: 'error', title: 'Error', text: err.error?.message || 'No se pudo guardar el peso final.' });
            }
          });
        }

        cerrarModalPesoFinal(): void {
          this.isPesoFinalModalOpen = false;
          this.pesoFinalModalValue = null;
          this.detalleSeleccionado = null;
        }
      // Calcula el porcentaje de inyección automáticamente
      onPesoChange() {
        const pi = this.formData.pesoinicial;
        const pf = this.formData.pesofinal;
        if (pi !== null && pf !== null && pi !== 0) {
          this.formData.porcentajeinyeccion = Number((((pf - pi) / pi) * 100).toFixed(2));
        } else {
          this.formData.porcentajeinyeccion = null;
        }
      }
    // Dropdown enfriamiento
    isEnfriamientoOpen = false;
    enfriamientoLocked: boolean = true;
  private readonly GRANJA_STORAGE_KEY = 'panelOperarioGranja';
  private readonly SESSION_DURATION_MS = 12 * 60 * 60 * 1000;
  private readonly CANAL_MAX = 30;

  isModalOpen = false;
  showAnimation = false;
  
  // Datos del usuario
  nombreOperario: string = 'Operario';
  currentTime: Date = new Date();
  
  // Estado visual de estrellas (solo visual)
  estrellas: { [key: string]: boolean } = {
    'Inventarios': false,
    'Laboratorio': false,
    'Logística': false,
    'Calidad': false,
    'Mermas': false,
    'Conejo': false,
  };
  
  // Modal defectos-canales
  isDefectosModalOpen = false;
  showDefectosAnimation = false;
  
  // Granjas
  isGranjaDropdownOpen = false;
  selectedGranja = 'Selecciona una granja';
  selectedGranjaId: number | null = null; // Agregar ID de granja seleccionada
  filtroGranja = '';
  granjas: Array<{id: number, text: string}> = []; // Cambiar a objetos con id y text
  granjaLocked = false;
  granjaExpiresAt: number | null = null;
  granjaAnterior = 'Selecciona una granja'; // Para rastrear cambios del ID 
  granjaIdAnterior: number | null = null;

  // Máquinas para modal Despresado
  despresado_isEquipoOpen = false;
  despresado_selectedEquipo = 'Selecciona un equipo';
  despresado_equipos = ['Belan', 'Henneken', 'Imax'];

  // Variables del formulario Despresado
  despresado_retencion: number | null = null;
  despresado_plaquetero: number | null = null;
  despresado_tanque: number | null = null;
  despresado_pulmon: number | null = null;
  despresado_avance: number | null = null;
  despresado_presion: number | null = null;
  despresado_velocidad_linea_hz: number | null = null;
  despresado_ganchos_por_minuto: number | null = null;
  despresado_minutos_por_vuelta: number | null = null;
  despresado_salmuera_de: string = '';
  despresado_selectedSalmuera = 'Selecciona una salmuera';
  despresado_selectedSalmueraId: string | null = null;
  despresado_isSalmueraDropdownOpen = false;
  despresado_salmueras: Array<{_id: string, descripcion: string}> = [];
  despresado_temperatura_salmuera_recirculada: number | null = null;
  
  // Registro del día de Despresado
  despresado_registroHoy: any = null;

  // Variables para agregar muestra de Despresado
  despresado_mostrarFormularioMuestra = false;
  despresado_muestra_numero: number = 1;
  despresado_muestra_producto = 'Selecciona un producto';
  despresado_muestra_productos = ['PECHUGA', 'MUSLO', 'C/MUSLO', 'ALA', 'PERNIL'];
  despresado_muestra_isProductoDropdownOpen = false;
  despresado_muestra_temperatura_antes_inyeccion: number | null = null;
  despresado_muestra_peso_sin_marinar: number | null = null;
  despresado_muestra_peso_marinado: number | null = null;
  despresado_muestra_temperatura_marinado: number | null = null;
  despresado_muestra_peso_congelado: number | null = null;
  despresado_muestra_peso_salida_trolley: number | null = null;
  despresado_muestra_temperatura_salida_trolley: number | null = null;

  // Máquinas para modal Entero
  entero_isEquipoOpen = false;
  entero_selectedEquipo = 'Selecciona un equipo';
  entero_equipos = ['Belan', 'Henneken', 'Imax'];

  // Variables del formulario Entero
  entero_retencion: number | null = null;
  entero_plaquetero: number | null = null;
  entero_tanque: number | null = null;
  entero_pulmon: number | null = null;
  entero_avance: number | null = null;
  entero_presion: number | null = null;
  entero_velocidad_linea_hz: number | null = null;
  entero_ganchos_por_minuto: number | null = null;
  entero_minutos_por_vuelta: number | null = null;
  entero_selectedSalmuera = 'Selecciona una salmuera';
  entero_selectedSalmueraId: string | null = null;
  entero_isSalmueraDropdownOpen = false;
  entero_salmueras: Array<{ _id: string; descripcion: string }> = [];
  entero_temperatura_salmuera_recilculada: number | null = null;

  // Registro del día de Entero
  entero_registroHoy: any = null;

  // Variables para agregar muestra de Entero
  entero_mostrarFormularioMuestra = false;
  entero_muestra_numero: number = 1;
  entero_muestra_tem_salida_chiller: number | null = null;
  entero_muestra_peso_inicial_salida_chiller: number | null = null;
  entero_muestra_peso_despues_escurrido: number | null = null;
  entero_muestra_peso_producto_marinado: number | null = null;
  entero_muestra_temperatura_producto_marinado: number | null = null;
  entero_muestra_peso_producto_congelado: number | null = null;

  isDefectosDropdownOpen = false;
  selectedDefecto = 'Selecciona un defecto';
  defectos = ['Sin defectos', 'Defecto de granja', 'Defecto de proceso'];
  
  // Defectos de Granja (desde API)
  isDefectoGranjaDropdownOpen = false;
  selectedDefectoGranja: any = null; // Ahora guarda objeto completo {_id, descripcion}
  defectosGranja: Array<{_id: string, descripcion: string}> = [];

  // Defectos de Proceso (desde API)
  isDefectoProcesoDropdownOpen = false;
  selectedDefectoProceso: any = null; // Ahora guarda objeto completo {_id, descripcion}
  defectosProceso: Array<{_id: string, descripcion: string}> = [];
  
  // Canal
  numeroCanal: number | null = null;
  canalCounter = 0;
  canalLimitReached = false;
  
  @ViewChild('canalSection') canalSection?: ElementRef;
  
  // Dropdown
  isEquipoOpen = false;
  selectedEquipo = 'Selecciona un equipo';
  equipos = ['Belan', 'Henneken', 'Imax'];

  // Datos del formulario
  formData = {
    csalmtqinyeccion: null as number | null,
    csalmretorno: null as number | null,
    cenfriadordeplacas: null as number | null,
    cinicialsinmarinar: null as number | null,
    pesoinicial: null as number | null,
    ctemperaturademarinado: null as number | null,
    pesofinal: null as number | null,
    avance: null as number | null,
    presion: null as number | null,
    porcentajeinyeccion: null as number | null,
    ctanquepulmon: null as number | null,
    tipo: 'Congelado',
    observaciones: ''
  };
  toggleEnfriamiento() {
    if (!this.enfriamientoLocked) {
      this.isEnfriamientoOpen = !this.isEnfriamientoOpen;
    }
  }

  selectEnfriamiento(valor: string) {
    this.formData.tipo = valor;
    this.isEnfriamientoOpen = false;
    this.enfriamientoLocked = true;
  }

  unlockEnfriamiento() {
    this.enfriamientoLocked = false;
    setTimeout(() => {
      this.isEnfriamientoOpen = true;
    }, 100);
  }

  // Toggle visual de estrella
  toggleEstrella(modulo: string): void {
    this.estrellas[modulo] = !this.estrellas[modulo];
  }

  guardando = false;

  constructor(
    private inyectorasService: InyectorasService,
    private authService: AuthService,
    private defectosService: DefectosCanalesService,
    private hidratacionService: HidratacionService,
    private retencionDespresadoService: RetencionDespresadoService,
    private retencionEnteroService: RetencionEnteroService
  ) {}

  get granjasFiltradas(): Array<{id: number, text: string}> {
    if (!this.filtroGranja.trim()) {
      return this.granjas;
    }
    const filtro = this.filtroGranja.toLowerCase();
    return this.granjas.filter(granja => 
      granja.text.toLowerCase().includes(filtro)
    );
  }

  ngOnInit(): void {
    this.restoreGranjaFromStorage();
    // Obtener nombre del usuario desde localStorage
    const usuarioString = localStorage.getItem('usuario');
    if (usuarioString) {
      try {
        const usuario = JSON.parse(usuarioString);
        this.nombreOperario = usuario.nombre || 'Operario';
      } catch (error) {
        console.error('Error al parsear usuario desde localStorage', error);
        this.nombreOperario = 'Operario';
      }
    }
    this.onConsultarGranjas();
    // Cargar catálogos de defectos desde API
    this.defectosService.onConsultarDefectosGranja().subscribe({
      next: (lista) => {
        this.defectosGranja = lista;
      },
      error: (err) => console.error('Error consultando defectos de granja', err)
    });
    this.defectosService.onConsultarDefectosProceso().subscribe({
      next: (lista) => {
        this.defectosProceso = lista;
      },
      error: (err) => console.error('Error consultando defectos de proceso', err)
    });

    
    // Actualizar reloj cada segundo
    this.clockInterval = setInterval(() => {
      this.currentTime = new Date();
    }, 1000);

    this.syncCanalFromDB();
  }

  ngOnDestroy(): void {
    if (this.clockInterval) {
      clearInterval(this.clockInterval);
      this.clockInterval = null;
    }
  }

  openModal(): void {
    this.isModalOpen = true;
    setTimeout(() => {
      this.showAnimation = true;
    }, 10);
  }

  closeModal(): void {
    this.showAnimation = false;
    setTimeout(() => {
      this.isModalOpen = false;
    }, 500);
  }

  openDefectosModal(): void {
    this.showDefectosAnimation = false;
    this.isDefectosModalOpen = true;
    setTimeout(() => {
      this.showDefectosAnimation = true;
    }, 10);
    // Sincronizar canal y granja desde la base de datos
    this.syncCanalAndGranjaFromDB();
  }

  closeDefectosModal(): void {
    this.showDefectosAnimation = false;
    setTimeout(() => {
      this.isDefectosModalOpen = false;
    }, 500);
  }

  // Modal Control de Hidratación
  isHidratacionModalOpen = false;
  showHidratacionAnimation = false;

  // Variables independientes para HIDRATACIÓN (NO mezclarse con defectos-canales)
  hidratacion_selectedGranja = 'Selecciona una granja';
  hidratacion_selectedGranjaId: number | null = null;
  hidratacion_isGranjaDropdownOpen = false;
  hidratacion_filtroGranja = '';
  hidratacion_sexo: string = ''; // 'Macho' o 'Hembra'
  hidratacion_edad: number | null = null;
  hidratacion_viaje: number | null = null;
  hidratacion_granjas: Array<{id: number, text: string}> = [];
  
  // (Eliminado bloqueo de granja para hidratación)
  
  // Validación de una entrada por día
  hidratacion_registroHoy: any = null;
  hidratacion_validating = false;
  hidratacion_loadingRegistros = false;

  // Detalle de Ficho
  mostrarDetalleFicho = false;
  numeroFicho: string = '';
  pesoInicial: number | null = null;
  guardandoDetalleFicho = false;
  detallesFicho: Array<{
    orden: number;
    numero_ficho: string;
    peso_inicial: string;
    peso_final?: string;
    hora_entrada?: string;
    hora_salida?: string;
    tiempo_escurrido?: string;
  }> = [];

  mostrarCardDetalleFicho() {
    this.mostrarDetalleFicho = true;
  }

  openHidratacionModal(): void {
    this.isHidratacionModalOpen = true;
    this.hidratacion_validating = true;
    this.hidratacion_loadingRegistros = true;
    setTimeout(() => {
      this.showHidratacionAnimation = true;
    }, 10);
    // Validar si ya existe registro de hidratación para hoy
    this.hidratacionService.validarHidratacionDia().subscribe({
      next: (resp) => {
        if (resp.body) {
          this.hidratacion_registroHoy = resp.body;
          // Cargar detalles de ficho si existen
          if (resp.body.detalle_hidratacion && Array.isArray(resp.body.detalle_hidratacion)) {
            this.detallesFicho = resp.body.detalle_hidratacion.map((d: any, idx: number) => ({
              orden: idx + 1,
              numero_ficho: d.n_ficho || d.numero_ficho,
              peso_inicial: d.peso_inicial?.toString() || '',
              peso_final: d.peso_final?.toString() || '',
              hora_entrada: d.hora_entrada || '',
              hora_salida: d.hora_salida || '',
              tiempo_escurrido: d.diferencia_hora_entrada_salida || ''
            }));
          } else {
            this.detallesFicho = [];
          }
        } else {
          this.hidratacion_registroHoy = null;
          this.detallesFicho = [];
        }
        this.hidratacion_validating = false;
        this.hidratacion_loadingRegistros = false;
      },
      error: (error) => {
        console.error('❌ [VALIDAR HIDRATACIÓN] Error:', error.error?.message || error.message);
        this.hidratacion_validating = false;
        this.hidratacion_loadingRegistros = false;
        Swal.fire({
          icon: 'error',
          title: 'Error al validar',
          text: error.error?.message || 'No se pudo validar el registro de hoy',
          confirmButtonText: 'Entendido'
        });
        // Para seguridad, asumir que NO hay registro en caso de error
        this.hidratacion_registroHoy = null;
        this.detallesFicho = [];
      }
    });
    
    // Cargar granjas para hidratación si no están cargadas
    if (this.hidratacion_granjas.length === 0) {
      this.hidratacionService.onConsultarGranjas().subscribe({
        next: (resp) => {
          const lista = Array.isArray((resp as any)?.body) ? (resp as any).body : (Array.isArray(resp) ? resp : []);
          if (lista.length > 0) {
            this.hidratacion_granjas = lista
              .map((g: any) => ({
                id: g?.id,
                text: g?.text ?? g?.nombre ?? g?.name ?? ''
              }))
              .filter((g: any) => {
                const text = g.text.toLowerCase().trim();
                // Excluir "Todas las granjas" y registros sin texto
                return text.length > 0 && text !== 'todas las granjas';
              });
          }
        },
        error: (error) => console.error('Error al consultar granjas para hidratación', error?.message || error)
      });
    }
  }

  closeHidratacionModal(): void {
    this.showHidratacionAnimation = false;
    setTimeout(() => {
      this.isHidratacionModalOpen = false;
      // Limpiar datos del formulario de hidratación
      this.limpiarFormularioHidratacion();
    }, 500);
  }

  toggleDefectoDropdown(): void {
    this.isDefectosDropdownOpen = !this.isDefectosDropdownOpen;
  }

  selectDefecto(defecto: string): void {
    this.selectedDefecto = defecto;
    this.isDefectosDropdownOpen = false;
    // Resetear selecciones según el tipo
    if (defecto !== 'Defecto de granja') {
      this.selectedDefectoGranja = null;
    }
    if (defecto !== 'Defecto de proceso') {
      this.selectedDefectoProceso = null;
    }
    // Sincronizar canal desde la base de datos
    this.syncCanalFromDB();
  }

  toggleGranjaDropdown(): void {
    if (this.granjaLocked && this.isGranjaSessionActive()) {
      Swal.fire({ icon: 'info', title: 'Granja fija', text: 'La granja permanecerá bloqueada durante 12 horas desde la selección.' });
      return;
    }
    this.isGranjaDropdownOpen = !this.isGranjaDropdownOpen;
    if (!this.isGranjaDropdownOpen) {
      this.filtroGranja = '';
    }
  }

  openGranjaDropdown(): void {
    if (this.granjaLocked && this.isGranjaSessionActive()) {
      return;
    }
    this.isGranjaDropdownOpen = true;
  }

  selectGranja(granja: {id: number, text: string}): void {
    if (this.granjaLocked && this.isGranjaSessionActive()) {
      Swal.fire({ icon: 'info', title: 'Granja fija', text: 'No es posible cambiar la granja hasta que pasen 12 horas.' });
      this.isGranjaDropdownOpen = false;
      return;
    }

    // Solo actualizar localmente, sin llamar al servidor
    this.selectedGranja = granja.text;
    this.selectedGranjaId = granja.id;
    this.filtroGranja = '';
    this.isGranjaDropdownOpen = false;
  }

  overrideGranjaLock(): void {
    if (this.canalLimitReached) {
      Swal.fire({ icon: 'info', title: 'Límite alcanzado', text: 'No se puede cambiar la granja porque ya se alcanzó el máximo de registros.' });
      return;
    }
    Swal.fire({
      icon: 'question',
      title: 'Cambiar granja predeterminada',
      text: '¿Deseas continuar?',
      showCancelButton: true,
      confirmButtonText: 'Sí, cambiar',
      cancelButtonText: 'Cancelar'
    }).then(result => {
      if (!result.isConfirmed) {
        return;
      }
      this.granjaLocked = false;
      this.granjaExpiresAt = null;
      this.selectedGranja = 'Selecciona una granja';
      this.selectedGranjaId = null;
      this.filtroGranja = '';
      this.isGranjaDropdownOpen = false;
      localStorage.removeItem(this.GRANJA_STORAGE_KEY);
      // Solo sincronizar canal, sin tocar granja (el usuario acaba de desbloquearla)
      this.syncCanalFromDB();
    });
  }

  toggleDefectoGranjaDropdown(): void {
    this.isDefectoGranjaDropdownOpen = !this.isDefectoGranjaDropdownOpen;
  }

  selectDefectoGranja(defecto: {_id: string, descripcion: string}): void {
    this.selectedDefectoGranja = defecto;
    this.isDefectoGranjaDropdownOpen = false;

    // Desplazar suavemente hacia la sección de canal tras elegir defecto
    setTimeout(() => {
      this.canalSection?.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    }, 80);
  }

  toggleDefectoProcesoDropdown(): void {
    this.isDefectoProcesoDropdownOpen = !this.isDefectoProcesoDropdownOpen;
  }

  selectDefectoProceso(defecto: {_id: string, descripcion: string}): void {
    this.selectedDefectoProceso = defecto;
    this.isDefectoProcesoDropdownOpen = false;
  }

  toggleEquipo(): void {
    this.isEquipoOpen = !this.isEquipoOpen;
  }
  
  selectEquipo(equipo: string): void {
    this.selectedEquipo = equipo;
    this.isEquipoOpen = false;
  }

  guardarDefectosCanales(): void {
    this.updateCanalView();

    if (this.canalLimitReached) {
      Swal.fire({ icon: 'warning', title: 'Límite alcanzado', text: 'Ya se registraron 30 canales en las últimas 12 horas. Espera a que finalice el período para seguir guardando.' });
      return;
    }

    // Validaciones mínimas
    if (this.selectedDefecto === 'Selecciona un defecto') {
      Swal.fire({ icon: 'warning', title: 'Seleccione un tipo de defecto' });
      return;
    }
    if (this.selectedDefecto === 'Defecto de granja' && !this.selectedDefectoGranja) {
      Swal.fire({ icon: 'warning', title: 'Seleccione el defecto de granja' });
      return;
    }
    if (this.selectedDefecto === 'Defecto de proceso' && !this.selectedDefectoProceso) {
      Swal.fire({ icon: 'warning', title: 'Seleccione el defecto de proceso' });
      return;
    }

    const userId = this.authService.getUserId();
    if (!userId) {
      Swal.fire({ icon: 'error', title: 'Sesión inválida', text: 'Inicia sesión nuevamente.' });
      return;
    }

    const ahora = new Date();
    const fecha = ahora.toISOString().split('T')[0];

    let defecto_granja = this.selectedDefecto === 'Defecto de granja';
    let defecto_proceso = this.selectedDefecto === 'Defecto de proceso';

    let defecto_id: string | null = null;
    let defecto_descripcion = '';

    if (this.selectedDefecto === 'Sin defectos') {
      defecto_granja = false;
      defecto_proceso = false;
      defecto_id = null;
      defecto_descripcion = 'Sin defectos';
    } else {
      const defectoSeleccionado = defecto_granja ? this.selectedDefectoGranja : this.selectedDefectoProceso;
      defecto_descripcion = defectoSeleccionado?.descripcion || '';
      defecto_id = defectoSeleccionado?._id || null;
    }

    const total = this.selectedDefecto === 'Sin defectos' ? 'A' : (defecto_granja ? 'B Granja' : 'B Proceso');

    const basePayload = {
      defecto_granja,
      defecto_proceso,
      defecto_descripcion,
      defecto_id,
      granja: this.selectedGranja !== 'Selecciona una granja' ? this.selectedGranja : 'no disponible',
      granja_id: this.selectedGranjaId,
      total,
      fecha,
      encargado: userId
    };

    // Usar el canal ya sincronizado al seleccionar el tipo de defecto
    const canalEsperado = this.numeroCanal ?? (this.canalCounter + 1);
    if (canalEsperado > this.CANAL_MAX) {
      Swal.fire({ icon: 'warning', title: 'Límite alcanzado', text: 'Ya se registraron 30 canales hoy. No es posible guardar más.' });
      return;
    }
    this.ejecutarGuardado({ ...basePayload, canales: canalEsperado });
  }

  private ejecutarGuardado(payload: any): void {
    this.defectosService.registrarDefectosCanales(payload).subscribe({
      next: (resp) => {
        // Actualizar granja si cambió
        const granjaActual = this.selectedGranja !== 'Selecciona una granja' ? this.selectedGranja : 'no disponible';
        const granjaAntes = this.granjaAnterior !== 'Selecciona una granja' ? this.granjaAnterior : 'no disponible';
        if (granjaActual !== granjaAntes) {
          this.defectosService.actualizarGranjaHoy({
            granja: this.selectedGranja,
            granja_id: this.selectedGranjaId ?? 0
          }).subscribe({
            next: () => {
              this.granjaAnterior = this.selectedGranja;
              this.granjaIdAnterior = this.selectedGranjaId;
            },
            error: (err) => console.error('Error actualizando granja:', err?.message)
          });
        }
        Swal.fire({ icon: 'success', title: 'Guardado', text: 'Defecto registrado correctamente' });
        // Sincronizar contador desde la base de datos
        this.syncCanalFromDB();
        // Reset solo los campos de defecto
        this.selectedDefecto = 'Selecciona un defecto';
        this.selectedDefectoGranja = null;
        this.selectedDefectoProceso = null;
      },
      error: (err) => {
        console.error('[DEFECTOS] Error:', err);
        Swal.fire({ icon: 'error', title: 'Error', text: (err.error?.message || 'No se pudo guardar') });
      }
    });
  }

  guardarInyectora(): void {
    this.guardando = true;

    // Obtener ID del usuario logueado
    const userId = this.authService.getUserId();
    if (!userId) {
      Swal.fire({ icon: 'error', title: 'Sesión inválida', text: 'No se pudo obtener el ID del usuario. Inicia sesión nuevamente.' });
      this.guardando = false;
      return;
    }

    // Validar que se haya seleccionado una máquina
    if (this.selectedEquipo === 'Selecciona un equipo') {
      Swal.fire({ icon: 'warning', title: 'Máquina requerida', text: 'Por favor, selecciona una máquina antes de guardar.' });
      this.guardando = false;
      return;
    }

    // Obtener fecha y hora actuales
    const ahora = new Date();
    const fecha = ahora.toISOString().split('T')[0]; // YYYY-MM-DD
    const hora = ahora.toTimeString().split(' ')[0].substring(0, 5); // HH:MM

    // Preparar datos para enviar
    const dataToSend: InyectoraData = {
      fecha: fecha,
      hora: hora,
      csalmtqinyeccion: this.formData.csalmtqinyeccion ?? 0,
      csalmretorno: this.formData.csalmretorno ?? 0,
      cenfriadordeplacas: this.formData.cenfriadordeplacas ?? 0,
      cinicialsinmarinar: this.formData.cinicialsinmarinar ?? 0,
      pesoinicial: this.formData.pesoinicial ?? 0,
      ctemperaturademarinado: this.formData.ctemperaturademarinado ?? 0,
      pesofinal: this.formData.pesofinal ?? 0,
      avance: this.formData.avance ?? 0,
      presion: this.formData.presion ?? 0,
      porcentajeinyeccion: this.formData.porcentajeinyeccion ?? 0,
      ctanquepulmon: this.formData.ctanquepulmon ?? 0,
      equipo: this.selectedEquipo,
      tipo: this.formData.tipo || '',
      observaciones: this.formData.observaciones || '',
      encargado: userId
    };

    this.inyectorasService.crearInyectora(dataToSend).subscribe({
      next: (response) => {
        Swal.fire({ icon: 'success', title: 'Guardado', text: '¡Datos guardados exitosamente!' });
        this.limpiarFormulario();
        // Hacer scroll al inicio del modal
        setTimeout(() => {
          const modal = document.querySelector('.modal-inyectoras-scroll') as HTMLElement;
          if (modal) {
            modal.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }, 100);
        this.guardando = false;
      },
      error: (error) => {
        console.error('ERROR AL GUARDAR:', error);
        Swal.fire({ icon: 'error', title: 'Error al guardar', text: (error.error?.error || error.message || 'Ocurrió un error inesperado') });
        this.guardando = false;
      }
    });
  }

  limpiarFormulario(): void {
    this.formData = {
      csalmtqinyeccion: null,
      csalmretorno: null,
      cenfriadordeplacas: null,
      cinicialsinmarinar: null,
      pesoinicial: null,
      ctemperaturademarinado: null,
      pesofinal: null,
      avance: null,
      presion: null,
      porcentajeinyeccion: null,
      ctanquepulmon: null,
      tipo: 'Congelado',
      observaciones: ''
    };
    this.selectedEquipo = 'Selecciona un equipo';
    this.isEnfriamientoOpen = false;
  }

  onConsultarGranjas(){
    this.defectosService.onConsultarGranjas().subscribe({
      next: (resp) => {
        // La API devuelve un objeto con 'body' que es un array [{ id, text }]
        const lista = Array.isArray((resp as any)?.body) ? (resp as any).body : (Array.isArray(resp) ? resp : []);
        if (lista.length > 0) {
          // Guardar la lista completa con id y text
          this.granjas = lista.map((g: any) => ({
            id: g?.id,
            text: g?.text ?? g?.nombre ?? g?.name ?? ''
          })).filter((g: any) => g.text.length > 0);
        }
      },
      error: (error) => {
        console.error("Error al consultar granjas ", error?.message || error);
        // Mantener la lista estática como respaldo
      }
    });
  }

  // (Selección de máquinas eliminada)

  private restoreGranjaFromStorage(): void {
    const raw = localStorage.getItem(this.GRANJA_STORAGE_KEY);

    if (!raw) {
      return;
    }

    try {
      const data = JSON.parse(raw);
      const expiresAt = Number(data?.expiresAt);
      const isValid = !Number.isNaN(expiresAt) && Date.now() < expiresAt;

      if (isValid && data?.text) {
        this.selectedGranja = data.text;
        this.selectedGranjaId = typeof data.id === 'number' ? data.id : null;
        this.granjaAnterior = data.text;
        this.granjaIdAnterior = typeof data.id === 'number' ? data.id : null;
        this.granjaLocked = true;
        this.granjaExpiresAt = expiresAt;
      } else {
        localStorage.removeItem(this.GRANJA_STORAGE_KEY);
        this.granjaLocked = false;
        this.granjaExpiresAt = null;
      }
    } catch {
      localStorage.removeItem(this.GRANJA_STORAGE_KEY);
      this.granjaLocked = false;
      this.granjaExpiresAt = null;
    }
  }

  private isGranjaSessionActive(): boolean {
    return !!this.granjaExpiresAt && Date.now() < this.granjaExpiresAt;
  }

  private updateCanalView(): void {
    this.canalLimitReached = this.canalCounter >= this.CANAL_MAX;
    this.numeroCanal = this.canalLimitReached ? null : this.canalCounter + 1;
  }

  /**
   * Extrae el número máximo de canal desde la respuesta de la API.
   */
  private extractMaxCanal(resp: any): { maxCanal: number; registros: any[] } {
    const registros = Array.isArray(resp?.body) ? resp.body : [];
    const maxCanal = typeof resp?.maxCanal === 'number'
      ? resp.maxCanal
      : registros.reduce((max: number, item: any) => {
          const canal = Number(item?.canales) || 0;
          return canal > max ? canal : max;
        }, 0);
    return { maxCanal, registros };
  }

  /**
   * Sincroniza SOLO el conteo de canales desde la BD.
   * No modifica el estado de la granja.
   */
  private syncCanalFromDB(): void {
    this.defectosService.consultarDefectosCanalesHoy().subscribe({
      next: (resp) => {
        const { maxCanal } = this.extractMaxCanal(resp);
        this.canalCounter = Math.min(maxCanal, this.CANAL_MAX);
        this.updateCanalView();
      },
      error: (err) => {
        console.error('Error sincronizando canal desde BD:', err?.message || err);
        this.canalCounter = 0;
        this.updateCanalView();
      }
    });
  }

  /**
   * Sincroniza canal Y granja desde la BD.
   * Se usa al abrir el modal de defectos para cargar todo el estado inicial.
   */
  private syncCanalAndGranjaFromDB(): void {
    this.defectosService.consultarDefectosCanalesHoy().subscribe({
      next: (resp) => {
        const { maxCanal, registros } = this.extractMaxCanal(resp);
        this.canalCounter = Math.min(maxCanal, this.CANAL_MAX);
        this.updateCanalView();

        // Sincronizar granja desde los registros del día
        if (this.canalCounter >= this.CANAL_MAX) {
          this.selectedGranja = 'Selecciona una granja';
          this.selectedGranjaId = null;
          this.granjaAnterior = 'Selecciona una granja';
          this.granjaIdAnterior = null;
          this.granjaLocked = false;
          this.granjaExpiresAt = null;
        } else if (registros.length > 0) {
          const ultimo = registros[registros.length - 1];
          this.selectedGranja = ultimo.granja || 'Selecciona una granja';
          this.selectedGranjaId = typeof ultimo.granja_id === 'number' ? ultimo.granja_id : null;
          this.granjaAnterior = this.selectedGranja;
          this.granjaIdAnterior = this.selectedGranjaId;
          this.granjaLocked = true;
          this.granjaExpiresAt = Date.now() + this.SESSION_DURATION_MS;
        } else {
          this.granjaLocked = false;
          this.granjaExpiresAt = null;
          this.selectedGranja = 'Selecciona una granja';
          this.selectedGranjaId = null;
          this.granjaAnterior = 'Selecciona una granja';
          this.granjaIdAnterior = null;
        }
      },
      error: (err) => {
        console.error('Error sincronizando canal y granja desde BD:', err?.message || err);
        this.canalCounter = 0;
        this.updateCanalView();
        this.granjaLocked = false;
        this.granjaExpiresAt = null;
        this.selectedGranja = 'Selecciona una granja';
        this.selectedGranjaId = null;
        this.granjaAnterior = 'Selecciona una granja';
        this.granjaIdAnterior = null;
      }
    });
  }

  // Validar entrada de edad: solo números y máximo 2 dígitos
  onAgeInput(event: any): void {
    const input = event.target as HTMLInputElement;
    const value = input.value;
    
    // Solo permitir números
    const numericValue = value.replace(/[^0-9]/g, '');
    
    // Limitar a máximo 2 dígitos (99)
    const limitedValue = numericValue.slice(0, 2);
    
    input.value = limitedValue;
    
    // Actualizar el modelo de hidratación
    this.hidratacion_edad = limitedValue ? parseInt(limitedValue, 10) : null;
  }

  // ============================================================
  // MÉTODOS ESPECÍFICOS PARA HIDRATACIÓN (SEPARADOS DE DEFECTOS-CANALES)
  // ============================================================

  get hidratacion_granjasFiltradas(): Array<{id: number, text: string}> {
    if (!this.hidratacion_filtroGranja.trim()) {
      return this.hidratacion_granjas;
    }
    const filtro = this.hidratacion_filtroGranja.toLowerCase();
    return this.hidratacion_granjas.filter(granja => 
      granja.text.toLowerCase().includes(filtro)
    );
  }

  hidratacion_openGranjaDropdown(): void {
    this.hidratacion_isGranjaDropdownOpen = true;
  }

  hidratacion_toggleGranjaDropdown(): void {
    this.hidratacion_isGranjaDropdownOpen = !this.hidratacion_isGranjaDropdownOpen;
    if (!this.hidratacion_isGranjaDropdownOpen) {
      this.hidratacion_filtroGranja = '';
    }
  }

  hidratacion_selectGranja(granja: {id: number, text: string}): void {
    // Actualizar granja seleccionada (sin bloqueo)
    this.hidratacion_selectedGranja = granja.text;
    this.hidratacion_selectedGranjaId = granja.id;
    this.hidratacion_filtroGranja = '';
    this.hidratacion_isGranjaDropdownOpen = false;
  }

  hidratacion_setSexo(sexo: 'Macho' | 'Hembra'): void {
    this.hidratacion_sexo = sexo;
  }

  guardarHidratacion(): void {


    // Validaciones
    if (this.hidratacion_selectedGranja === 'Selecciona una granja') {
      Swal.fire({ 
        icon: 'warning', 
        title: 'Seleccione una granja', 
        text: 'Por favor, seleccione una granja antes de guardar.' 
      });
      return;
    }

    if (!this.hidratacion_sexo) {
      Swal.fire({ 
        icon: 'warning', 
        title: 'Seleccione el sexo', 
        text: 'Por favor, seleccione Macho o Hembra.' 
      });
      return;
    }

    if (!this.hidratacion_edad || this.hidratacion_edad <= 0) {
      Swal.fire({ 
        icon: 'warning', 
        title: 'Ingrese la edad', 
        text: 'Por favor, ingrese una edad válida.' 
      });
      return;
    }

    // Preparar payload
    const payload = {
      granja: this.hidratacion_selectedGranja,
      viaje: this.hidratacion_viaje,
      sexo: this.hidratacion_sexo,
      edad: this.hidratacion_edad
    };

    // Enviar al backend
    this.hidratacionService.registrarFormatoHidratacion(payload).subscribe({
      next: (response) => {
        Swal.fire({ 
          icon: 'success', 
          title: 'Guardado', 
          text: 'Formato de hidratación guardado correctamente' 
        });
        // Actualizar el estado de validación
        if (response?.data) {
          this.hidratacion_registroHoy = response.data;
        } else {
          this.hidratacion_registroHoy = null;
        }
        // Limpiar formulario después de guardar
        this.limpiarFormularioHidratacion();
      },
      error: (error) => {
        console.error('❌ [HIDRATACIÓN] Error al guardar:', error);
        Swal.fire({ 
          icon: 'error', 
          title: 'Error', 
          text: error.error?.message || 'No se pudo guardar el formato de hidratación'
        });
      }
    });
  }

  private limpiarFormularioHidratacion(): void {
    this.hidratacion_sexo = '';
    this.hidratacion_edad = null;
    this.hidratacion_viaje = null;
    // NO limpiar la granja, debe quedar bloqueada
  }

  guardarDetalleFicho(): void {
        if (!this.hidratacion_registroHoy || !this.hidratacion_registroHoy._id) {
          Swal.fire({
            icon: 'error',
            title: 'Registro de hidratación no encontrado',
            text: 'Debe registrar el formato de hidratación del día antes de agregar detalles.'
          });
          this.guardandoDetalleFicho = false;
          return;
        }

    // Validaciones
    if (!this.numeroFicho || this.numeroFicho.trim() === '') {
      Swal.fire({ 
        icon: 'warning', 
        title: 'Número de ficho requerido', 
        text: 'Por favor, ingrese un número de ficho válido.' 
      });
      return;
    }

    if (this.pesoInicial === null || this.pesoInicial === undefined || this.pesoInicial === 0) {
      Swal.fire({ 
        icon: 'warning', 
        title: 'Peso inicial requerido', 
        text: 'Por favor, ingrese un peso inicial válido.' 
      });
      return;
    }

    this.guardandoDetalleFicho = true;

    // Obtener el usuario encargado desde AuthService
    const encargado_entrada = this.authService.getUserId();
    if (!encargado_entrada) {
      Swal.fire({
        icon: 'error',
        title: 'Usuario no identificado',
        text: 'No se pudo obtener el usuario encargado.'
      });
      this.guardandoDetalleFicho = false;
      return;
    }

    // Preparar payload con la estructura especificada
    const payload = {
      idHidratacion: this.hidratacion_registroHoy?._id,
      numero_entrada: this.detallesFicho.length + 1,
      numero_ficho: this.numeroFicho,
      peso_inicial: this.pesoInicial.toString(),
      encargado_entrada: encargado_entrada
    };

    this.hidratacionService.registrarDetalleHidratacion(payload).subscribe({
      next: (response) => {
        // Agregar a la tabla de detalles de ficho
        const nuevoDetalle = {
          orden: this.detallesFicho.length + 1,
          numero_ficho: this.numeroFicho!,
          peso_inicial: this.pesoInicial!.toString(),
          peso_final: '',
          hora_entrada: new Date().toISOString(),
          hora_salida: '',
          tiempo_escurrido: ''
        };
        
        this.detallesFicho.push(nuevoDetalle);
        Swal.fire({ 
          icon: 'success', 
          title: 'Guardado', 
          text: 'Detalle de ficho guardado correctamente' 
        });
        // Limpiar datos y resetear estado
        this.numeroFicho = '';
        this.pesoInicial = null;
        this.mostrarDetalleFicho = false;
        this.guardandoDetalleFicho = false;
      },
      error: (error) => {
        console.error('❌ [DETALLE FICHO] Error al guardar:', error);
        Swal.fire({
           icon: 'error',
          title: 'Error',
          text: error.error?.message || 'No se pudo guardar el detalle de ficho.'
        });
        this.guardandoDetalleFicho = false;
      }
    });
  }

  // Métodos para verificar si las columnas de la tabla tienen datos

  // Modales de producto (Entero y Despresado)
  isEnteroModalOpen = false;
  showEnteroAnimation = false;
  isDespresadoModalOpen = false;
  showDespresadoAnimation = false;

  openEnteroModal(): void {
    this.isEnteroModalOpen = true;
    this.entero_mostrarFormularioMuestra = false;
    this.entero_registroHoy = null;

    this.retencionEnteroService.validarPlanillaDia().subscribe({
      next: (resp) => {
        if (resp?.body) {
          this.entero_registroHoy = resp.body;
          this.entero_registroHoy.detalle_muestras = this.entero_registroHoy.detalle_muestras || [];
          return;
        }

        this.entero_registroHoy = null;
        this.onConsultarGranjas();

        if (this.entero_salmueras.length === 0) {
          this.retencionDespresadoService.consultarSalmueras().subscribe({
            next: (salmuerasResp) => {
              const lista = Array.isArray(salmuerasResp?.body) ? salmuerasResp.body : [];
              this.entero_salmueras = lista.map((salmuera: any) => ({
                _id: salmuera._id,
                descripcion: salmuera.descripcion,
              }));
            },
            error: (error) => {
              console.error('Error al consultar salmueras para entero', error?.message || error);
            }
          });
        }
      },
      error: (error) => {
        console.error('Error al validar registro de entero del día:', error);
        this.entero_registroHoy = null;
        this.onConsultarGranjas();
      }
    });

    window.setTimeout(() => {
      this.showEnteroAnimation = true;
    }, 10);
  }

  entero_toggleEquipo(): void {
    this.entero_isEquipoOpen = !this.entero_isEquipoOpen;
  }

  entero_selectEquipo(equipo: string): void {
    this.entero_selectedEquipo = equipo;
    this.entero_isEquipoOpen = false;
  }

  entero_toggleSalmuera(): void {
    this.entero_isSalmueraDropdownOpen = !this.entero_isSalmueraDropdownOpen;
  }

  entero_selectSalmuera(salmuera: { _id: string; descripcion: string }): void {
    this.entero_selectedSalmuera = salmuera.descripcion;
    this.entero_selectedSalmueraId = salmuera._id;
    this.entero_isSalmueraDropdownOpen = false;
  }

  entero_abrirFormularioMuestra(): void {
    this.entero_mostrarFormularioMuestra = true;
    const totalMuestras = this.entero_registroHoy?.detalle_muestras?.length || 0;
    this.entero_muestra_numero = totalMuestras + 1;
  }

  entero_cerrarFormularioMuestra(): void {
    this.entero_mostrarFormularioMuestra = false;
    this.entero_limpiarFormularioMuestra();
  }

  entero_limpiarFormularioMuestra(): void {
    this.entero_muestra_tem_salida_chiller = null;
    this.entero_muestra_peso_inicial_salida_chiller = null;
    this.entero_muestra_peso_despues_escurrido = null;
    this.entero_muestra_peso_producto_marinado = null;
    this.entero_muestra_temperatura_producto_marinado = null;
    this.entero_muestra_peso_producto_congelado = null;
  }

  isEnteroFormValid(): boolean {
    return (
      this.selectedGranja !== 'Selecciona una granja' &&
      this.entero_selectedEquipo !== 'Selecciona un equipo' &&
      this.entero_selectedSalmuera !== 'Selecciona una salmuera' &&
      this.entero_retencion !== null &&
      this.entero_plaquetero !== null &&
      this.entero_tanque !== null &&
      this.entero_pulmon !== null &&
      this.entero_avance !== null &&
      this.entero_presion !== null &&
      this.entero_temperatura_salmuera_recilculada !== null
    );
  }

  onGuardarEntero(): void {
    if (!this.isEnteroFormValid()) {
      Swal.fire({
        icon: 'warning',
        title: 'Datos incompletos',
        text: 'Por favor complete todos los campos obligatorios.'
      });
      return;
    }

    const encargadoId = this.authService.getUserId();
    if (!encargadoId) {
      Swal.fire({
        icon: 'error',
        title: 'Error de autenticación',
        text: 'No se pudo obtener el usuario encargado.'
      });
      return;
    }

    const maquinaId = this.obtenerMaquinaId(this.entero_selectedEquipo);
    if (!maquinaId) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Máquina no válida.'
      });
      return;
    }

    const payload: any = {
      encargado: encargadoId,
      maquina_id: maquinaId,
      granja: this.selectedGranja,
      granja_id: this.selectedGranjaId || 0,
      retencion: this.entero_retencion || 0,
      plaquetero: this.entero_plaquetero || 0,
      tanque: this.entero_tanque || 0,
      pulmon: this.entero_pulmon || 0,
      avance: this.entero_avance || 0,
      presion: this.entero_presion || 0,
      salmuera_de: this.entero_selectedSalmueraId,
      velocidad_linea_hz: this.entero_velocidad_linea_hz || 0,
      ganchos_por_minuto: this.entero_ganchos_por_minuto || 0,
      minutos_por_vuelta: this.entero_minutos_por_vuelta || 0,
      temperatura_salmuera_recilculada: this.entero_temperatura_salmuera_recilculada || 0,
    };

    this.retencionEnteroService.registrar(payload).subscribe({
      next: (response) => {
        Swal.fire({
          icon: 'success',
          title: 'Registro exitoso',
          text: 'El registro de entero fue realizado exitosamente.'
        });
        if (response?.body) {
          this.entero_registroHoy = response.body;
          this.entero_registroHoy.detalle_muestras = this.entero_registroHoy.detalle_muestras || [];
        }
        this.limpiarFormularioEntero();
      },
      error: (error) => {
        console.error('Error al guardar registro de entero:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.error?.message || 'No se pudo guardar el registro. Por favor intente nuevamente.'
        });
      }
    });
  }

  guardarMuestraEntero(): void {
    if (!this.entero_registroHoy || !this.entero_registroHoy._id) {

      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No hay un registro del día disponible para agregar muestras.'
      });
      return;
    }

    if (
      this.entero_muestra_tem_salida_chiller === null ||
      this.entero_muestra_peso_inicial_salida_chiller === null ||
      this.entero_muestra_peso_despues_escurrido === null ||
      this.entero_muestra_peso_producto_marinado === null ||
      this.entero_muestra_temperatura_producto_marinado === null ||
      this.entero_muestra_peso_producto_congelado === null
    ) {
      Swal.fire({
        icon: 'warning',
        title: 'Datos incompletos',
        text: 'Por favor complete todos los campos obligatorios de la muestra.'
      });
      return;
    }

    const payload: any = {
      _id: this.entero_registroHoy._id,
      muestra: String(this.entero_muestra_numero),
      tem_salida_chiller: String(this.entero_muestra_tem_salida_chiller),
      peso_inicial_salida_chiller: String(this.entero_muestra_peso_inicial_salida_chiller),
      peso_despues_escurrido: String(this.entero_muestra_peso_despues_escurrido),
      peso_producto_marinado: String(this.entero_muestra_peso_producto_marinado),
      temperatura_producto_marinado: String(this.entero_muestra_temperatura_producto_marinado),
      peso_producto_congelado: String(this.entero_muestra_peso_producto_congelado),
    };

    this.retencionEnteroService.registrarMuestra(payload).subscribe({
      next: () => {
        const pesoInicial = this.entero_muestra_peso_inicial_salida_chiller || 0;
        const pesoEscurrido = this.entero_muestra_peso_despues_escurrido || 0;
        const pesoMarinado = this.entero_muestra_peso_producto_marinado || 0;
        const pesoCongelado = this.entero_muestra_peso_producto_congelado || 0;
        const porcentajeEscurridoEnLinea = pesoInicial ? ((pesoEscurrido - pesoInicial) / pesoInicial) * 100 : 0;
        const gramosGanadosIny = pesoMarinado - pesoEscurrido;
        const porcentajeMarinadoInicial = pesoEscurrido ? ((pesoMarinado - pesoEscurrido) / pesoEscurrido) * 100 : 0;
        const gramosPerdidosEscurrido = pesoCongelado - pesoMarinado;
        const porcentajeTotalDeInyeccionCuarenta = pesoEscurrido ? ((pesoCongelado - pesoEscurrido) / pesoEscurrido) * 100 : 0;
        const mermaInyeccionTotal = pesoMarinado ? ((pesoMarinado - pesoCongelado) / pesoMarinado) * 100 : 0;
        const porcentajeRetencionDeInyeccionTecnas = porcentajeMarinadoInicial ? (porcentajeTotalDeInyeccionCuarenta / porcentajeMarinadoInicial) * 100 : 0;

        const nuevaMuestra = {
          muestra: this.entero_muestra_numero,
          temperatura_pollo_salida_chiller: this.entero_muestra_tem_salida_chiller,
          peso_inicial_salida_chiller: this.entero_muestra_peso_inicial_salida_chiller,
          peso_despues_escurrido: this.entero_muestra_peso_despues_escurrido,
          porcentaje_escurrido_en_linea: porcentajeEscurridoEnLinea,
          peso_producto_marinado: this.entero_muestra_peso_producto_marinado,
          gramos_ganados_iny: gramosGanadosIny,
          temperatura_producto_marinado: this.entero_muestra_temperatura_producto_marinado,
          porcentaje_marinado_inicial: porcentajeMarinadoInicial,
          peso_producto_congelado: this.entero_muestra_peso_producto_congelado,
          gramos_perdidos_escurrido: gramosPerdidosEscurrido,
          porcentaje_total_de_inyeccion_cuarenta: porcentajeTotalDeInyeccionCuarenta,
          merma_inyeccion_total: mermaInyeccionTotal,
          porcentaje_retencion_de_inyeccion_tecnas: porcentajeRetencionDeInyeccionTecnas,
        };

        this.entero_registroHoy.detalle_muestras = this.entero_registroHoy.detalle_muestras || [];
        this.entero_registroHoy.detalle_muestras.push(nuevaMuestra);
        console.log(nuevaMuestra);
        Swal.fire({
          icon: 'success',
          title: 'Muestra registrada',
          text: 'La muestra de entero se ha agregado correctamente.'
        });

        this.entero_cerrarFormularioMuestra();
      },
      error: (error) => {
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.error?.message || 'No se pudo registrar la muestra de entero.'
        });
      }
    });
  }

  openDespresadoModal(): void {
    this.isDespresadoModalOpen = true;
    this.despresado_mostrarFormularioMuestra = false;
    
    // Validar si ya existe un registro del día
    this.retencionDespresadoService.validarRetencionDia().subscribe({
      next: (resp) => {
        if (resp?.body) {
          // Ya existe registro del día, mostrarlo
          this.despresado_registroHoy = resp.body;
        } else {
          // No hay registro, mostrar formulario
          this.despresado_registroHoy = null;
          // Cargar granjas y salmueras para el formulario
          this.onConsultarGranjas();
          if (this.despresado_salmueras.length === 0) {
            this.retencionDespresadoService.consultarSalmueras().subscribe({
              next: (salmuerasResp) => {
                const lista = Array.isArray(salmuerasResp?.body) ? salmuerasResp.body : [];
                this.despresado_salmueras = lista.map((s: any) => ({
                  _id: s._id,
                  descripcion: s.descripcion
                }));
              },
              error: (error) => {
                console.error("Error al consultar salmueras", error?.message || error);
              }
            });
          }
        }
      },
      error: (error) => {
        console.error("Error al validar registro del día:", error);
        // Si hay error, mostrar formulario por defecto
        this.despresado_registroHoy = null;
        this.onConsultarGranjas();
      }
    });

    window.setTimeout(() => {
      this.showDespresadoAnimation = true;
    }, 10);
  }

  despresado_toggleEquipo(): void {
    this.despresado_isEquipoOpen = !this.despresado_isEquipoOpen;
  }

  despresado_selectEquipo(equipo: string): void {
    this.despresado_selectedEquipo = equipo;
    this.despresado_isEquipoOpen = false;
  }

  despresado_toggleSalmuera(): void {
    this.despresado_isSalmueraDropdownOpen = !this.despresado_isSalmueraDropdownOpen;
  }

  despresado_selectSalmuera(salmuera: {_id: string, descripcion: string}): void {
    this.despresado_selectedSalmuera = salmuera.descripcion;
    this.despresado_selectedSalmueraId = salmuera._id;
    this.despresado_isSalmueraDropdownOpen = false;
  }

  // Métodos para formulario de agregar muestra
  despresado_abrirFormularioMuestra(): void {
    this.despresado_mostrarFormularioMuestra = true;
    // Actualizar el número de muestra según las muestras existentes
    const totalMuestras = this.despresado_registroHoy?.detalle_muestras?.length || 0;
    this.despresado_muestra_numero = totalMuestras + 1;
  }

  despresado_cerrarFormularioMuestra(): void {
    this.despresado_mostrarFormularioMuestra = false;
    this.despresado_limpiarFormularioMuestra();
  }

  despresado_toggleProducto(): void {
    this.despresado_muestra_isProductoDropdownOpen = !this.despresado_muestra_isProductoDropdownOpen;
  }

  despresado_selectProducto(producto: string): void {
    this.despresado_muestra_producto = producto;
    this.despresado_muestra_isProductoDropdownOpen = false;
  }

  despresado_limpiarFormularioMuestra(): void {
    this.despresado_muestra_producto = 'Selecciona un producto';
    this.despresado_muestra_temperatura_antes_inyeccion = null;
    this.despresado_muestra_peso_sin_marinar = null;
    this.despresado_muestra_peso_marinado = null;
    this.despresado_muestra_temperatura_marinado = null;
    this.despresado_muestra_peso_congelado = null;
    this.despresado_muestra_peso_salida_trolley = null;
    this.despresado_muestra_temperatura_salida_trolley = null;
  }

  // Método para guardar muestra de despresado
  despresado_guardarMuestra(): void {
    // Validar que exista un registro del día
    if (!this.despresado_registroHoy || !this.despresado_registroHoy._id) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No hay un registro del día disponible para agregar muestras.'
      });
      return;
    }

    // Validar campos obligatorios
    if (this.despresado_muestra_producto === 'Selecciona un producto') {
      Swal.fire({
        icon: 'warning',
        title: 'Producto requerido',
        text: 'Por favor seleccione un producto.'
      });
      return;
    }

    if (
      this.despresado_muestra_temperatura_antes_inyeccion === null ||
      this.despresado_muestra_peso_sin_marinar === null ||
      this.despresado_muestra_peso_marinado === null ||
      this.despresado_muestra_temperatura_marinado === null ||
      this.despresado_muestra_peso_congelado === null
    ) {
      Swal.fire({
        icon: 'warning',
        title: 'Datos incompletos',
        text: 'Por favor complete todos los campos obligatorios (solo peso y temperatura de salida trolley son opcionales).'
      });
      return;
    }

    // Validaciones lógicas de pesos
    if (this.despresado_muestra_peso_marinado <= this.despresado_muestra_peso_sin_marinar) {
      Swal.fire({
        icon: 'warning',
        title: 'Peso marinado inválido',
        text: 'El peso marinado debe ser mayor al peso sin marinar (el producto absorbe salmuera al marinarse).'
      });
      return;
    }

    if (this.despresado_muestra_peso_sin_marinar <= 0 || 
        this.despresado_muestra_peso_marinado <= 0 || 
        this.despresado_muestra_peso_congelado <= 0) {
      Swal.fire({
        icon: 'warning',
        title: 'Pesos inválidos',
        text: 'Todos los pesos deben ser mayores a cero.'
      });
      return;
    }

    // Construir el payload exactamente como lo espera la API (valores como strings)
    const payload: any = {
      _id: this.despresado_registroHoy._id,
      muestra: String(this.despresado_muestra_numero),
      producto: this.despresado_muestra_producto,
      temperatura_producto_antes_inyeccion: String(this.despresado_muestra_temperatura_antes_inyeccion),
      peso_producto_sin_marinar: String(this.despresado_muestra_peso_sin_marinar),
      peso_producto_marinado: String(this.despresado_muestra_peso_marinado),
      temperatura_producto_marinado: String(this.despresado_muestra_temperatura_marinado),
      peso_producto_congelado: String(this.despresado_muestra_peso_congelado),
      peso_producto_salida_trolley: this.despresado_muestra_peso_salida_trolley !== null ? String(this.despresado_muestra_peso_salida_trolley) : "",
      temperatura_producto_salida_trolley: this.despresado_muestra_temperatura_salida_trolley !== null ? String(this.despresado_muestra_temperatura_salida_trolley) : ""
    };

    // Llamar al servicio para registrar la muestra
    this.retencionDespresadoService.registrarMuestra(payload).subscribe({
      next: (response) => {
        Swal.fire({
          icon: 'success',
          title: 'Muestra registrada',
          text: 'La muestra se ha agregado correctamente.'
        });

        // Actualizar solo detalle_muestras para conservar los datos poblados (salmuera, encargado, etc.)
        const data = response?.body || response?.data || response;
        if (data?.detalle_muestras) {
          this.despresado_registroHoy.detalle_muestras = data.detalle_muestras;
        }

        // Cerrar el formulario y limpiar campos
        this.despresado_cerrarFormularioMuestra();
      },
      error: (error) => {
        let mensajeError = 'No se pudo registrar la muestra.';
        
        if (error.error?.message) {
          mensajeError = error.error.message;
        } else if (error.error?.error) {
          mensajeError = error.error.error;
        } else if (error.message) {
          mensajeError = error.message;
        }
        
        Swal.fire({
          icon: 'error',
          title: `Error ${error.status || ''}`,
          text: mensajeError,
          footer: error.status === 500 ? 'Error interno del servidor. Revisa la consola para más detalles.' : ''
        });
      }
    });
  }

  cerrarModalesProducto(): void {
    this.showEnteroAnimation = false;
    this.showDespresadoAnimation = false;
    window.setTimeout(() => {
      this.isEnteroModalOpen = false;
      this.isDespresadoModalOpen = false;
      this.entero_registroHoy = null;
      this.entero_mostrarFormularioMuestra = false;
      // Resetear el registro del día al cerrar
      this.despresado_registroHoy = null;
    }, 200);
  }

  // Validación de campos obligatorios del formulario Despresado
  isDespresadoFormValid(): boolean {
    return (
      this.selectedGranja !== 'Selecciona una granja' &&
      this.despresado_selectedEquipo !== 'Selecciona un equipo' &&
      this.despresado_selectedSalmuera !== 'Selecciona una salmuera' &&
      this.despresado_retencion !== null &&
      this.despresado_plaquetero !== null &&
      this.despresado_tanque !== null &&
      this.despresado_pulmon !== null &&
      this.despresado_avance !== null &&
      this.despresado_presion !== null
    );
  }

  // Método para convertir el nombre de la máquina a su ID
  private obtenerMaquinaId(nombreMaquina: string): string {
    const maquinasMap: { [key: string]: string } = {
      'Belan': '697b5175b4a61878e283fd32',
      'Henneken': '697b58a3b4a61878e283fd33',
      'Imax': '697b58c1b4a61878e283fd34'
    };
    return maquinasMap[nombreMaquina] || '';
  }

  // Fallback público: obtener nombre/documento legible de la máquina por id (se usa si backend no pobló)
  public obtenerDocumentoMaquinaPorId(id: string): string {
    const map: { [k: string]: string } = {
      '697b5175b4a61878e283fd32': 'Belan',
      '697b58a3b4a61878e283fd33': 'Henneken',
      '697b58c1b4a61878e283fd34': 'Imax'
    };
    return map[id] || 'N/A';
  }
  

  // Método para guardar el registro de Despresado
    guardarDespresado(): void {
    if (!this.isDespresadoFormValid()) {
      Swal.fire({
        icon: 'warning',
        title: 'Datos incompletos',
        text: 'Por favor complete todos los campos obligatorios.'
      });
      return;
    }

    const encargadoId = this.authService.getUserId();
    if (!encargadoId) {
      Swal.fire({
        icon: 'error',
        title: 'Error de autenticación',
        text: 'No se pudo obtener el usuario encargado.'
      });
      return;
    }

    const maquinaId = this.obtenerMaquinaId(this.despresado_selectedEquipo);
    if (!maquinaId) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Máquina no válida.'
      });
      return;
    }

    const payload: any = {
      encargado: encargadoId,
      maquina_id: maquinaId,
      granja: this.selectedGranja,
      granja_id: this.selectedGranjaId || 0,
      retencion: this.despresado_retencion || 0,
      plaquetero: this.despresado_plaquetero || 0,
      tanque: this.despresado_tanque || 0,
      pulmon: this.despresado_pulmon || 0,
      avance: this.despresado_avance || 0,
      presion: this.despresado_presion || 0,
      salmuera_de: this.despresado_selectedSalmueraId,
      velocidad_linea_hz: this.despresado_velocidad_linea_hz || 0,
      ganchos_por_minuto: this.despresado_ganchos_por_minuto || 0,
      minutos_por_vuelta: this.despresado_minutos_por_vuelta || 0,
      temperatura_salmuera_recilculada: this.despresado_temperatura_salmuera_recirculada || 0
    };

    this.retencionDespresadoService.registrar(payload).subscribe({
      next: (response) => {
        Swal.fire({
          icon: 'success',
          title: 'Registro exitoso',
          text: 'El registro del día fue realizado exitosamente.'
        });
        // Guardar el registro del día
        if (response?.body) {
          this.despresado_registroHoy = response.body;
        }
        // Limpiar el formulario (aunque no se mostrará, se muestra la tabla)
        this.limpiarFormularioDespresado();
      },
      error: (error) => {
        console.error('Error al guardar registro de despresado:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.error?.message || 'No se pudo guardar el registro. Por favor intente nuevamente.'
        });
      }
    });
  }

  // Método para limpiar el formulario de Despresado
  private limpiarFormularioDespresado(): void {
    this.despresado_retencion = null;
    this.despresado_plaquetero = null;
    this.despresado_tanque = null;
    this.despresado_pulmon = null;
    this.despresado_avance = null;
    this.despresado_presion = null;
    this.despresado_velocidad_linea_hz = null;
    this.despresado_ganchos_por_minuto = null;
    this.despresado_minutos_por_vuelta = null;
    this.despresado_salmuera_de = '';
    this.despresado_selectedSalmuera = 'Selecciona una salmuera';
    this.despresado_selectedSalmueraId = null;
    this.despresado_temperatura_salmuera_recirculada = null;
    this.despresado_selectedEquipo = 'Selecciona un equipo';
  }

  private limpiarFormularioEntero(): void {
    this.entero_retencion = null;
    this.entero_plaquetero = null;
    this.entero_tanque = null;
    this.entero_pulmon = null;
    this.entero_avance = null;
    this.entero_presion = null;
    this.entero_velocidad_linea_hz = null;
    this.entero_ganchos_por_minuto = null;
    this.entero_minutos_por_vuelta = null;
    this.entero_selectedSalmuera = 'Selecciona una salmuera';
    this.entero_selectedSalmueraId = null;
    this.entero_temperatura_salmuera_recilculada = null;
    this.entero_selectedEquipo = 'Selecciona un equipo';
  }

}