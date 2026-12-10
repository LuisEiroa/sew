<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 * v3 - Luis Eiroa Riera (métodos completados)
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    /* Datos de conexión a la base de datos */
    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";

        /* Los errores de MySQL se lanzan como excepciones (mysqli_sql_exception) */
        mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    }
    
    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }   

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        /* Corregido: faltaba la barra entre __DIR__ y la carpeta scripts-SQL */
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* Quita los comentarios (--) y el punto y coma final de un script con una única sentencia,
       para poder usarla en una sentencia preparada */
    private function limpiarSentencia(string $sql): string
    {
        $lineas = array_filter(
            preg_split('/\R/', $sql),
            fn(string $linea): bool => !str_starts_with(trim($linea), '--')
        );

        return rtrim(trim(implode("\n", $lineas)), ';');
    }

    /* Ejecuta un script con varias sentencias SQL y consume todos sus resultados */
    private function ejecutarScript(mysqli $conexion, string $sql): void
    {
        $conexion->multi_query($sql);
        do {
            $resultado = $conexion->store_result();
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
        } while ($conexion->more_results() && $conexion->next_result());
    }

    /* Convierte una cantidad de segundos al formato hh:mm:ss */
    private function formatearSegundos(int $segundos): string
    {
        return sprintf("%02d:%02d:%02d", intdiv($segundos, 3600), intdiv($segundos % 3600, 60), $segundos % 60);
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $sql);
            return "Base de datos '{$this->database}' creada correctamente.";
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            $conexion?->close();
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $sql);
            return "Base de datos '{$this->database}' borrada correctamente.";
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            $conexion?->close();
        }
    }
    
    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $sql = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $sql);
            return "Base de datos '{$this->database}' reinicializada: todas las tablas están vacías.";
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                /* Se reactivan las claves foráneas aunque el script haya fallado a mitad */
                try {
                    $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
                } catch (Exception) {
                    /* La conexión se cierra igualmente a continuación */
                }
                $conexion->close();
            }
        }
    }
    
    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    public function cargarCSV(): string
    {
        $archivo = null;
        $conexion = null;
        $sentencia = null;
        try {
            $ruta = __DIR__ . "/etapas.csv";
            $archivo = fopen($ruta, "r");
            if ($archivo === false) {
                throw new Exception("No se pudo abrir el archivo '$ruta'.");
            }

            $sql = $this->limpiarSentencia($this->leerScriptSQL("insertarEtapa.sql"));
            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($sql);

            fgetcsv($archivo, 0, ";", "\"", ""); /* Cabecera: num;fecha;salida;llegada;distancia;tipo */

            $insertadas = 0;
            while (($fila = fgetcsv($archivo, 0, ";", "\"", "")) !== false) {
                if (count($fila) < 5 || trim((string) $fila[0]) === "") {
                    continue; /* Líneas vacías */
                }

                $etapa = (int) trim($fila[0]);
                $fecha = trim($fila[1]);
                $salida = trim($fila[2]);
                $llegada = trim($fila[3]);
                $kilometros = (float) trim(str_ireplace("km", "", $fila[4]));

                $sentencia->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $sentencia->execute();
                $insertadas++;
            }

            return "Se han cargado $insertadas etapas desde etapas.csv.";
        } catch (Exception $e) {
            return "Error al cargar las etapas (CSV): " . $e->getMessage();
        } finally {
            if (is_resource($archivo)) {
                fclose($archivo);
            }
            $sentencia?->close();
            $conexion?->close();
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    public function cargarJSON(): string
    {
        $conexion = null;
        $sentenciaEquipo = null;
        $sentenciaCorredor = null;
        try {
            $ruta = __DIR__ . "/../js/lavuelta.json";
            $contenido = @file_get_contents($ruta);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo '$ruta'.");
            }
            $datos = json_decode($contenido, true, 512, JSON_THROW_ON_ERROR);

            $sqlEquipo = $this->limpiarSentencia($this->leerScriptSQL("insertarEquipo.sql"));
            $sqlCorredor = $this->limpiarSentencia($this->leerScriptSQL("insertarCorredor.sql"));

            $conexion = $this->conectarBaseDatos();
            $conexion->begin_transaction();
            $sentenciaEquipo = $conexion->prepare($sqlEquipo);
            $sentenciaCorredor = $conexion->prepare($sqlCorredor);

            $idEquipo = 0;
            $numCorredores = 0;
            foreach ($datos["equipos"] as $equipo) {
                $idEquipo++;
                $codigoUci = (string) $equipo["codigo_uci"];
                $nombreEquipo = (string) $equipo["nombre"];
                $sentenciaEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombreEquipo);
                $sentenciaEquipo->execute();

                foreach ($equipo["corredores"] as $corredor) {
                    $dorsal = (int) $corredor["dorsal"];
                    $nombre = trim($corredor["nombre"] . " " . $corredor["apellidos"]);
                    $nacionalidad = (string) $corredor["nacionalidad_codigo"];
                    $sentenciaCorredor->bind_param("issi", $dorsal, $nombre, $nacionalidad, $idEquipo);
                    $sentenciaCorredor->execute();
                    $numCorredores++;
                }
            }

            $conexion->commit();
            return "Se han cargado $idEquipo equipos y $numCorredores corredores desde lavuelta.json.";
        } catch (Exception $e) {
            if ($conexion !== null) {
                try {
                    $conexion->rollback();
                } catch (Exception) {
                }
            }
            return "Error al cargar los equipos y corredores (JSON): " . $e->getMessage();
        } finally {
            $sentenciaEquipo?->close();
            $sentenciaCorredor?->close();
            $conexion?->close();
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    public function cargarXML(): string
    {
        $conexion = null;
        $sentencia = null;
        try {
            $ruta = __DIR__ . "/abandonos.xml";
            $contenido = @file_get_contents($ruta);
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo '$ruta'.");
            }
            $xml = new SimpleXMLElement($contenido);

            $sql = $this->limpiarSentencia($this->leerScriptSQL("insertarAbandono.sql"));
            $conexion = $this->conectarBaseDatos();
            $conexion->begin_transaction();
            $sentencia = $conexion->prepare($sql);

            $insertados = 0;
            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa["numero"];
                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];
                    $motivo = trim((string) $abandono);
                    $sentencia->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $sentencia->execute();
                    $insertados++;
                }
            }

            $conexion->commit();
            return "Se han cargado $insertados abandonos desde abandonos.xml.";
        } catch (Exception $e) {
            if ($conexion !== null) {
                try {
                    $conexion->rollback();
                } catch (Exception) {
                }
            }
            return "Error al cargar los abandonos (XML): " . $e->getMessage();
        } finally {
            $sentencia?->close();
            $conexion?->close();
        }
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            /* Lee la información de la etapa 21 desde el fichero etapa21.csv y la devuelve */
            $archivo = null;
            try {
                $ruta = __DIR__ . "/etapa21.csv";
                $archivo = fopen($ruta, "r");
                if ($archivo === false) {
                    throw new Exception("No se pudo abrir el archivo '$ruta'.");
                }

                fgetcsv($archivo, 0, ";", "\"", ""); /* Cabecera */

                $corredores = [];
                while (($fila = fgetcsv($archivo, 0, ";", "\"", "")) !== false) {
                    if (count($fila) < 8) {
                        continue;
                    }
                    $valores = array_map(fn($valor): string => trim((string) $valor), array_slice($fila, 0, 8));
                    /* Puesto, Corredor, Dorsal, Equipo, Tiempo, Diferencia, Bonificacion, Penalizacion */
                    $corredores[] = new Corredor(...$valores);
                }
                return $corredores;
            } catch (Exception $e) {
                throw new Exception("No se pudo leer la etapa 21: " . $e->getMessage());
            } finally {
                if (is_resource($archivo)) {
                    fclose($archivo);
                }
            }
        }

        /* Procesa la información de la etapa desde ScraperVuelta y la devuelve */
        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }
    
    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        set_time_limit(600); /* La descarga de varias etapas puede tardar más de 30 segundos */

        $conexion = null;
        $sentencia = null;
        try {
            $sqlVaciar = $this->limpiarSentencia($this->leerScriptSQL("vaciarClasificacionEtapa.sql"));
            $sqlInsertar = $this->limpiarSentencia($this->leerScriptSQL("insertarClasificacionEtapa.sql"));

            $conexion = $this->conectarBaseDatos();
            $conexion->query($sqlVaciar);
            $sentencia = $conexion->prepare($sqlInsertar);

            $insertados = 0;
            $omitidos = 0;
            $etapasSinDatos = [];

            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $corredores = $this->descargarDatosEtapa($numEtapa);
                $insertadosAntes = $insertados;

                $conexion->begin_transaction();
                foreach ($corredores as $corredor) {
                    $dorsal = (int) $corredor->dorsal;
                    $posicion = (int) $corredor->puesto;
                    if ($dorsal <= 0 || $posicion <= 0) {
                        continue; /* Registro "Sin datos" o fila sin puesto */
                    }

                    $tiempo = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);

                    try {
                        $sentencia->bind_param("iiiiii", $numEtapa, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);
                        $sentencia->execute();
                        $insertados++;
                    } catch (mysqli_sql_exception) {
                        $omitidos++; /* Dorsal que no existe en la tabla corredores */
                    }
                }
                $conexion->commit();

                if ($insertados === $insertadosAntes) {
                    $etapasSinDatos[] = $numEtapa;
                }
            }

            $mensaje = "Clasificaciones cargadas de las etapas 1 a $etapa: $insertados registros insertados";
            if ($omitidos > 0) {
                $mensaje .= ", $omitidos omitidos";
            }
            if (!empty($etapasSinDatos)) {
                $mensaje .= ". Etapas sin clasificación publicada: " . implode(", ", $etapasSinDatos);
            }
            return $mensaje . ".";
        } catch (Exception $e) {
            if ($conexion !== null) {
                try {
                    $conexion->rollback();
                } catch (Exception) {
                }
            }
            return "Error al obtener las clasificaciones: " . $e->getMessage();
        } finally {
            $sentencia?->close();
            $conexion?->close();
        }
    }
    
    /* Abre una única conexión, detecta cuál es la última etapa y devuelve todos los datos de las clasificaciones */
    public function obtenerDatosClasificaciones(): array
    {
        $vacio = [
            'etapaActual' => 0,
            'infoEtapa'   => '',
            'etapa'       => [],
            'general'     => [],
            'equipos'     => []
        ];

        $conexion = null;
        try {
            $conexion = $this->conectarBaseDatos();

            $resultado = $conexion->query($this->limpiarSentencia($this->leerScriptSQL("consultarUltimaEtapa.sql")));
            $fila = $resultado->fetch_assoc();
            $resultado->free();

            $ultimaEtapa = (int) ($fila['ultima'] ?? 0);
            if ($ultimaEtapa === 0) {
                return $vacio;
            }

            return [
                'etapaActual' => $ultimaEtapa,
                'infoEtapa'   => $this->obtenerInfoEtapa($conexion, $ultimaEtapa),
                'etapa'       => $this->obtenerClasificacionEtapaIndividual($conexion, $ultimaEtapa),
                'general'     => $this->obtenerClasificacionGeneral($conexion, $ultimaEtapa),
                'equipos'     => $this->obtenerClasificacionEquipos($conexion, $ultimaEtapa)
            ];
        } catch (mysqli_sql_exception $e) {
            throw new Exception("Error al consultar las clasificaciones: " . $e->getMessage());
        } finally {
            $conexion?->close();
        }
    }

    /* Devuelve el texto ("Salida > Llegada – dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $sentencia = $conexion->prepare($this->limpiarSentencia($this->leerScriptSQL("consultarInfoEtapa.sql")));
        try {
            $sentencia->bind_param("i", $etapa);
            $sentencia->execute();
            $fila = $sentencia->get_result()->fetch_assoc();

            if ($fila === null || $fila === false) {
                return "";
            }

            $fecha = DateTime::createFromFormat("Y-m-d", $fila['fecha']);
            $fechaTexto = $fecha !== false ? $fecha->format("d/m/Y") : $fila['fecha'];

            return $fila['salida'] . " > " . $fila['llegada'] . " – " . $fechaTexto;
        } finally {
            $sentencia->close();
        }
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $sentencia = $conexion->prepare($this->limpiarSentencia($this->leerScriptSQL("consultarClasificacionEtapa.sql")));
        try {
            $sentencia->bind_param("i", $etapa);
            $sentencia->execute();
            $filas = $sentencia->get_result()->fetch_all(MYSQLI_ASSOC);

            $clasificacion = [];
            foreach ($filas as $fila) {
                $clasificacion[] = [
                    'posicion'     => (int) $fila['posicion'],
                    'dorsal'       => (int) $fila['dorsal'],
                    'ciclista'     => $fila['ciclista'],
                    'nacionalidad' => $fila['nacionalidad'],
                    'equipo'       => $fila['equipo'],
                    'tiempo'       => (string) $fila['tiempo']
                ];
            }
            return $clasificacion;
        } finally {
            $sentencia->close();
        }
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa (con bonificaciones y penalizaciones) */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->limpiarSentencia($this->leerScriptSQL("consultarClasificacionGeneral.sql")));
        try {
            /* El script tiene dos parámetros: etapas consideradas y etapa límite de los abandonos */
            $sentencia->bind_param("ii", $hastaEtapa, $hastaEtapa);
            $sentencia->execute();
            $filas = $sentencia->get_result()->fetch_all(MYSQLI_ASSOC);

            $clasificacion = [];
            $posicion = 0;
            foreach ($filas as $fila) {
                $posicion++;
                $clasificacion[] = [
                    'posicion'     => $posicion,
                    'dorsal'       => (int) $fila['dorsal'],
                    'ciclista'     => $fila['ciclista'],
                    'nacionalidad' => $fila['nacionalidad'],
                    'equipo'       => $fila['equipo'],
                    'tiempo'       => (string) $fila['tiempo_total']
                ];
            }
            return $clasificacion;
        } finally {
            $sentencia->close();
        }
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->limpiarSentencia($this->leerScriptSQL("consultarClasificacionEquipos.sql")));
        try {
            $sentencia->bind_param("i", $hastaEtapa);
            $sentencia->execute();
            $filas = $sentencia->get_result()->fetch_all(MYSQLI_ASSOC);
        } finally {
            $sentencia->close();
        }

        /* 1) Agrupar los tiempos por etapa y equipo */
        $equipos = [];
        $tiemposPorEtapa = [];
        foreach ($filas as $fila) {
            $idEquipo = (int) $fila['id_equipo'];
            $equipos[$idEquipo] = ['codigo_uci' => $fila['codigo_uci'], 'equipo' => $fila['equipo']];
            $tiemposPorEtapa[(int) $fila['etapa']][$idEquipo][] = (int) $fila['tiempo_segundos'];
        }

        /* 2) Sumar los 3 mejores tiempos de cada equipo en cada etapa y acumularlos */
        $totales = [];
        $etapasPuntuadas = [];
        foreach ($tiemposPorEtapa as $porEquipo) {
            foreach ($porEquipo as $idEquipo => $tiempos) {
                sort($tiempos);
                if (count($tiempos) < 3) {
                    continue; /* Un equipo necesita 3 corredores para puntuar en la etapa */
                }
                $totales[$idEquipo] = ($totales[$idEquipo] ?? 0) + array_sum(array_slice($tiempos, 0, 3));
                $etapasPuntuadas[$idEquipo] = ($etapasPuntuadas[$idEquipo] ?? 0) + 1;
            }
        }

        /* Solo se clasifican los equipos que han puntuado en todas las etapas disputadas */
        $numEtapas = count($tiemposPorEtapa);
        $totales = array_filter(
            $totales,
            fn(int $idEquipo): bool => $etapasPuntuadas[$idEquipo] === $numEtapas,
            ARRAY_FILTER_USE_KEY
        );

        /* 3) Ordenar por el tiempo total y componer la clasificación */
        asort($totales);

        $clasificacion = [];
        $posicion = 0;
        foreach ($totales as $idEquipo => $segundos) {
            $posicion++;
            $clasificacion[] = [
                'posicion'   => $posicion,
                'codigo_uci' => $equipos[$idEquipo]['codigo_uci'],
                'equipo'     => $equipos[$idEquipo]['equipo'],
                'tiempo'     => $this->formatearSegundos($segundos)
            ];
        }
        return $clasificacion;
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} 