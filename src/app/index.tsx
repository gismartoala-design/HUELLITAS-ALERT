
import ThemeButton from './moon';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

// ============================================
// 1. TIPOS DE DATOS
// ============================================

type Especie = 'Perro' | 'Gato' | 'Ave' | 'Otro';
type Estado = 'Perdido' | 'Encontrado';
type FiltroEstado = 'Todas' | 'Perdidas' | 'Encontradas';
type FiltroEspecie = 'Todos' | Especie;

type Mascota = {
  id: number;
  nombre: string;
  especie: Especie;
  ubicacion: string;
  estado: Estado;
  raza?: string;
  edad?: string;
  descripcion?: string;
  telefono?: string;
  foto?: string;
  fecha?: string;
};

const CLAVE_GUARDADO = 'huellitas_mascotas';

const especies: Especie[] = [
  'Perro',
  'Gato',
  'Ave',
  'Otro',
];

const emojis: Record<Especie, string> = {
  Perro: '🐶',
  Gato: '🐱',
  Ave: '🦜',
  Otro: '🐾',
};

const mascotasIniciales: Mascota[] = [
  {
    id: 1,
    nombre: 'Luna',
    especie: 'Perro',
    ubicacion: 'Parque del barrio',
    estado: 'Perdido',
  },
  {
    id: 2,
    nombre: 'Michi',
    especie: 'Gato',
    ubicacion: 'Centro de Guayaquil',
    estado: 'Perdido',
  },
  {
    id: 3,
    nombre: 'Paco',
    especie: 'Ave',
    ubicacion: 'Barrio del norte',
    estado: 'Perdido',
  },
];
// ============================================
// FUNCION MOOD DARK 
// ============================================
function useDarkMode() {
  const [darkMode, setDarkMode] = useState(false);

  function cambiarTema() {
    setDarkMode(actual => !actual);
  }

  return { darkMode, cambiarTema };
}
export default function Index() {
  const { darkMode, cambiarTema } = useDarkMode();



// ============================================
// 2. FUNCIONES DE ALMACENAMIENTO
// ============================================

async function leerDatos(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return globalThis.localStorage.getItem(CLAVE_GUARDADO);
  }

  return AsyncStorage.getItem(CLAVE_GUARDADO);
}

async function escribirDatos(datos: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage.setItem(CLAVE_GUARDADO, datos);
    return;
  }

  await AsyncStorage.setItem(CLAVE_GUARDADO, datos);
}

// ============================================
// 3. COMPONENTE PRINCIPAL
// ============================================

export default function Index() {
  const [mascotas, setMascotas] = useState<Mascota[]>(
    mascotasIniciales
  );

  const [datosCargados, setDatosCargados] = useState(false);
  const [errorLectura, setErrorLectura] = useState(false);
  const [errorGuardado, setErrorGuardado] = useState(false);

  // Formulario
  const [nombre, setNombre] = useState('');
  const [especie, setEspecie] = useState<Especie>('Perro');
  const [raza, setRaza] = useState('');
  const [edad, setEdad] = useState('');
  const [ubicacion, setUbicacion] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [telefono, setTelefono] = useState('');
  const [foto, setFoto] = useState('');

  // Edición
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [mostrarFormulario, setMostrarFormulario] = useState(false);

  // Filtros
  const [busqueda, setBusqueda] = useState('');
  const [filtroEspecie, setFiltroEspecie] =
    useState<FiltroEspecie>('Todos');
  const [filtroEstado, setFiltroEstado] =
    useState<FiltroEstado>('Perdidas');

  const [mensaje, setMensaje] = useState('');

  // ============================================
  // 4. CARGAR DATOS ANTERIORES
  // ============================================

  useEffect(() => {
    let activo = true;

    async function cargar() {
      try {
        const datos = await leerDatos();

        if (datos !== null) {
          const lista: unknown = JSON.parse(datos);

          if (!Array.isArray(lista)) {
            throw new Error('Los datos no son una lista');
          }

          const validos = lista.every(
            (m: unknown) =>
              m !== null &&
              typeof m === 'object' &&
              typeof (m as Mascota).id === 'number' &&
              typeof (m as Mascota).nombre === 'string' &&
              typeof (m as Mascota).ubicacion === 'string' &&
              especies.includes((m as Mascota).especie) &&
              ['Perdido', 'Encontrado'].includes(
                (m as Mascota).estado
              )
          );

          if (!validos) {
            throw new Error('Registros inválidos');
          }

          if (activo) {
            setMascotas(lista as Mascota[]);
          }
        }
      } catch (error) {
        console.error('Error al cargar mascotas:', error);

        if (activo) {
          setErrorLectura(true);
        }
      } finally {
        if (activo) {
          setDatosCargados(true);
        }
      }
    }

    cargar();

    return () => {
      activo = false;
    };
  }, []);

  // ============================================
  // 5. GUARDADO AUTOMÁTICO
  // ============================================

  useEffect(() => {
    if (!datosCargados || errorLectura) return;

    let vigente = true;

    async function guardar() {
      try {
        await escribirDatos(JSON.stringify(mascotas));

        if (vigente) {
          setErrorGuardado(false);
        }
      } catch (error) {
        console.error('Error al guardar:', error);

        if (vigente) {
          setErrorGuardado(true);
        }
      }
    }

    guardar();

    return () => {
      vigente = false;
    };
  }, [mascotas, datosCargados, errorLectura]);

  // ============================================
  // 6. SELECCIONAR FOTOGRAFÍA
  // ============================================

  async function seleccionarFoto() {
    try {
      const permiso =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permiso.granted && Platform.OS !== 'web') {
        Alert.alert(
          'Permiso requerido',
          'Necesitamos permiso para acceder a tus fotos.'
        );
        return;
      }

      const resultado =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: false,
          quality: 0.3,
          base64: true,
        });

      if (resultado.canceled || !resultado.assets.length) {
        return;
      }

      const imagen = resultado.assets[0];

      if (!imagen.base64) {
        setMensaje('No se pudo procesar la imagen.');
        return;
      }

      // Limitar tamaño para evitar agotar el almacenamiento.
      if (imagen.base64.length > 650000) {
        setMensaje(
          'La imagen es demasiado grande. Selecciona una más pequeña.'
        );
        return;
      }

      const tipo = imagen.mimeType || 'image/jpeg';

      setFoto(`data:${tipo};base64,${imagen.base64}`);
      setMensaje('');
    } catch (error) {
      console.error('Error seleccionando foto:', error);
      setMensaje('No se pudo seleccionar la fotografía.');
    }
  }

  // ============================================
  // 7. LIMPIAR FORMULARIO
  // ============================================

  function limpiarFormulario() {
    setNombre('');
    setEspecie('Perro');
    setRaza('');
    setEdad('');
    setUbicacion('');
    setDescripcion('');
    setTelefono('');
    setFoto('');
    setEditandoId(null);
  }

  // ============================================
  // 8. PUBLICAR O EDITAR MASCOTA
  // ============================================

  function guardarMascota() {
    if (!nombre.trim() || !ubicacion.trim()) {
      setMensaje('⚠️ Completa el nombre y la ubicación.');
      return;
    }

    if (errorLectura) {
      setMensaje(
        'No se puede guardar hasta solucionar el error de lectura.'
      );
      return;
    }

    if (errorGuardado) {
      setMensaje(
        'Hay un error de almacenamiento. Revisa el espacio disponible.'
      );
      return;
    }

    const datosMascota = {
      nombre: nombre.trim(),
      especie,
      raza: raza.trim(),
      edad: edad.trim(),
      ubicacion: ubicacion.trim(),
      descripcion: descripcion.trim(),
      telefono: telefono.trim(),
      foto,
    };

    if (editandoId !== null) {
      setMascotas(actuales =>
        actuales.map(mascota =>
          mascota.id === editandoId
            ? { ...mascota, ...datosMascota }
            : mascota
        )
      );

      setMensaje('✅ Reporte actualizado correctamente.');
    } else {
      const nuevaMascota: Mascota = {
        id: Date.now() + Math.random(),
        ...datosMascota,
        estado: 'Perdido',
        fecha: new Date().toLocaleDateString('es-EC'),
      };

      setMascotas(actuales => [
        nuevaMascota,
        ...actuales,
      ]);

      setMensaje('✅ Mascota registrada correctamente.');
    }

    limpiarFormulario();
    setMostrarFormulario(false);
    setFiltroEstado('Perdidas');
    setFiltroEspecie('Todos');
    setBusqueda('');
  }

  // ============================================
  // 9. EDITAR MASCOTA
  // ============================================

  function editarMascota(mascota: Mascota) {
    setEditandoId(mascota.id);
    setNombre(mascota.nombre);
    setEspecie(mascota.especie);
    setRaza(mascota.raza || '');
    setEdad(mascota.edad || '');
    setUbicacion(mascota.ubicacion);
    setDescripcion(mascota.descripcion || '');
    setTelefono(mascota.telefono || '');
    setFoto(mascota.foto || '');

    setMostrarFormulario(true);
    setMensaje('Editando: ' + mascota.nombre);
  }

  // ============================================
  // 10. ELIMINAR MASCOTA
  // ============================================

  function eliminarMascota(id: number) {
    const eliminar = () => {
      setMascotas(actuales =>
        actuales.filter(mascota => mascota.id !== id)
      );

      if (editandoId === id) {
        limpiarFormulario();
        setMostrarFormulario(false);
      }

      setMensaje('Reporte eliminado.');
    };

    if (Platform.OS === 'web') {
      const confirmado = globalThis.confirm(
        '¿Seguro que deseas eliminar este reporte?'
      );

      if (confirmado) eliminar();
      return;
    }

    Alert.alert(
      'Eliminar reporte',
      '¿Seguro que deseas eliminar esta mascota?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: eliminar,
        },
      ]
    );
  }

  // ============================================
  // 11. CAMBIAR ESTADO
  // ============================================

  function cambiarEstado(id: number) {
    setMascotas(actuales =>
      actuales.map(mascota =>
        mascota.id === id
          ? {
              ...mascota,
              estado: mascota.estado === 'Perdido'
                ? 'Encontrado'
                : 'Perdido',
            }
          : mascota
      )
    );
  }

  // ============================================
  // 12. CONTACTO POR WHATSAPP
  // ============================================

  async function contactar(mascota: Mascota) {
    let numero = (mascota.telefono || '').replace(/\D/g, '');

    if (!numero) {
      setMensaje('Esta mascota no tiene número de contacto.');
      return;
    }

    // Números ecuatorianos escritos como 09XXXXXXXX.
    if (numero.startsWith('0') && numero.length === 10) {
      numero = '593' + numero.substring(1);
    }

    const texto = encodeURIComponent(
      `Hola, vi el reporte de ${mascota.nombre} en Huellitas Alert. Quisiera ayudar.`
    );

    const url = `https://wa.me/${numero}?text=${texto}`;

    try {
      await Linking.openURL(url);
    } catch {
      setMensaje('No se pudo abrir WhatsApp.');
    }
  }

  // ============================================
  // 13. CONTADORES Y FILTROS
  // ============================================

  const perdidas = mascotas.filter(
    mascota => mascota.estado === 'Perdido'
  ).length;

  const encontradas = mascotas.filter(
    mascota => mascota.estado === 'Encontrado'
  ).length;

  const mascotasFiltradas = mascotas.filter(mascota => {
    const texto = busqueda.toLowerCase().trim();

    const coincideBusqueda =
      mascota.nombre.toLowerCase().includes(texto) ||
      mascota.ubicacion.toLowerCase().includes(texto) ||
      (mascota.raza || '').toLowerCase().includes(texto);

    const coincideEspecie =
      filtroEspecie === 'Todos' ||
      mascota.especie === filtroEspecie;

    const coincideEstado =
      filtroEstado === 'Todas' ||
      (filtroEstado === 'Perdidas' &&
        mascota.estado === 'Perdido') ||
      (filtroEstado === 'Encontradas' &&
        mascota.estado === 'Encontrado');

    return (
      coincideBusqueda &&
      coincideEspecie &&
      coincideEstado
    );
  });

  // ============================================
  // 14. PANTALLA DE CARGA
  // ============================================

  if (!datosCargados) {
    return (
      <View style={styles.cargando}>
        <Text style={styles.logo}>🐾</Text>
        <Text style={styles.titulo}>Safe paws🐾</Text>
        <ActivityIndicator size="large" color="#23845A" />
        <Text style={styles.secundario}>
          Cargando tus mascotas...
        </Text>
      </View>
    );
  }

  // ============================================
  // 15. INTERFAZ PRINCIPAL
  // ============================================

  return (
    <ScrollView
      style={styles.pantalla}
      contentContainerStyle={styles.contenedor}
      keyboardShouldPersistTaps="handled"
    >
    <ThemeButton
      darkMode={darkMode}
      onToggle={cambiarTema}
    />

      {/* ENCABEZADO */}

      <View style={styles.encabezado}>
        <Text style={styles.logo}>🐾</Text>
        <Text style={styles.titulo}>
          Safe paws
        </Text>
        <Text style={styles.descripcion}>
          Juntos podemos llevarlos de vuelta a casa.
        </Text>
      </View>
      

      {/* ESTADÍSTICAS */}

      <View style={styles.resumen}>

        <View style={styles.estadistica}>
          <Text style={styles.numeroRojo}>
            {perdidas}
          </Text>
          <Text style={styles.textoEstadistica}>
            Perdidas
          </Text>
        </View>

        <View style={styles.estadistica}>
          <Text style={styles.numeroVerde}>
            {encontradas}
          </Text>
          <Text style={styles.textoEstadistica}>
            Encontradas
          </Text>
        </View>

        <View style={styles.estadistica}>
          <Text style={styles.numeroTotal}>
            {mascotas.length}
          </Text>
          <Text style={styles.textoEstadistica}>
            Total
          </Text>
        </View>

      </View>

      {/* ALERTAS */}

      {errorLectura && (
        <Text style={styles.aviso}>
          ⚠️ No se pudieron leer los datos anteriores.
          Los cambios están bloqueados para protegerlos.
        </Text>
      )}

      {errorGuardado && (
        <Text style={styles.aviso}>
          ⚠️ No se pudieron guardar los cambios.
          Revisa el almacenamiento disponible.
        </Text>
      )}

      {/* BUSCADOR */}

      <Text style={styles.subtitulo}>
        🔎 Encuentra una mascota
      </Text>

      <TextInput
        style={styles.entrada}
        placeholder="Nombre, raza o ubicación..."
        placeholderTextColor="#84958A"
        value={busqueda}
        onChangeText={setBusqueda}
      />

      {/* FILTROS POR ESPECIE */}

      <Text style={styles.etiqueta}>
        Tipo de mascota
      </Text>

      <View style={styles.opciones}>
        {(['Todos', ...especies] as FiltroEspecie[]).map(
          tipo => (
            <Pressable
              key={tipo}
              style={[
                styles.chip,
                filtroEspecie === tipo && styles.chipActivo,
              ]}
              onPress={() => setFiltroEspecie(tipo)}
            >
              <Text
                style={[
                  styles.chipTexto,
                  filtroEspecie === tipo &&
                    styles.chipTextoActivo,
                ]}
              >
                {tipo === 'Todos'
                  ? '🐾 Todos'
                  : `${emojis[tipo]} ${tipo}`}
              </Text>
            </Pressable>
          )
        )}
      </View>

      {/* FILTROS POR ESTADO */}

      <Text style={styles.etiqueta}>
        Estado del reporte
      </Text>

      <View style={styles.opciones}>
        {(
          ['Perdidas', 'Encontradas', 'Todas'] as FiltroEstado[]
        ).map(estado => (
          <Pressable
            key={estado}
            style={[
              styles.chip,
              filtroEstado === estado && styles.chipActivo,
            ]}
            onPress={() => setFiltroEstado(estado)}
          >
            <Text
              style={[
                styles.chipTexto,
                filtroEstado === estado &&
                  styles.chipTextoActivo,
              ]}
            >
              {estado}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* BOTÓN DE REGISTRO */}

      <Pressable
        style={styles.botonPrincipal}
        onPress={() => {
          if (mostrarFormulario) {
            setMostrarFormulario(false);
            limpiarFormulario();
          } else {
            limpiarFormulario();
            setMostrarFormulario(true);
            setMensaje('');
          }
        }}
      >
        <Text style={styles.botonPrincipalTexto}>
          {mostrarFormulario
            ? '✕ Cerrar formulario'
            : '＋ Reportar mascota perdida'}
        </Text>
      </Pressable>

      {/* FORMULARIO */}

      {mostrarFormulario && (
        <View style={styles.formulario}>

          <Text style={styles.subtitulo}>
            {editandoId !== null
              ? '✏️ Editar reporte'
              : '🐶 Nuevo reporte'}
          </Text>

          <Text style={styles.etiqueta}>
            Nombre de la mascota *
          </Text>

          <TextInput
            style={styles.entrada}
            placeholder="Ejemplo: Rocky"
            value={nombre}
            onChangeText={setNombre}
          />

          <Text style={styles.etiqueta}>
            Especie
          </Text>

          <View style={styles.opciones}>
            {especies.map(tipo => (
              <Pressable
                key={tipo}
                style={[
                  styles.chip,
                  especie === tipo && styles.chipActivo,
                ]}
                onPress={() => setEspecie(tipo)}
              >
                <Text
                  style={[
                    styles.chipTexto,
                    especie === tipo &&
                      styles.chipTextoActivo,
                  ]}
                >
                  {emojis[tipo]} {tipo}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.etiqueta}>
            Raza
          </Text>

          <TextInput
            style={styles.entrada}
            placeholder="Ejemplo: Labrador"
            value={raza}
            onChangeText={setRaza}
          />

          <Text style={styles.etiqueta}>
            Edad
          </Text>

          <TextInput
            style={styles.entrada}
            placeholder="Ejemplo: 2 años"
            value={edad}
            onChangeText={setEdad}
          />

          <Text style={styles.etiqueta}>
            Última ubicación *
          </Text>

          <TextInput
            style={styles.entrada}
            placeholder="Ejemplo: Parque Samanes"
            value={ubicacion}
            onChangeText={setUbicacion}
          />

          <Text style={styles.etiqueta}>
            Descripción
          </Text>

          <TextInput
            style={[styles.entrada, styles.entradaGrande]}
            multiline
            textAlignVertical="top"
            placeholder="Color, señas particulares..."
            value={descripcion}
            onChangeText={setDescripcion}
          />

          <Text style={styles.etiqueta}>
            Teléfono de contacto
          </Text>

          <TextInput
            style={styles.entrada}
            placeholder="Ejemplo: 0991234567"
            keyboardType="phone-pad"
            value={telefono}
            onChangeText={setTelefono}
          />

          <Text style={styles.etiqueta}>
            Fotografía de la mascota
          </Text>

          <Pressable
            style={styles.botonFoto}
            onPress={seleccionarFoto}
          >
            <Text style={styles.textoBotonFoto}>
              📷 Seleccionar fotografía
            </Text>
          </Pressable>

          {foto ? (
            <View>
              <Image
                source={{ uri: foto }}
                style={styles.vistaPrevia}
              />
              <Pressable onPress={() => setFoto('')}>
                <Text style={styles.eliminarFoto}>
                  Quitar fotografía
                </Text>
              </Pressable>
            </View>
          ) : null}

          <Pressable
            style={styles.botonGuardar}
            onPress={guardarMascota}
            disabled={errorLectura}
          >
            <Text style={styles.botonGuardarTexto}>
              {editandoId !== null
                ? 'Guardar cambios'
                : 'Publicar reporte'}
            </Text>
          </Pressable>

        </View>
      )}

      {/* MENSAJES */}

      {mensaje ? (
        <Text style={styles.mensaje}>
          {mensaje}
        </Text>
      ) : null}

      {/* LISTADO */}

      <View style={styles.encabezadoLista}>
        <Text style={styles.subtitulo}>
          🐾 Reportes
        </Text>

        <Text style={styles.contadorResultados}>
          {mascotasFiltradas.length} resultados
        </Text>
      </View>

      {mascotasFiltradas.length === 0 && (
        <View style={styles.sinResultados}>
          <Text style={styles.logo}>🔎</Text>
          <Text style={styles.nombre}>
            No encontramos mascotas
          </Text>
          <Text style={styles.secundario}>
            Prueba con otros filtros o realiza un reporte.
          </Text>
        </View>
      )}

      {mascotasFiltradas.map(mascota => (
        <View
          key={mascota.id}
          style={styles.tarjeta}
        >

          {/* FOTO */}

          {mascota.foto ? (
            <Image
              source={{ uri: mascota.foto }}
              style={styles.imagenMascota}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagenVacia}>
              <Text style={styles.emojiMascota}>
                {emojis[mascota.especie]}
              </Text>
            </View>
          )}

          {/* INFORMACIÓN */}

          <View style={styles.contenidoTarjeta}>

            <View style={styles.filaNombre}>
              <Text style={styles.nombre}>
                {mascota.nombre}
              </Text>

              <View
                style={[
                  styles.insignia,
                  mascota.estado === 'Encontrado'
                    ? styles.insigniaVerde
                    : styles.insigniaRoja,
                ]}
              >
                <Text
                  style={
                    mascota.estado === 'Encontrado'
                      ? styles.textoVerde
                      : styles.textoRojo
                  }
                >
                  {mascota.estado}
                </Text>
              </View>
            </View>

            <Text style={styles.detalle}>
              {emojis[mascota.especie]} {mascota.especie}
              {mascota.raza ? ` · ${mascota.raza}` : ''}
            </Text>

            {mascota.edad ? (
              <Text style={styles.detalle}>
                🎂 {mascota.edad}
              </Text>
            ) : null}

            <Text style={styles.detalle}>
              📍 {mascota.ubicacion}
            </Text>

            {mascota.fecha ? (
              <Text style={styles.detalle}>
                📅 Reportado: {mascota.fecha}
              </Text>
            ) : null}

            {mascota.descripcion ? (
              <Text style={styles.descripcionMascota}>
                {mascota.descripcion}
              </Text>
            ) : null}

            {/* WHATSAPP */}

            {mascota.telefono ? (
              <Pressable
                style={styles.botonWhatsapp}
                onPress={() => contactar(mascota)}
              >
                <Text style={styles.textoBlanco}>
                  ☎ Contactar por WhatsApp
                </Text>
              </Pressable>
            ) : null}

            {/* ESTADO */}

            <Pressable
              style={styles.botonEstado}
              onPress={() => cambiarEstado(mascota.id)}
              disabled={errorLectura}
            >
              <Text style={styles.textoEstado}>
                {mascota.estado === 'Perdido'
                  ? '✓ Marcar como encontrado'
                  : '↩ Marcar como perdido'}
              </Text>
            </Pressable>

            {/* ACCIONES */}

            <View style={styles.acciones}>
              <Pressable
                style={styles.botonEditar}
                onPress={() => editarMascota(mascota)}
                disabled={errorLectura}
              >
                <Text style={styles.textoEditar}>
                  ✏️ Editar
                </Text>
              </Pressable>

              <Pressable
                style={styles.botonEliminar}
                onPress={() => eliminarMascota(mascota.id)}
                disabled={errorLectura}
              >
                <Text style={styles.textoEliminar}>
                  🗑 Eliminar
                </Text>
              </Pressable>
            </View>

          </View>
        </View>
      ))}

      <Text style={styles.pie}>
        🐾 Safe paws· Cada huellita importa
      </Text>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // ===== FONDO GENERAL =====

  pantalla: {
    flex: 1,
    backgroundColor: '#F5F1E9',
  },

  contenedor: {
    paddingHorizontal: 18,
    paddingTop: 28,
    paddingBottom: 100,
    gap: 15,
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },

  cargando: {
    flex: 1,
    backgroundColor: '#F5F1E9',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 15,
  },

  // ===== ENCABEZADO =====

  encabezado: {
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
    backgroundColor: '#DCE5D9',
    padding: 25,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#CAD7C9',
  },

  logo: {
    fontSize: 48,
    textAlign: 'center',
  },

  titulo: {
    fontSize: 30,
    fontWeight: '800',
    color: '#34493B',
    textAlign: 'center',
  },

  descripcion: {
    fontSize: 15,
    color: '#536A59',
    textAlign: 'center',
    lineHeight: 23,
  },

  secundario: {
    fontSize: 14,
    color: '#637566',
    textAlign: 'center',
  },

  // ===== ESTADÍSTICAS =====

  resumen: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingVertical: 22,
    paddingHorizontal: 10,
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: '#E1E5DB',
  },

  estadistica: {
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },

  numeroRojo: {
    fontSize: 28,
    fontWeight: '800',
    color: '#A65F4E',
  },

  numeroVerde: {
    fontSize: 28,
    fontWeight: '800',
    color: '#435C4B',
  },

  numeroTotal: {
    fontSize: 28,
    fontWeight: '800',
    color: '#8C745D',
  },

  textoEstadistica: {
    fontSize: 12,
    color: '#637566',
    fontWeight: '600',
    textAlign: 'center',
  },

  // ===== TÍTULOS Y ETIQUETAS =====

  subtitulo: {
    fontSize: 20,
    fontWeight: '800',
    color: '#34493B',
  },

  etiqueta: {
    fontSize: 14,
    fontWeight: '700',
    color: '#435C4B',
  },

  // ===== CAMPOS =====

  entrada: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 15,
    color: '#34493B',
    borderWidth: 1,
    borderColor: '#D7DFD4',
    minHeight: 50,
  },

  entradaGrande: {
    minHeight: 110,
  },

  // ===== FILTROS =====

  opciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },

  chip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D8E0D5',
    borderRadius: 25,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },

  chipActivo: {
    backgroundColor: '#435C4B',
    borderColor: '#435C4B',
  },

  chipTexto: {
    color: '#536A59',
    fontSize: 13,
    fontWeight: '600',
  },

  chipTextoActivo: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // ===== BOTÓN PRINCIPAL =====

  botonPrincipal: {
    backgroundColor: '#435C4B',
    padding: 18,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 5,
    minHeight: 54,
  },

  botonPrincipalTexto: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },

  // ===== FORMULARIO =====

  formulario: {
    backgroundColor: '#F0EDE5',
    padding: 19,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: '#DED8CC',
    gap: 13,
  },

  // ===== FOTOGRAFÍAS =====

  botonFoto: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#718778',
    borderRadius: 14,
    backgroundColor: '#DCE5D9',
    padding: 18,
    alignItems: 'center',
  },

  textoBotonFoto: {
    color: '#435C4B',
    fontWeight: '700',
    fontSize: 14,
  },

  vistaPrevia: {
    width: '100%',
    height: 215,
    borderRadius: 16,
    backgroundColor: '#DCE5D9',
  },

  eliminarFoto: {
    color: '#955943',
    textAlign: 'center',
    padding: 10,
    fontWeight: '700',
  },

  // ===== GUARDAR =====

  botonGuardar: {
    backgroundColor: '#435C4B',
    padding: 17,
    borderRadius: 15,
    alignItems: 'center',
  },

  botonGuardarTexto: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },

  // ===== LISTADO =====

  encabezadoLista: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 10,
  },

  contadorResultados: {
    color: '#637566',
    fontSize: 12,
    fontWeight: '600',
  },

  // ===== TARJETAS DE MASCOTAS =====

  tarjeta: {
    backgroundColor: '#FFFFFF',
    borderRadius: 23,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E1E5DB',
  },

  imagenMascota: {
    width: '100%',
    height: 225,
    backgroundColor: '#DCE5D9',
  },

  imagenVacia: {
    height: 170,
    backgroundColor: '#E3EAE0',
    justifyContent: 'center',
    alignItems: 'center',
  },

  emojiMascota: {
    fontSize: 75,
  },

  contenidoTarjeta: {
    padding: 18,
    gap: 11,
  },

  filaNombre: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },

  nombre: {
    fontSize: 22,
    fontWeight: '800',
    color: '#34493B',
    flexShrink: 1,
  },

  // ===== ESTADOS =====

  insignia: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },

  insigniaRoja: {
    backgroundColor: '#F5E4DD',
  },

  insigniaVerde: {
    backgroundColor: '#DCEADD',
  },

  textoRojo: {
    color: '#955943',
    fontSize: 12,
    fontWeight: '800',
  },

  textoVerde: {
    color: '#435C4B',
    fontSize: 12,
    fontWeight: '800',
  },

  // ===== DETALLES =====

  detalle: {
    color: '#647668',
    fontSize: 14,
    lineHeight: 21,
  },

  descripcionMascota: {
    color: '#536358',
    fontSize: 14,
    lineHeight: 21,
    backgroundColor: '#F5F1E9',
    padding: 13,
    borderRadius: 14,
  },

  // ===== WHATSAPP =====

  botonWhatsapp: {
    backgroundColor: '#56745D',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
  },

  textoBlanco: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },

  // ===== CAMBIAR ESTADO =====

  botonEstado: {
    backgroundColor: '#DCE5D9',
    padding: 15,
    borderRadius: 14,
    alignItems: 'center',
  },

  textoEstado: {
    color: '#435C4B',
    fontWeight: '800',
    fontSize: 14,
    textAlign: 'center',
  },

  // ===== EDITAR Y ELIMINAR =====

  acciones: {
    flexDirection: 'row',
    gap: 10,
  },

  botonEditar: {
    flex: 1,
    backgroundColor: '#E6E8DC',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
  },

  textoEditar: {
    color: '#435C4B',
    fontWeight: '800',
  },

  botonEliminar: {
    flex: 1,
    backgroundColor: '#F5E4DD',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
  },

  textoEliminar: {
    color: '#955943',
    fontWeight: '800',
  },

  // ===== SIN RESULTADOS =====

  sinResultados: {
    backgroundColor: '#FFFFFF',
    borderRadius: 23,
    padding: 27,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#E1E5DB',
  },

  // ===== MENSAJES =====

  mensaje: {
    color: '#435C4B',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    padding: 5,
  },

  aviso: {
    backgroundColor: '#F5E4DD',
    color: '#955943',
    padding: 15,
    borderRadius: 14,
    fontSize: 13,
    lineHeight: 21,
  },

  // ===== PIE DE PÁGINA =====

  pie: {
    fontSize: 12,
    color: '#718778',
    textAlign: 'center',
    marginTop: 18,
    paddingBottom: 10,
  },
});
