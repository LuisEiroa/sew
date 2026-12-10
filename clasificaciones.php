<?php
//Declarar el uso estricto de tipos
declare(strict_types=1);
//Cargar controladorClasificaciones.php
require_once 'php/controladorClasificaciones.php';
//Crear instancia de la clase ControladorClasificaciones
$controlador = new ControladorClasificaciones();
//Invocar al metodo para obtener el contenido completo que se incorpora a <main> de Clasificaciones
$contenidoMain = $controlador->obtenerContenidoMain();
?>

<!DOCTYPE HTML>
<html lang="es">
<head>
    <!-- Datos que describen el documento -->
    <meta charset="UTF-8" />
    <title>LaVuelta2026: Clasificaciones</title>

    <meta name="author" content="Luis Eiroa" />
    <meta name="description" content="Documento clasificaciones del proyecto LaVuelta2026" />

    <meta name="viewport" content="width=device-width, initial-scale=1.0" />

    <!--Enlace a las hojas de estilo-->
    <link rel="stylesheet" type="text/css" href="estilo/estilo.css" />
    <link rel="stylesheet" type="text/css" href="estilo/layout.css" />
    <link rel="icon" href="multimedia/favicon.ico" />
    <script src="js/menu.js" defer></script>
    <script src="js/buscador.js" defer></script>
</head>

<body>
    <header>
        <h1><a href="index.html" title="Ir a la página principal">LaVuelta2026</a></h1>
        <button type="button" aria-label="Abrir menú de navegación" aria-expanded="false">☰</button>
        <nav>
            <a href = "index.html" title ="Página de Inicio">Inicio</a>
            <a href = "ciclista.html" title ="Información sobre Nicholas Schultz">Ciclista</a>
            <a href = "equipo.html" title ="Información sobre NSN CYCLING TEAM">Equipo</a>
            <a href = "etapa.html" title ="Información sobre la 9ª etapa">Etapa</a>
            <a href = "meteorologia.html" title="Información sobre el clima">Meteorología</a>
            <a href = "clasificaciones.php" title="Clasificaciones de la Vuelta2026" aria-current="page">Clasificaciones</a>
            <a href = "juegos.html" title="Juegos sobre la Vuelta2026">Juegos</a>
            <a href = "ayuda.html" title="Página de ayuda">Ayuda</a>
        </nav>
    </header>
    <!-- Herramientas -->
    <div>
        <search aria-label="Buscador">
            <label for="busqueda"><img src="multimedia/buscador.png" alt="icono lupa" width="16" height="16" /></label>
            <input type="search" id="busqueda" aria-label="Buscar" placeholder="Buscar…" />
        </search>
        <a href="php/admin.php" title="Acceso a la zona de administración"><img src="multimedia/admin.png" alt="icono admin" width="16" height="16" /> Admin</a>
    </div>
    <nav aria-label="migas">
        <ol>
            <li><a href="index.html">Inicio</a></li>
            <li aria-hidden="true">&gt;&gt;</li>
            <li>Clasificaciones</li>
        </ol>
    </nav>
<main>
    <?= $contenidoMain ?>
</main>
    <footer>
        <p>Luis Eiroa Riera</p>
        <address>
        <a href="mailto:UO288422@uniovi.es">UO288422@uniovi.es</a>
        </address>
    </footer>
</body>
</html>